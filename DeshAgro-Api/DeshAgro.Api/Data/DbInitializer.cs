using DeshAgro.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace DeshAgro.Api.Data;

public static class DbInitializer
{
    public static async Task InitializeAsync(AppDbContext db)
    {
        await db.Database.EnsureCreatedAsync();

        if (!await db.Customers.AnyAsync())
        {
            db.Customers.AddRange(
                new Customer { ShopName = "মা বাবার দোয়া স্টোর", Phone = "01711000001", Area = "Mirpur-10, Dhaka" },
                new Customer { ShopName = "বিসমিল্লাহ ফার্মেসি", Phone = "01811000002", Area = "Uttara, Dhaka" },
                new Customer { ShopName = "পদ্মা ট্রেডার্স", Phone = "01911000003", Area = "Narayanganj" });
        }
        if (!await db.Products.AnyAsync())
        {
            db.Products.AddRange(
                new Product { Name = "মিনিকেট চাল (৫০ কেজি)", Unit = "Bag", UnitPrice = 3200m, StockQty = 200m },
                new Product { Name = "সয়াবিন তেল (৫ লিটার)", Unit = "Bottle", UnitPrice = 860m, StockQty = 350m },
                new Product { Name = "মসুর ডাল (২৫ কেজি)", Unit = "Bag", UnitPrice = 2950m, StockQty = 150m });
        }
        await db.SaveChangesAsync();

        string[] scripts =
        [
            """
            CREATE OR ALTER FUNCTION dbo.fn_CalcLineTotal (
                @Qty DECIMAL(18,2),
                @UnitPrice DECIMAL(18,2)
            )
            RETURNS DECIMAL(18,2)
            AS
            BEGIN
                RETURN ISNULL(@Qty, 0) * ISNULL(@UnitPrice, 0);
            END;
            """,
            """
            CREATE OR ALTER VIEW dbo.vw_OrderSummary
            AS
            SELECT
                o.OrderId,
                o.InvoiceNo,
                o.OrderDate,
                o.Status,
                c.CustomerId,
                c.ShopName,
                c.Phone,
                c.Area,
                ISNULL(SUM(dbo.fn_CalcLineTotal(oi.Quantity, oi.UnitPrice)), 0) AS TotalAmount,
                o.PaidAmount,
                ISNULL(SUM(dbo.fn_CalcLineTotal(oi.Quantity, oi.UnitPrice)), 0) - o.PaidAmount AS DueAmount
            FROM Orders o
            INNER JOIN Customers c ON o.CustomerId = c.CustomerId
            LEFT JOIN OrderItems oi ON o.OrderId = oi.OrderId
            GROUP BY
                o.OrderId, o.InvoiceNo, o.OrderDate, o.Status,
                c.CustomerId, c.ShopName, c.Phone, c.Area, o.PaidAmount;
            """,
            """
            IF TYPE_ID('dbo.OrderItemType') IS NULL
            CREATE TYPE dbo.OrderItemType AS TABLE (
                ProductId INT NOT NULL,
                Quantity DECIMAL(18,2) NOT NULL,
                UnitPrice DECIMAL(18,2) NOT NULL
            );
            """,
            """
            CREATE OR ALTER PROCEDURE dbo.sp_SaveOrderMasterDetails
                @OrderId INT = 0,
                @InvoiceNo NVARCHAR(30),
                @CustomerId INT,
                @OrderDate DATE,
                @Status NVARCHAR(20),
                @PaidAmount DECIMAL(18,2),
                @Items dbo.OrderItemType READONLY,
                @ResultOrderId INT OUTPUT
            AS
            BEGIN
                SET NOCOUNT ON;
                SET XACT_ABORT ON;
            
                BEGIN TRAN;
            
                IF @OrderId = 0
                BEGIN
                    INSERT INTO Orders (InvoiceNo, CustomerId, OrderDate, Status, PaidAmount)
                    VALUES (@InvoiceNo, @CustomerId, @OrderDate, @Status, @PaidAmount);
            
                    SET @ResultOrderId = SCOPE_IDENTITY();
                END
                ELSE
                BEGIN
                    UPDATE Orders
                    SET InvoiceNo = @InvoiceNo,
                        CustomerId = @CustomerId,
                        OrderDate = @OrderDate,
                        Status = @Status,
                        PaidAmount = @PaidAmount
                    WHERE OrderId = @OrderId;
            
                    DELETE FROM OrderItems WHERE OrderId = @OrderId;
                    SET @ResultOrderId = @OrderId;
                END
            
                INSERT INTO OrderItems (OrderId, ProductId, Quantity, UnitPrice)
                SELECT @ResultOrderId, ProductId, Quantity, UnitPrice
                FROM @Items;
            
                COMMIT TRAN;
            END;
            """,
        ];
        foreach (var script in scripts)
            await db.Database.ExecuteSqlRawAsync(script);
    }
}
