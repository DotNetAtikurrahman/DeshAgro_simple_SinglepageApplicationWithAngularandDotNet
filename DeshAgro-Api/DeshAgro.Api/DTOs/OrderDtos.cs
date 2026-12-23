using System.ComponentModel.DataAnnotations;

namespace DeshAgro.Api.DTOs;

public record OrderItemDto(
    int ProductId,
    [Range(0.01, 1000000)] decimal Quantity,
    [Range(0, 10000000)] decimal UnitPrice
);

public record OrderUpsertDto(
    int OrderId,
    [Required, StringLength(30)] string InvoiceNo,
    int CustomerId,
    DateTime OrderDate,
    [AllowedValues("Pending", "Delivered", "Cancelled")] string Status,
    [Range(0, 1000000000)] decimal PaidAmount,
    List<OrderItemDto> Items
);

public record OrderSummaryDto(
    int OrderId,
    string InvoiceNo,
    DateTime OrderDate,
    string Status,
    int CustomerId,
    string ShopName,
    string Phone,
    string Area,
    decimal TotalAmount,
    decimal PaidAmount,
    decimal DueAmount
);
