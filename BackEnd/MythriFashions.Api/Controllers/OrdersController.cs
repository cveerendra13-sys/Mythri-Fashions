using System.Security.Cryptography;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MythriFashions.Api.Auth;
using MythriFashions.Api.Contracts;
using MythriFashions.Api.Data;
using MythriFashions.Api.Domain;

namespace MythriFashions.Api.Controllers;

/// <summary>Orders for the signed-in customer. Prices are always calculated on the server.</summary>
[ApiController]
[Authorize]
[Route("api/orders")]
public class OrdersController(AppDbContext db) : ControllerBase
{
    public const int FreeShippingAt = 1999;
    public const int ShippingFee = 99;
    public static readonly Dictionary<string, double> Coupons = new(StringComparer.OrdinalIgnoreCase)
    {
        ["MYTHRI10"] = 0.10,
        ["FESTIVE20"] = 0.20,
    };

    [HttpPost]
    public async Task<ActionResult<OrderDto>> Place(PlaceOrderRequest req)
    {
        var userId = User.UserId();
        var ids = req.Items.Select(i => i.ProductId).Distinct().ToList();
        var products = await db.Products.Where(p => ids.Contains(p.Id) && p.IsActive).ToDictionaryAsync(p => p.Id);

        var order = new Order { UserId = userId, PaymentMethod = req.PaymentMethod, Notes = req.Notes?.Trim() };
        foreach (var line in req.Items)
        {
            if (!products.TryGetValue(line.ProductId, out var p))
                return BadRequest(new ProblemDetails { Title = "One of the products in your bag is no longer available." });
            if (!p.Sizes.Contains(line.Size))
                return BadRequest(new ProblemDetails { Title = $"Size {line.Size} is not available for {p.Name}." });
            if (p.Stock < line.Qty)
                return BadRequest(new ProblemDetails { Title = p.Stock == 0 ? $"{p.Name} is out of stock." : $"Only {p.Stock} left of {p.Name}." });

            p.Stock -= line.Qty;
            order.Items.Add(new OrderItem
            {
                ProductId = p.Id, ProductName = p.Name, Image = p.Image, Crop = p.Crop,
                Size = line.Size, Color = line.Color, Qty = line.Qty, UnitPrice = p.Price,
            });
        }

        order.Subtotal = order.Items.Sum(i => i.UnitPrice * i.Qty);
        var coupon = req.Coupon?.Trim().ToUpperInvariant();
        if (!string.IsNullOrEmpty(coupon) && Coupons.TryGetValue(coupon, out var rate))
        {
            order.Coupon = coupon;
            order.Discount = (int)Math.Round(order.Subtotal * rate);
        }
        order.Shipping = order.Subtotal >= FreeShippingAt ? 0 : ShippingFee;
        order.Total = order.Subtotal - order.Discount + order.Shipping;

        var s = req.Shipping;
        (order.ShipName, order.ShipPhone, order.ShipAddress, order.ShipCity, order.ShipState, order.ShipPincode) =
            (s.Name.Trim(), s.Phone, s.Address.Trim(), s.City.Trim(), s.State.Trim(), s.Pincode);

        order.OrderNumber = await NewOrderNumberAsync();
        db.Orders.Add(order);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(Get), new { number = order.OrderNumber }, OrderDto.From(order));
    }

    [HttpGet("mine")]
    public async Task<List<OrderDto>> Mine()
    {
        var userId = User.UserId();
        var orders = await db.Orders.AsNoTracking().Include(o => o.Items)
            .Where(o => o.UserId == userId).OrderByDescending(o => o.Id).ToListAsync();
        return orders.Select(OrderDto.From).ToList();
    }

    [HttpGet("{number}")]
    public async Task<ActionResult<OrderDto>> Get(string number)
    {
        var userId = User.UserId();
        var o = await db.Orders.AsNoTracking().Include(x => x.Items).FirstOrDefaultAsync(x => x.OrderNumber == number);
        if (o is null || (o.UserId != userId && !User.IsInRole(Roles.Admin))) return NotFound();
        return OrderDto.From(o);
    }

    /// <summary>Customers may cancel until the order is packed. Stock is returned.</summary>
    [HttpPost("{number}/cancel")]
    public async Task<ActionResult<OrderDto>> Cancel(string number)
    {
        var userId = User.UserId();
        var o = await db.Orders.Include(x => x.Items).FirstOrDefaultAsync(x => x.OrderNumber == number && x.UserId == userId);
        if (o is null) return NotFound();
        if (o.Status is not (OrderStatus.Placed or OrderStatus.Confirmed))
            return BadRequest(new ProblemDetails { Title = "This order can no longer be cancelled." });

        await AdminController.RestockAsync(db, o);
        o.Status = OrderStatus.Cancelled;
        o.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return OrderDto.From(o);
    }

    private async Task<string> NewOrderNumberAsync()
    {
        while (true)
        {
            var n = "MF" + RandomNumberGenerator.GetInt32(100000, 999999);
            if (!await db.Orders.AnyAsync(o => o.OrderNumber == n)) return n;
        }
    }
}
