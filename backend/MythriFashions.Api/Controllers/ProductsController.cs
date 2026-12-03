using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MythriFashions.Api.Contracts;
using MythriFashions.Api.Data;

namespace MythriFashions.Api.Controllers;

/// <summary>Public catalogue — anyone can browse active products.</summary>
[ApiController]
[Route("api/products")]
public class ProductsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<List<ProductDto>> List()
    {
        var items = await db.Products.AsNoTracking().Where(p => p.IsActive).OrderBy(p => p.Id).ToListAsync();
        return items.Select(ProductDto.From).ToList();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductDto>> Get(int id)
    {
        var p = await db.Products.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id && x.IsActive);
        return p is null ? NotFound() : ProductDto.From(p);
    }
}
