# Brew & Pour — Drinks Ordering System (C# / ASP.NET Core 8)

A standalone C# (.NET 8) port of the **Brew & Pour** drinks ordering web app, using **ASP.NET Core Minimal APIs**, **Microsoft.Data.SqlClient** (raw parameterized T-SQL with transactions), and the responsive HTML/CSS/JS frontend served from `wwwroot/`.

## Features
- **3-Tab Mobile-Responsive Flow**:
  1. **Table Tab**: Choose a table number (Tables 1–12 with zone and seat info).
  2. **Drinks Tab**: Browse drinks by category or search, view each drink's price, and adjust quantities with `+` / `-` buttons.
  3. **Invoice Tab**: Review the itemized invoice (unit price, quantity, line amount, subtotal, 5% tax, and grand total). Confirm to save to SQL Server and print.
- **Microsoft SQL Server Integration**: Parameterized T-SQL queries with `SqlTransaction` order creation (`dbo.DiningTables`, `dbo.Drinks`, `dbo.Orders`, `dbo.OrderItems`).
- **Demo Mode Fallback**: If SQL Server password is not configured or the server is unreachable, the app runs in thread-safe in-memory demo mode so you can test the UI immediately.
- **Exact API Parity**: Matches the Node.js API contract (`/api/health`, `/api/tables`, `/api/drinks`, `POST /api/orders`, `GET /api/orders`) with exact JSON field casing.

## Prerequisites
- **.NET 8 SDK**
- **Microsoft SQL Server** (optional — app runs in Demo Mode without it)

## Setup & Running

### 1. (Optional) Create the Microsoft SQL Server Database
Run `database/schema.sql` in **SQL Server Management Studio (SSMS)** or via `sqlcmd`:

```powershell
sqlcmd -S localhost -U sa -P "YourStrong!Password123" -i database\schema.sql
```

### 2. (Optional) Configure Database Connection
Edit `src/DrinksOrdering.Web/appsettings.json` under `"Database"`, **or** set environment variables (which override `appsettings.json`):

| Env Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `5000` | HTTP port (if `ASPNETCORE_URLS` is not set) |
| `DB_SERVER` | `localhost` | SQL Server host |
| `DB_PORT` | `1433` | SQL Server port |
| `DB_DATABASE` | `DrinksOrderDB` | Database name |
| `DB_USER` | `sa` | SQL login username |
| `DB_PASSWORD` | *(empty)* | SQL login password (empty = Demo Mode) |
| `DB_ENCRYPT` | `false` | Enable TLS encryption |
| `DB_TRUST_SERVER_CERTIFICATE` | `true` | Trust self-signed server certificate |

### 3. Run the Application
```powershell
dotnet run --project src/DrinksOrdering.Web
```

Open `http://localhost:5000` in your browser.

### 4. Run Tests
```powershell
dotnet test DrinksOrderingSystem.sln
```

## Project Structure
```text
DrinksOrderingSystem.sln
├── database/schema.sql                 # MSSQL schema & seed data
├── src/DrinksOrdering.Web/
│   ├── Program.cs                      # DI, Kestrel limits, static files, endpoints
│   ├── Configuration/DatabaseOptions.cs
│   ├── Data/                           # SqlConnectionFactory & thread-safe DemoOrderStore
│   ├── Models/                         # DTOs with explicit JsonPropertyName attributes
│   ├── Services/                       # OrderService (transactional MSSQL + demo mode)
│   ├── Endpoints/OrderEndpoints.cs     # Minimal API route handlers
│   └── wwwroot/                        # index.html, styles.css, app.js
└── tests/DrinksOrdering.Tests/
    ├── OrderServiceTests.cs            # Unit tests
    └── ApiIntegrationTests.cs          # WebApplicationFactory HTTP integration tests
```
