# DeshAgro — Order Management System

A full-stack order management app for wholesale distribution. Record shop orders with multiple line items, track payments and dues, and manage order status from a clean Angular Material interface backed by an ASP.NET Core Web API and SQL Server.

![.NET](https://img.shields.io/badge/.NET-10-512BD4)
![Angular](https://img.shields.io/badge/Angular-22-DD0031)
![SQL Server](https://img.shields.io/badge/SQL%20Server-LocalDB-CC2927)

## Features

- Create, edit, delete and list orders (master–detail)
- Search orders by invoice number or shop name
- Product price auto-fills on selection, with live line total, order total and due
- Order statuses: `Pending`, `Delivered`, `Cancelled`
- Validation: unique invoice number, at least one item, paid amount cannot exceed the total
- Transactional save through a stored procedure with a table-valued parameter
- Database, sample data (in Bangla) and SQL objects are created automatically on first run

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Angular 22 (standalone components, signals, reactive forms), Angular Material |
| Backend | ASP.NET Core Web API (.NET 10), Entity Framework Core 10 |
| Database | SQL Server (LocalDB by default) |
| API docs | OpenAPI + Swagger UI |

## Project Structure

```
├── DeshAgro-Api/
│   ├── DeshAgro.slnx
│   └── DeshAgro.Api/
│       ├── Controllers/      # OrdersController
│       ├── Data/             # DbContext and database initializer
│       ├── DTOs/             # Request and response records
│       ├── Models/           # Entities
│       └── Program.cs
└── DeshAgro-Web/
    └── deshagro-web/
        ├── src/app/
        │   ├── models/       # TypeScript interfaces
        │   ├── orders/       # Order list and order form
        │   └── services/     # API service and error interceptor
        └── proxy.conf.json   # Forwards /api to the backend
```

## Getting Started

### Prerequisites

- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- [Node.js](https://nodejs.org/) (a version supported by Angular 22) and npm
- SQL Server LocalDB (installed with Visual Studio) or any SQL Server instance

### 1. Clone the repository

```bash
git clone https://github.com/USERNAME/REPO-NAME.git
cd REPO-NAME
```

### 2. Run the backend

```bash
cd DeshAgro-Api/DeshAgro.Api
dotnet dev-certs https --trust
dotnet run --launch-profile https
```

- API: `https://localhost:7001`
- Swagger UI: `https://localhost:7001/swagger` (Development only)

To use a different SQL Server, change `ConnectionStrings:DefaultConnection` in `appsettings.json`.

### 3. Run the frontend

In a second terminal, from the repository root:

```bash
cd DeshAgro-Web/deshagro-web
npm install
npm start
```

The app opens at `http://localhost:4200`.

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/orders?search={text}` | List order summaries (search is optional) |
| `GET` | `/api/orders/{id}` | Get one order with its items |
| `GET` | `/api/orders/lookups` | Get customers and products |
| `POST` | `/api/orders/save` | Create (`orderId: 0`) or update an order |
| `DELETE` | `/api/orders/{id}` | Delete an order and its items |

### Sample request: `POST /api/orders/save`

```json
{
  "orderId": 0,
  "invoiceNo": "INV-0001",
  "customerId": 1,
  "orderDate": "2026-12-23",
  "status": "Pending",
  "paidAmount": 5000,
  "items": [
    { "productId": 1, "quantity": 2, "unitPrice": 3200 }
  ]
}
```

Response:

```json
{ "orderId": 1 }
```

## Database

**Tables:** `Customers`, `Products`, `Orders`, `OrderItems`

| SQL object | Purpose |
|---|---|
| `sp_SaveOrderMasterDetails` | Saves an order and its items in one transaction |
| `OrderItemType` | Table type used to pass items to the procedure |
| `vw_OrderSummary` | Order totals and dues, available for reporting |
| `fn_CalcLineTotal` | Line total calculation used by the view |

The schema is created with `EnsureCreated()`, so EF Core migrations are not used. After changing a model, drop the database and run the API again (this deletes its data).

## Roadmap

- [ ] Authentication and role-based access
- [ ] Stock deduction when orders are delivered
- [ ] Customer and product management screens
- [ ] Printable challan / invoice
- [ ] EF Core migrations
- [ ] Pagination for the order list
