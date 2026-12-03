using System.ComponentModel.DataAnnotations;
using MythriFashions.Api.Domain;

namespace MythriFashions.Api.Contracts;

/* ---------------- Auth ---------------- */
public record RegisterRequest(
    [Required, StringLength(120, MinimumLength = 2)] string Name,
    [Required, EmailAddress, StringLength(200)] string Email,
    [RegularExpression(@"^[6-9]\d{9}$", ErrorMessage = "Enter a valid 10-digit mobile number")] string? Phone,
    [Required, StringLength(100, MinimumLength = 8, ErrorMessage = "Password must be at least 8 characters")] string Password);

public record LoginRequest([Required, EmailAddress] string Email, [Required] string Password);

public record UserDto(int Id, string Name, string Email, string? Phone, string Role, bool IsActive, DateTime CreatedAt)
{
    public static UserDto From(User u) => new(u.Id, u.Name, u.Email, u.Phone, u.Role, u.IsActive, u.CreatedAt);
}

public record AuthResponse(string Token, DateTime ExpiresAt, UserDto User);

public record UpdateProfileRequest(
    [Required, StringLength(120, MinimumLength = 2)] string Name,
    [RegularExpression(@"^[6-9]\d{9}$", ErrorMessage = "Enter a valid 10-digit mobile number")] string? Phone);

public record ChangePasswordRequest(
    [Required] string CurrentPassword,
    [Required, StringLength(100, MinimumLength = 8)] string NewPassword);

/* ---------------- Products ---------------- */
public record ProductDto(
    int Id, string Name, string Category, List<string> Occasions, string FabricType, int Price, int Mrp,
    double Rating, int Reviews, string Image, string? Crop, List<ProductColor> Colors, List<string> Sizes,
    List<string> Tags, string Description, string Fabric, int Stock, bool IsActive)
{
    public static ProductDto From(Product p) => new(p.Id, p.Name, p.Category, p.Occasions, p.FabricType, p.Price, p.Mrp,
        p.Rating, p.Reviews, p.Image, p.Crop, p.Colors, p.Sizes, p.Tags, p.Description, p.Fabric, p.Stock, p.IsActive);
}

public record ProductUpsertRequest(
    [Required, StringLength(200, MinimumLength = 2)] string Name,
    [Required, RegularExpression("^(sarees|bridal|lehengas|suits|kurtis)$")] string Category,
    List<string> Occasions,
    [Required, StringLength(40)] string FabricType,
    [Range(1, 10_000_000)] int Price,
    [Range(1, 10_000_000)] int Mrp,
    [Required, StringLength(500)] string Image,
    [StringLength(200)] string? Crop,
    List<ProductColor> Colors,
    List<string> Sizes,
    List<string> Tags,
    [StringLength(4000)] string Description,
    [StringLength(500)] string Fabric,
    [Range(0, 100_000)] int Stock,
    bool IsActive);

/* ---------------- Orders ---------------- */
public record OrderLineRequest([Range(1, int.MaxValue)] int ProductId, [Required] string Size, [Required] string Color, [Range(1, 10)] int Qty);

public record ShippingAddress(
    [Required, StringLength(120, MinimumLength = 2)] string Name,
    [Required, RegularExpression(@"^[6-9]\d{9}$", ErrorMessage = "Enter a valid 10-digit mobile number")] string Phone,
    [Required, StringLength(300, MinimumLength = 5)] string Address,
    [Required, StringLength(80)] string City,
    [Required, StringLength(80)] string State,
    [Required, RegularExpression(@"^[1-9]\d{5}$", ErrorMessage = "Enter a valid 6-digit pincode")] string Pincode);

public record PlaceOrderRequest(
    [Required, MinLength(1)] List<OrderLineRequest> Items,
    [Required] ShippingAddress Shipping,
    PaymentMethod PaymentMethod,
    string? Coupon,
    [StringLength(500)] string? Notes);

public record OrderItemDto(int ProductId, string ProductName, string Image, string? Crop, string Size, string Color, int Qty, int UnitPrice);

public record OrderDto(
    int Id, string OrderNumber, OrderStatus Status, PaymentMethod PaymentMethod,
    int Subtotal, int Discount, int Shipping, int Total, string? Coupon,
    ShippingAddress ShippingAddress, string? Notes, DateTime CreatedAt, DateTime UpdatedAt,
    List<OrderItemDto> Items, string? CustomerName, string? CustomerEmail)
{
    public static OrderDto From(Order o) => new(
        o.Id, o.OrderNumber, o.Status, o.PaymentMethod, o.Subtotal, o.Discount, o.Shipping, o.Total, o.Coupon,
        new ShippingAddress(o.ShipName, o.ShipPhone, o.ShipAddress, o.ShipCity, o.ShipState, o.ShipPincode),
        o.Notes, o.CreatedAt, o.UpdatedAt,
        o.Items.Select(i => new OrderItemDto(i.ProductId, i.ProductName, i.Image, i.Crop, i.Size, i.Color, i.Qty, i.UnitPrice)).ToList(),
        o.User?.Name, o.User?.Email);
}

public record UpdateOrderStatusRequest(OrderStatus Status);

/* ---------------- Admin ---------------- */
public record CreateUserRequest(
    [Required, StringLength(120, MinimumLength = 2)] string Name,
    [Required, EmailAddress, StringLength(200)] string Email,
    [RegularExpression(@"^[6-9]\d{9}$")] string? Phone,
    [Required, StringLength(100, MinimumLength = 8)] string Password,
    [Required, RegularExpression("^(Admin|Customer)$")] string Role);

public record UpdateUserRequest(bool? IsActive, [RegularExpression("^(Admin|Customer)$")] string? Role);

public record DashboardStats(
    int TotalRevenue, int OrdersToday, int TotalOrders, int PendingOrders, int Customers, int Products,
    int LowStock, List<OrderDto> RecentOrders, List<ProductDto> LowStockProducts, List<SalesPoint> Last7Days,
    List<CategorySales> SalesByCategory);

public record SalesPoint(string Day, int Revenue, int Orders);
public record CategorySales(string Category, int Revenue, int Units);

public record PagedResult<T>(List<T> Items, int Total, int Page, int PageSize);
