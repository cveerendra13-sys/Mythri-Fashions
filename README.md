# Mythri Fashions — Women’s Ethnic Wear

Online store for sarees, bridal silks, lehengas, suits and kurtis, with a staff-only admin console.

> **Branches:** this branch (`mythri_FE`) holds the **Angular frontend**. The **API** is on the [`mythri_BE`](../../tree/mythri_BE) branch, in `backend/MythriFashions.Api`.

| Part | Tech | Folder |
|---|---|---|
| Storefront + Admin console | Angular 22, plain CSS | `src/` |
| API | ASP.NET Core 8, EF Core, JWT | `backend/MythriFashions.Api/` on branch `mythri_BE` |
| Database | SQLite by default (`mythri.db`), or SQL Server | — |

## Run it locally

First-time setup — check out the `mythri_BE` branch for the API, then create its local settings file (it is git-ignored):

```bash
cd backend/MythriFashions.Api
cp appsettings.Development.example.json appsettings.Development.json
# then edit it: set Jwt:Key (32+ random characters) and Seed:AdminPassword
```

Then open two terminals:

```bash
# 1) API  →  http://localhost:5080
cd backend/MythriFashions.Api
dotnet run --launch-profile http

# 2) Website  →  http://localhost:4200   (forwards /api to the API)
npm start
```

The first time the API starts, it creates the database, adds the starter catalogue and creates the first admin account.

## Who can do what

| Role | Who | Can |
|---|---|---|
| **Customer** | Anyone who signs up on the website | Browse, wishlist, check out, see and cancel their own orders, edit profile |
| **Admin** | Company employees only | Everything above, plus the **Admin console** (`/admin`): dashboard, products, orders, customers & staff |

- No one can sign up as an admin. Only an existing admin can create staff accounts, from **Admin → Customers & Staff → Add staff member**.
- The route guards in the web app block `/admin`. The API also checks the role on every `/api/admin/*` call.

### First admin login (development)

- Email: `admin@mythrifashions.in`
- Password: whatever you put in `appsettings.Development.json` → `Seed:AdminPassword` (used only when the database is first created)

**Change this password after your first login** (My Account → Password). In production, never keep it in a file. Set it, and the JWT key, with environment variables:

```bash
Jwt__Key="<a long random secret, 32+ chars>"
Seed__AdminPassword="<strong password>"
```

## Switching to SQL Server

In `appsettings.json` (or with environment variables):

```json
"Database": { "Provider": "SqlServer" },
"ConnectionStrings": { "SqlServer": "Server=YOURSERVER;Database=MythriFashions;Trusted_Connection=True;TrustServerCertificate=True" }
```

The tables are created automatically on startup.

## Admin console features
- **Dashboard:** revenue, today's orders, orders to fulfil, customers, low-stock alerts, a 7-day revenue chart and sales by category.
- **Products:** add and edit products, upload photos (JPG/PNG/WEBP up to 5 MB), set prices, MRP, stock, sizes, colours, occasions and badges, and show or hide items on the store.
- **Orders:** search and filter, view details, move each order through Placed → Confirmed → Packed → Shipped → Delivered, or cancel it (stock is returned).
- **Customers & Staff:** see each customer's orders and total spend, add staff, enable or disable accounts, and grant or remove admin access.

## Not yet included
- Online card/UPI payment gateway (Razorpay). Orders are currently Cash on Delivery or UPI on Delivery.
- Email/SMS notifications and password-reset emails.
