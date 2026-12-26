# Brew & Pour — Drinks Ordering System

A mobile-responsive drinks ordering web app built with **raw HTML, CSS, and Vanilla JavaScript**, backed by **Node.js (Express)** and **Microsoft SQL Server (MSSQL)**.

## Features
- **3-Tab Mobile-Responsive Flow**:
  1. **Table Tab**: Choose a table number (Tables 1–12 with zone and seat info).
  2. **Drinks Tab**: Browse drinks by category or search, view each drink's price, and adjust quantities with `+` / `-` buttons.
  3. **Invoice Tab**: Review the itemized invoice showing each chosen drink's unit price, quantity, line amount, subtotal, 5% tax, and grand total. Confirm to save to SQL Server and print the invoice.
- **Microsoft SQL Server Integration**: Parameterized T-SQL queries with transactional order creation (`dbo.DiningTables`, `dbo.Drinks`, `dbo.Orders`, `dbo.OrderItems`).
- **Demo Mode Fallback**: If SQL Server is not yet configured in `.env`, the app runs in in-memory demo mode so you can test the UI immediately.

## Setup Instructions

### 1. Create the Microsoft SQL Server Database
Run `database/schema.sql` in **SQL Server Management Studio (SSMS)** or via `sqlcmd`:

```powershell
sqlcmd -S localhost -U sa -P "YourStrong!Password123" -i database\schema.sql
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your Microsoft SQL Server credentials:

```powershell
Copy-Item .env.example .env
```

### 3. Install Dependencies & Start the Server
```powershell
npm install
npm start
```

Open `http://localhost:3000` in your browser (or on your phone via your local network IP).
