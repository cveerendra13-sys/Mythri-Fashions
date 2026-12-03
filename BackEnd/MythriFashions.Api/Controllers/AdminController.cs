using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MythriFashions.Api.Auth;
using MythriFashions.Api.Contracts;
using MythriFashions.Api.Data;
using MythriFashions.Api.Domain;

namespace MythriFashions.Api.Controllers;

/// <summary>Back-office for company employees. Every endpoint requires the Admin role.</summary>
[ApiController]
[Authorize(Roles = Roles.Admin)]
[Route("api/admin")]
public class AdminController(AppDbContext db, IPasswordHasher<User> hasher, IWebHostEnvironment env) : ControllerBase
{
    public const int LowStockThreshold = 5;

    /* ------------------------------------------------------------ Dashboard */
    [HttpGet("stats")]
    public async Task<DashboardStats> Stats()
    {
        var today = DateTime.UtcNow.Date;
        var since = today.AddDays(-6);
        var valid = db.Orders.Where(o => o.Status != OrderStatus.Cancelled);

        var recent = await db.Orders.AsNoTracking().Include(o => o.Items).Include(o => o.User)
            .OrderByDescending(o => o.Id).Take(6).ToListAsync();
        var lowStock = await db.Products.AsNoTracking().Where(p => p.IsActive && p.Stock <= LowStockThreshold)
            .OrderBy(p => p.Stock).Take(6).ToListAsync();
        var week = await valid.Where(o => o.CreatedAt >= since).Select(o => new { o.CreatedAt, o.Total }).ToListAsync();
        var lines = await db.OrderItems.AsNoTracking()
            .Join(valid, i => i.OrderId, o => o.Id, (i, o) => new { i.ProductId, i.Qty, i.UnitPrice })
            .Join(db.Products, x => x.ProductId, p => p.Id, (x, p) => new { p.Category, x.Qty, x.UnitPrice })
            .ToListAsync();

        var days = Enumerable.Range(0, 7).Select(n => since.AddDays(n)).Select(d => new SalesPoint(
            d.ToString("ddd"),
            week.Where(o => o.CreatedAt.Date == d).Sum(o => o.Total),
            week.Count(o => o.CreatedAt.Date == d))).ToList();

        return new DashboardStats(
            TotalRevenue: await valid.SumAsync(o => o.Total),
            OrdersToday: await db.Orders.CountAsync(o => o.CreatedAt >= today),
            TotalOrders: await db.Orders.CountAsync(),
            PendingOrders: await db.Orders.CountAsync(o => o.Status == OrderStatus.Placed || o.Status == OrderStatus.Confirmed || o.Status == OrderStatus.Packed),
            Customers: await db.Users.CountAsync(u => u.Role == Roles.Customer),
            Products: await db.Products.CountAsync(p => p.IsActive),
            LowStock: await db.Products.CountAsync(p => p.IsActive && p.Stock <= LowStockThreshold),
            RecentOrders: recent.Select(OrderDto.From).ToList(),
            LowStockProducts: lowStock.Select(ProductDto.From).ToList(),
            Last7Days: days,
            SalesByCategory: lines.GroupBy(l => l.Category)
                .Select(g => new CategorySales(g.Key, g.Sum(x => x.Qty * x.UnitPrice), g.Sum(x => x.Qty)))
                .OrderByDescending(c => c.Revenue).ToList());
    }

    /* ------------------------------------------------------------- Products */
    [HttpGet("products")]
    public async Task<List<ProductDto>> Products()
    {
        var items = await db.Products.AsNoTracking().OrderByDescending(p => p.Id).ToListAsync();
        return items.Select(ProductDto.From).ToList();
    }

    [HttpPost("products")]
    public async Task<ActionResult<ProductDto>> CreateProduct(ProductUpsertRequest req)
    {
        var p = new Product();
        Apply(p, req);
        db.Products.Add(p);
        await db.SaveChangesAsync();
        return ProductDto.From(p);
    }

    [HttpPut("products/{id:int}")]
    public async Task<ActionResult<ProductDto>> UpdateProduct(int id, ProductUpsertRequest req)
    {
        var p = await db.Products.FindAsync(id);
        if (p is null) return NotFound();
        Apply(p, req);
        p.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return ProductDto.From(p);
    }

    /// <summary>Products that appear in orders are hidden instead of deleted, to keep order history intact.</summary>
    [HttpDelete("products/{id:int}")]
    public async Task<IActionResult> DeleteProduct(int id)
    {
        var p = await db.Products.FindAsync(id);
        if (p is null) return NotFound();
        if (await db.OrderItems.AnyAsync(i => i.ProductId == id)) p.IsActive = false;
        else db.Products.Remove(p);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static void Apply(Product p, ProductUpsertRequest r)
    {
        p.Name = r.Name.Trim();
        p.Category = r.Category;
        p.Occasions = r.Occasions ?? [];
        p.FabricType = r.FabricType.Trim();
        p.Price = r.Price;
        p.Mrp = Math.Max(r.Mrp, r.Price);
        p.Image = r.Image.Trim();
        p.Crop = string.IsNullOrWhiteSpace(r.Crop) ? null : r.Crop.Trim();
        p.Colors = r.Colors ?? [];
        p.Sizes = r.Sizes is { Count: > 0 } ? r.Sizes : ["Free Size"];
        p.Tags = r.Tags ?? [];
        p.Description = r.Description?.Trim() ?? "";
        p.Fabric = r.Fabric?.Trim() ?? "";
        p.Stock = r.Stock;
        p.IsActive = r.IsActive;
    }

    /* -------------------------------------------------------------- Uploads */
    private static readonly Dictionary<string, byte[][]> ImageSignatures = new()
    {
        [".jpg"] = [[0xFF, 0xD8, 0xFF]],
        [".jpeg"] = [[0xFF, 0xD8, 0xFF]],
        [".png"] = [[0x89, 0x50, 0x4E, 0x47]],
        [".webp"] = [[0x52, 0x49, 0x46, 0x46]],
    };

    [HttpPost("uploads")]
    [RequestSizeLimit(5 * 1024 * 1024)]
    public async Task<ActionResult<object>> Upload(IFormFile file)
    {
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (file.Length == 0 || !ImageSignatures.TryGetValue(ext, out var sigs))
            return BadRequest(new ProblemDetails { Title = "Please upload a JPG, PNG or WEBP image (max 5 MB)." });

        await using var stream = file.OpenReadStream();
        var head = new byte[4];
        _ = await stream.ReadAsync(head);
        if (!sigs.Any(sig => head.Take(sig.Length).SequenceEqual(sig)))
            return BadRequest(new ProblemDetails { Title = "That file doesn't look like a valid image." });
        stream.Position = 0;

        var dir = Path.Combine(env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot"), "uploads");
        Directory.CreateDirectory(dir);
        var name = $"{Guid.NewGuid():N}{ext}";
        await using (var fs = System.IO.File.Create(Path.Combine(dir, name)))
            await stream.CopyToAsync(fs);
        return new { url = $"/uploads/{name}" };
    }

    /* --------------------------------------------------------------- Orders */
    [HttpGet("orders")]
    public async Task<PagedResult<OrderDto>> Orders([FromQuery] OrderStatus? status, [FromQuery] string? q, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        pageSize = Math.Clamp(pageSize, 5, 100);
        page = Math.Max(page, 1);
        var query = db.Orders.AsNoTracking().Include(o => o.Items).Include(o => o.User).AsQueryable();
        if (status is not null) query = query.Where(o => o.Status == status);
        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim().ToLower();
            query = query.Where(o => o.OrderNumber.ToLower().Contains(term) || o.ShipName.ToLower().Contains(term)
                || o.ShipPhone.Contains(term) || o.User!.Email.ToLower().Contains(term));
        }
        var total = await query.CountAsync();
        var items = await query.OrderByDescending(o => o.Id).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();
        return new PagedResult<OrderDto>(items.Select(OrderDto.From).ToList(), total, page, pageSize);
    }

    [HttpPatch("orders/{id:int}/status")]
    public async Task<ActionResult<OrderDto>> UpdateStatus(int id, UpdateOrderStatusRequest req)
    {
        var o = await db.Orders.Include(x => x.Items).Include(x => x.User).FirstOrDefaultAsync(x => x.Id == id);
        if (o is null) return NotFound();
        if (o.Status == OrderStatus.Cancelled)
            return BadRequest(new ProblemDetails { Title = "Cancelled orders cannot be changed." });
        if (req.Status == OrderStatus.Cancelled) await RestockAsync(db, o);
        o.Status = req.Status;
        o.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return OrderDto.From(o);
    }

    internal static async Task RestockAsync(AppDbContext db, Order o)
    {
        var ids = o.Items.Select(i => i.ProductId).ToList();
        var products = await db.Products.Where(p => ids.Contains(p.Id)).ToDictionaryAsync(p => p.Id);
        foreach (var i in o.Items)
            if (products.TryGetValue(i.ProductId, out var p)) p.Stock += i.Qty;
    }

    /* ---------------------------------------------------------------- Users */
    [HttpGet("users")]
    public async Task<List<object>> Users([FromQuery] string? role)
    {
        var query = db.Users.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(role)) query = query.Where(u => u.Role == role);
        return await query.OrderByDescending(u => u.Id).Select(u => (object)new
        {
            u.Id, u.Name, u.Email, u.Phone, u.Role, u.IsActive, u.CreatedAt,
            Orders = u.Orders.Count,
            Spent = u.Orders.Where(o => o.Status != OrderStatus.Cancelled).Sum(o => (int?)o.Total) ?? 0,
        }).ToListAsync();
    }

    /// <summary>Creates an employee (Admin) or a customer account on someone's behalf.</summary>
    [HttpPost("users")]
    public async Task<ActionResult<UserDto>> CreateUser(CreateUserRequest req)
    {
        var email = req.Email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(u => u.Email == email))
            return Conflict(new ProblemDetails { Title = "An account with this email already exists." });
        var user = new User { Name = req.Name.Trim(), Email = email, Phone = req.Phone, Role = req.Role };
        user.PasswordHash = hasher.HashPassword(user, req.Password);
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return UserDto.From(user);
    }

    [HttpPatch("users/{id:int}")]
    public async Task<ActionResult<UserDto>> UpdateUser(int id, UpdateUserRequest req)
    {
        var user = await db.Users.FindAsync(id);
        if (user is null) return NotFound();
        if (id == User.UserId() && (req.IsActive == false || req.Role == Roles.Customer))
            return BadRequest(new ProblemDetails { Title = "You can't disable or demote your own account." });
        if (req.IsActive is not null) user.IsActive = req.IsActive.Value;
        if (req.Role is not null) user.Role = req.Role;
        await db.SaveChangesAsync();
        return UserDto.From(user);
    }
}
