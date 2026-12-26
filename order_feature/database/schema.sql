-- =============================================
-- Drinks Ordering System - Microsoft SQL Server
-- =============================================

IF DB_ID(N'DrinksOrderDB') IS NULL
BEGIN
    CREATE DATABASE DrinksOrderDB;
END
GO

USE DrinksOrderDB;
GO

-- 1. Dining Tables
IF OBJECT_ID(N'dbo.DiningTables', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.DiningTables (
        TableId     INT IDENTITY(1,1) PRIMARY KEY,
        TableNumber INT NOT NULL UNIQUE,
        Seats       INT NOT NULL DEFAULT 4,
        Zone        NVARCHAR(40) NOT NULL DEFAULT N'Main Hall',
        IsActive    BIT NOT NULL DEFAULT 1
    );
END
GO

-- 2. Drinks Menu
IF OBJECT_ID(N'dbo.Drinks', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Drinks (
        DrinkId     INT IDENTITY(1,1) PRIMARY KEY,
        Name        NVARCHAR(100) NOT NULL,
        Category    NVARCHAR(50) NOT NULL,
        Description NVARCHAR(255) NULL,
        Price       DECIMAL(10, 2) NOT NULL CHECK (Price >= 0),
        IsAvailable BIT NOT NULL DEFAULT 1,
        CreatedAt   DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END
GO

-- 3. Orders (Invoices)
IF OBJECT_ID(N'dbo.Orders', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Orders (
        OrderId       INT IDENTITY(1,1) PRIMARY KEY,
        InvoiceNumber NVARCHAR(30) NOT NULL UNIQUE,
        TableNumber   INT NOT NULL,
        Subtotal      DECIMAL(10, 2) NOT NULL,
        TaxRate       DECIMAL(5, 4) NOT NULL DEFAULT 0.0500,
        TaxAmount     DECIMAL(10, 2) NOT NULL,
        TotalAmount   DECIMAL(10, 2) NOT NULL,
        Status        NVARCHAR(20) NOT NULL DEFAULT N'Confirmed',
        CreatedAt     DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT FK_Orders_DiningTables FOREIGN KEY (TableNumber)
            REFERENCES dbo.DiningTables(TableNumber)
    );
END
GO

-- 4. Order Items (Invoice Line Items)
IF OBJECT_ID(N'dbo.OrderItems', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.OrderItems (
        OrderItemId INT IDENTITY(1,1) PRIMARY KEY,
        OrderId     INT NOT NULL,
        DrinkId     INT NOT NULL,
        DrinkName   NVARCHAR(100) NOT NULL,
        UnitPrice   DECIMAL(10, 2) NOT NULL,
        Quantity    INT NOT NULL CHECK (Quantity > 0),
        LineTotal   DECIMAL(10, 2) NOT NULL,
        CONSTRAINT FK_OrderItems_Orders FOREIGN KEY (OrderId)
            REFERENCES dbo.Orders(OrderId) ON DELETE CASCADE,
        CONSTRAINT FK_OrderItems_Drinks FOREIGN KEY (DrinkId)
            REFERENCES dbo.Drinks(DrinkId)
    );
END
GO

-- Seed Tables (1 to 12)
IF NOT EXISTS (SELECT 1 FROM dbo.DiningTables)
BEGIN
    INSERT INTO dbo.DiningTables (TableNumber, Seats, Zone) VALUES
        (1,  2, N'Window'),
        (2,  2, N'Window'),
        (3,  4, N'Main Hall'),
        (4,  4, N'Main Hall'),
        (5,  4, N'Main Hall'),
        (6,  6, N'Main Hall'),
        (7,  2, N'Patio'),
        (8,  4, N'Patio'),
        (9,  6, N'Patio'),
        (10, 4, N'Lounge'),
        (11, 6, N'Lounge'),
        (12, 8, N'Lounge');
END
GO

-- Seed Drinks Menu
IF NOT EXISTS (SELECT 1 FROM dbo.Drinks)
BEGIN
    INSERT INTO dbo.Drinks (Name, Category, Description, Price) VALUES
        (N'Espresso Double',       N'Coffee',    N'Rich double shot of freshly pulled house roast',              3.50),
        (N'Cappuccino',            N'Coffee',    N'Velvety microfoam over balanced espresso',                    4.50),
        (N'Iced Caramel Latte',    N'Coffee',    N'Chilled espresso, milk, and house caramel drizzle',           5.25),
        (N'Cold Brew Tonic',       N'Coffee',    N'18-hour cold brew poured over crisp tonic and orange peel',   5.50),
        (N'Matcha Oat Latte',      N'Tea',       N'Ceremonial grade Uji matcha whisked with creamy oat milk',    5.75),
        (N'Peach Iced Tea',        N'Tea',       N'Brewed black tea infused with ripe white peach',              4.00),
        (N'Earl Grey Reserve',     N'Tea',       N'Aromatic loose-leaf bergamot black tea served hot',           3.75),
        (N'Classic Mojito Zero',   N'Mocktails', N'Muddled fresh mint, lime juice, cane syrup, and soda',        5.00),
        (N'Berry Hibiscus Fizz',   N'Mocktails', N'Tart hibiscus infusion with crushed berries and sparkle',     5.50),
        (N'Fresh Orange Juice',    N'Juices',    N'100% cold-pressed Valencia oranges, no added sugar',          4.75),
        (N'Mango Passion Cooler',  N'Juices',    N'Alphonso mango blended with tangy passionfruit',              5.25),
        (N'Sparkling Mineral Water', N'Soft Drinks', N'Chilled 500ml glass bottle with a slice of lemon',        2.75);
END
GO
