using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using MythriFashions.Api.Domain;

namespace MythriFashions.Api.Data;

public static class Seed
{
    public static async Task RunAsync(AppDbContext db, IConfiguration config, IPasswordHasher<User> hasher, ILogger logger)
    {
        await db.Database.EnsureCreatedAsync();

        // First admin (company owner). More employees are added from the Admin panel.
        if (!await db.Users.AnyAsync(u => u.Role == Roles.Admin))
        {
            var email = config["Seed:AdminEmail"] ?? "admin@mythrifashions.in";
            var password = config["Seed:AdminPassword"];
            if (string.IsNullOrWhiteSpace(password))
            {
                logger.LogWarning("No Seed:AdminPassword configured — skipping admin account creation.");
            }
            else
            {
                var admin = new User { Name = "Mythri Admin", Email = email.ToLowerInvariant(), Role = Roles.Admin };
                admin.PasswordHash = hasher.HashPassword(admin, password);
                db.Users.Add(admin);
                logger.LogInformation("Created first admin account {Email}", email);
            }
        }

        if (!await db.Products.AnyAsync())
        {
            db.Products.AddRange(Products());
            logger.LogInformation("Seeded starter product catalogue");
        }

        await db.SaveChangesAsync();
    }

    private const string ZoomTop = "&crop=focalpoint&fp-x=0.5&fp-y=0.35&fp-z=1.5";
    private const string ZoomMid = "&crop=focalpoint&fp-x=0.5&fp-y=0.55&fp-z=1.4";

    private static class Ph
    {
        public const string RedSilkTemple = "1618901185975-d59f7091bcfe";
        public const string RedSilkTree = "1617627143750-d86bc21e42bb";
        public const string PurpleBanarasi = "1610030469983-98e550d6193c";
        public const string MintTissue = "1609748340041-f5d61e061ebc";
        public const string BlackPrint = "1769275061721-bb6439d24ebc";
        public const string IvoryLehenga = "1583391733956-3750e0ff4e8b";
        public const string MustardKurti = "1605763240000-7e93b172d754";
        public const string EmeraldSuit = "1597983073493-88cd35cf93b0";
    }

    private static readonly ProductColor Red = new("Vermilion Red", "#c0262d"), Maroon = new("Maroon", "#7b1e3a"),
        Gold = new("Gold", "#c99a3b"), Ivory = new("Ivory", "#f3ead8"), Purple = new("Royal Purple", "#5b2a6e"),
        Mint = new("Mint", "#a9cdb8"), Sage = new("Sage Green", "#8aa58a"), Black = new("Black", "#1d1d1f"),
        Indigo = new("Indigo", "#2e3a6e"), Mustard = new("Mustard", "#d8a31a"), Emerald = new("Emerald", "#1f7a5a"),
        Pink = new("Rani Pink", "#d63b7a"), Peach = new("Peach", "#f2b49b");

    private static readonly List<string> Saree = ["Free Size"];
    private static readonly List<string> Stitched = ["XS", "S", "M", "L", "XL", "XXL"];

    private static Product P(string name, string cat, string[] occ, string fabType, int price, int mrp, double rating, int reviews,
        string image, string? crop, ProductColor[] colors, List<string> sizes, string[] tags, string fabric, string desc, int stock = 12) => new()
    {
        Name = name, Category = cat, Occasions = [.. occ], FabricType = fabType, Price = price, Mrp = mrp, Rating = rating,
        Reviews = reviews, Image = image, Crop = crop, Colors = [.. colors], Sizes = [.. sizes], Tags = [.. tags],
        Fabric = fabric, Description = desc, Stock = stock,
    };

    private static IEnumerable<Product> Products() =>
    [
        P("Kanchipuram Bridal Pattu Saree", "bridal", ["wedding"], "Silk", 18999, 24999, 4.9, 186, Ph.RedSilkTemple, null, [Red, Gold], Saree, ["bestseller"],
            "Pure mulberry silk with real zari border, with unstitched blouse piece",
            "A heirloom Kanchipuram pattu saree in vermilion red with a rich gold zari border and pallu — handwoven by master weavers for the most important day of your life.", 6),
        P("Vermilion Silk Saree with Zari Buttis", "bridal", ["wedding", "festive"], "Silk", 12499, 15999, 4.8, 214, Ph.RedSilkTree, null, [Red, Pink], Saree, ["bestseller", "sale"],
            "Soft silk with zari buttis, with contrast blouse piece",
            "Classic red silk saree scattered with gold zari buttis and a contrast pink blouse. Perfect for weddings, receptions and puja."),
        P("Royal Purple Banarasi Saree", "sarees", ["festive", "wedding"], "Banarasi", 6999, 8999, 4.7, 156, Ph.PurpleBanarasi, null, [Purple, Gold], Saree, ["new"],
            "Banarasi silk blend with woven motifs",
            "Regal purple Banarasi with intricate woven gold motifs and a black contrast blouse — made to turn heads at every celebration."),
        P("Mint Tissue Silk Saree", "sarees", ["party", "festive"], "Tissue", 5499, 6999, 4.6, 92, Ph.MintTissue, null, [Mint, Gold], Saree, ["new"],
            "Tissue silk with gold zari weave",
            "A shimmering mint tissue saree with delicate gold weaving and an olive blouse. Light, elegant and effortlessly festive."),
        P("Black Ajrakh Print Saree", "sarees", ["daily", "party"], "Cotton", 2499, 3299, 4.5, 121, Ph.BlackPrint, null, [Black, Ivory], Saree, ["sale"],
            "Handblock printed mul cotton",
            "Hand-block printed Ajrakh saree in black and ivory — breathable mul cotton for office, college and everyday elegance.", 20),
        P("Ivory Chikankari Lehenga Set", "lehengas", ["party", "wedding"], "Georgette", 14999, 18999, 4.8, 74, Ph.IvoryLehenga, null, [Ivory, Peach], Stitched, ["bestseller", "new"],
            "Georgette with Lucknowi chikankari, net dupatta",
            "Dreamy ivory lehenga with hand-done Lucknowi chikankari, a flowing kalidar skirt and sheer dupatta — ideal for sangeet, mehendi and receptions.", 8),
        P("Pearl White Anarkali Gown", "suits", ["party", "festive"], "Georgette", 6499, 7999, 4.6, 58, Ph.IvoryLehenga, ZoomTop, [Ivory], Stitched, ["new"],
            "Georgette with thread work, with dupatta",
            "Floor-length anarkali in pearl white with delicate thread embroidery and a matching dupatta."),
        P("Mustard Embroidered Kurti", "kurtis", ["daily", "festive"], "Cotton", 1899, 2499, 4.5, 321, Ph.MustardKurti, null, [Mustard, Emerald], Stitched, ["bestseller"],
            "Cotton rayon with hand embroidery",
            "Sunshine mustard A-line kurti with hand-embroidered florals — everyday comfort with a festive touch.", 30),
        P("Emerald Printed Suit with Dupatta", "suits", ["festive", "daily"], "Cotton", 3299, 4299, 4.6, 187, Ph.EmeraldSuit, null, [Emerald, Pink], Stitched, ["sale"],
            "Pure cotton kurta & pants, mulmul dupatta",
            "A vibrant printed kurta set paired with an emerald mulmul dupatta — breathable, bright and perfect for festive days.", 18),
        P("Temple Border Kanjeevaram Saree", "bridal", ["wedding"], "Silk", 21999, 27999, 4.9, 64, Ph.RedSilkTemple, ZoomMid, [Red, Maroon], Saree, ["new"],
            "Pure Kanjeevaram silk with temple border, silk-mark certified",
            "A temple-border Kanjeevaram with korvai weaving and a grand pallu — a true heirloom for brides who love tradition.", 4),
        P("Purple Zari Border Silk Saree", "sarees", ["festive"], "Silk", 7999, 9999, 4.6, 83, Ph.PurpleBanarasi, ZoomMid, [Purple], Saree, ["sale"],
            "Art silk with broad zari border",
            "Deep purple silk saree with a broad zari border — rich, graceful and festival-ready."),
        P("Sage Green Chanderi Saree", "sarees", ["daily", "party"], "Chanderi", 3999, 4999, 4.4, 67, Ph.MintTissue, ZoomMid, [Sage, Mint], Saree, [],
            "Chanderi silk-cotton with gold buttis",
            "Feather-light Chanderi saree in sage green with tiny gold buttis — understated elegance for day events."),
        P("Mustard Festive Kurta Set", "suits", ["festive"], "Chanderi", 3799, 4799, 4.5, 96, Ph.MustardKurti, ZoomMid, [Mustard], Stitched, ["new"],
            "Chanderi kurta with cotton pants & dupatta",
            "Three-piece mustard kurta set with embroidered yoke, straight pants and a sheer dupatta."),
        P("Printed Cotton Straight Kurti", "kurtis", ["daily"], "Cotton", 1299, 1699, 4.3, 205, Ph.EmeraldSuit, ZoomTop, [Pink, Emerald], Stitched, ["sale"],
            "100% cotton",
            "Easy straight-cut printed kurti for daily wear — pairs with leggings, palazzos or jeans.", 40),
        P("Peach Blush Lehenga with Dupatta", "lehengas", ["wedding", "party"], "Georgette", 16999, 21999, 4.7, 41, Ph.IvoryLehenga, ZoomMid, [Peach, Ivory], Stitched, [],
            "Georgette lehenga, net dupatta with sequin work",
            "Soft peach lehenga with tonal sequin work — a dreamy pick for bridesmaids and engagement ceremonies.", 5),
        P("Indigo Handblock Cotton Saree", "sarees", ["daily"], "Cotton", 1999, 2599, 4.4, 88, Ph.BlackPrint, ZoomMid, [Indigo, Black], Saree, ["new"],
            "Handblock printed cotton",
            "Breezy indigo handblock cotton saree — your go-to for comfortable, graceful everyday wear.", 25),
    ];
}
