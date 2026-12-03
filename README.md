# Mythri Fashions — API (backend)

ASP.NET Core 8 Web API for the Mythri Fashions store: products, customer accounts, orders and the staff-only admin console.

> **Branches:** this branch (`mythri_BE`) holds the **API**. The **Angular frontend** is on the [`mythri_FE`](../../tree/mythri_FE) branch.

| | |
|---|---|
| Framework | ASP.NET Core 8, controllers |
| Data | EF Core 8 — SQLite by default (`mythri.db`), SQL Server optional |
| Auth | JWT bearer tokens, roles **Admin** (company staff) and **Customer** |
| Port | http://localhost:5080 |

## Run it

```bash
cd backend/MythriFashions.Api
cp appsettings.Development.example.json appsettings.Development.json
# edit it: set Jwt:Key (32+ random characters) and Seed:AdminPassword
dotnet run --launch-profile http
```

On first start the API creates the database, adds the starter catalogue and creates the first admin (`admin@mythrifashions.in` with the password from `Seed:AdminPassword`).

The frontend (`npm start` on the `mythri_FE` branch) forwards `/api` and `/uploads` to this port.

## Endpoints

| Area | Endpoints | Access |
|---|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/auth/me`, `POST /api/auth/change-password` | public / signed-in |
| Catalogue | `GET /api/products`, `GET /api/products/{id}` | public |
| Orders | `POST /api/orders`, `GET /api/orders/mine`, `GET /api/orders/{number}`, `POST /api/orders/{number}/cancel` | signed-in customer |
| Admin | `/api/admin/stats`, `/products`, `/uploads`, `/orders`, `/orders/{id}/status`, `/users` | **Admin role only** |

- Public sign-up always creates a **Customer**. Admins are created only by other admins.
- Prices, coupons (`MYTHRI10`, `FESTIVE20`), shipping and stock are calculated on the server.
- Login and register are rate-limited (10 per minute per IP).

## Production settings

Never commit secrets. Set them with environment variables:

```bash
Jwt__Key="<long random secret, 32+ chars>"
Seed__AdminPassword="<strong password>"
Database__Provider="SqlServer"
ConnectionStrings__SqlServer="Server=...;Database=MythriFashions;..."
Cors__Origins__0="https://your-site.example"
```
