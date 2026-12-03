namespace MythriFashions.Api.Domain;

public static class Roles
{
    /// <summary>Company employees — manage products, orders and users.</summary>
    public const string Admin = "Admin";

    /// <summary>Everyone else — browse and place orders.</summary>
    public const string Customer = "Customer";
}

public class User
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string? Phone { get; set; }
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = Roles.Customer;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<Order> Orders { get; set; } = [];
}

public record ProductColor(string Name, string Hex);

public class Product
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    /// <summary>sarees | bridal | lehengas | suits | kurtis</summary>
    public string Category { get; set; } = "sarees";
    /// <summary>wedding | festive | party | daily</summary>
    public List<string> Occasions { get; set; } = [];
    public string FabricType { get; set; } = "Silk";
    /// <summary>Selling price in whole rupees.</summary>
    public int Price { get; set; }
    /// <summary>MRP in whole rupees.</summary>
    public int Mrp { get; set; }
    public double Rating { get; set; } = 4.5;
    public int Reviews { get; set; }
    /// <summary>Unsplash photo id, a full URL, or an uploaded path like /uploads/x.jpg</summary>
    public string Image { get; set; } = "";
    public string? Crop { get; set; }
    public List<ProductColor> Colors { get; set; } = [];
    public List<string> Sizes { get; set; } = [];
    /// <summary>new | bestseller | sale</summary>
    public List<string> Tags { get; set; } = [];
    public string Description { get; set; } = "";
    public string Fabric { get; set; } = "";
    public int Stock { get; set; } = 10;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public enum OrderStatus
{
    Placed,
    Confirmed,
    Packed,
    Shipped,
    Delivered,
    Cancelled,
}

public enum PaymentMethod
{
    COD,
    UPI,
}

public class Order
{
    public int Id { get; set; }
    public string OrderNumber { get; set; } = "";
    public int UserId { get; set; }
    public User? User { get; set; }
    public OrderStatus Status { get; set; } = OrderStatus.Placed;
    public PaymentMethod PaymentMethod { get; set; } = PaymentMethod.COD;

    public int Subtotal { get; set; }
    public int Discount { get; set; }
    public int Shipping { get; set; }
    public int Total { get; set; }
    public string? Coupon { get; set; }

    public string ShipName { get; set; } = "";
    public string ShipPhone { get; set; } = "";
    public string ShipAddress { get; set; } = "";
    public string ShipCity { get; set; } = "";
    public string ShipState { get; set; } = "";
    public string ShipPincode { get; set; } = "";
    public string? Notes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<OrderItem> Items { get; set; } = [];
}

public class OrderItem
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public int ProductId { get; set; }
    /// <summary>Snapshot of the product at the time of purchase.</summary>
    public string ProductName { get; set; } = "";
    public string Image { get; set; } = "";
    public string? Crop { get; set; }
    public string Size { get; set; } = "";
    public string Color { get; set; } = "";
    public int Qty { get; set; }
    public int UnitPrice { get; set; }
}
