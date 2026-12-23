using System.Data;
using DeshAgro.Api.Data;
using DeshAgro.Api.DTOs;
using DeshAgro.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace DeshAgro.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OrdersController : ControllerBase
{
    private readonly AppDbContext _db;

    public OrdersController(AppDbContext db) => _db = db;

    [HttpGet("lookups")]
    public async Task<IActionResult> GetLookups()
    {
        var customers = await _db.Customers.AsNoTracking().ToListAsync();
        var products = await _db.Products.AsNoTracking().ToListAsync();
        return Ok(new { customers, products });
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<OrderSummaryDto>>> GetOrders([FromQuery] string? search)
    {
        var query = _db.Orders
            .AsNoTracking()
            .Include(o => o.Customer)
            .Include(o => o.Items)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(o =>
                o.InvoiceNo.Contains(search) ||
                (o.Customer != null && o.Customer.ShopName.Contains(search)));
        }

        var list = await query
            .OrderByDescending(o => o.OrderId)
            .Select(o => new OrderSummaryDto(
                o.OrderId,
                o.InvoiceNo,
                o.OrderDate,
                o.Status,
                o.CustomerId,
                o.Customer!.ShopName,
                o.Customer.Phone,
                o.Customer.Area,
                o.Items.Sum(i => i.Quantity * i.UnitPrice),
                o.PaidAmount,
                o.Items.Sum(i => i.Quantity * i.UnitPrice) - o.PaidAmount
            ))
            .ToListAsync();

        return Ok(list);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Order>> GetOrderById(int id)
    {
        var order = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.OrderId == id);

        return order is null ? NotFound() : Ok(order);
    }

    [HttpPost("save")]
    public async Task<IActionResult> SaveOrder([FromBody] OrderUpsertDto dto)
    {
        if (dto.Items == null || dto.Items.Count == 0)
            return BadRequest("At least one order item is required.");

        if (dto.PaidAmount > dto.Items.Sum(i => i.Quantity * i.UnitPrice))
            return BadRequest("Paid amount cannot exceed the order total.");
        if (dto.OrderId != 0 && !await _db.Orders.AnyAsync(o => o.OrderId == dto.OrderId))
            return NotFound("Order not found.");
        if (await _db.Orders.AnyAsync(o => o.InvoiceNo == dto.InvoiceNo && o.OrderId != dto.OrderId))
            return Conflict("Invoice number already exists.");
        if (!await _db.Customers.AnyAsync(c => c.CustomerId == dto.CustomerId))
            return BadRequest("Customer not found.");
        var productIds = dto.Items.Select(i => i.ProductId).Distinct().ToList();
        if (await _db.Products.CountAsync(p => productIds.Contains(p.ProductId)) != productIds.Count)
            return BadRequest("Product not found.");

        var itemTable = new DataTable();
        itemTable.Columns.Add("ProductId", typeof(int));
        itemTable.Columns.Add("Quantity", typeof(decimal));
        itemTable.Columns.Add("UnitPrice", typeof(decimal));

        foreach (var item in dto.Items)
            itemTable.Rows.Add(item.ProductId, item.Quantity, item.UnitPrice);

        var outParam = new SqlParameter("@ResultOrderId", SqlDbType.Int)
        {
            Direction = ParameterDirection.Output
        };

        var parameters = new[]
        {
            new SqlParameter("@OrderId", dto.OrderId),
            new SqlParameter("@InvoiceNo", dto.InvoiceNo),
            new SqlParameter("@CustomerId", dto.CustomerId),
            new SqlParameter("@OrderDate", dto.OrderDate.Date),
            new SqlParameter("@Status", dto.Status),
            new SqlParameter("@PaidAmount", dto.PaidAmount),
            new SqlParameter("@Items", SqlDbType.Structured)
            {
                TypeName = "dbo.OrderItemType",
                Value = itemTable
            },
            outParam
        };

        await _db.Database.ExecuteSqlRawAsync(
            "EXEC dbo.sp_SaveOrderMasterDetails @OrderId, @InvoiceNo, @CustomerId, @OrderDate, @Status, @PaidAmount, @Items, @ResultOrderId OUTPUT",
            parameters);

        return Ok(new { orderId = (int)outParam.Value });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteOrder(int id)
    {
        var order = await _db.Orders.FindAsync(id);
        if (order is null) return NotFound();

        _db.Orders.Remove(order);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
