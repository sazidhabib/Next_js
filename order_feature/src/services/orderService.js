const { sql, getPool } = require('../db');

const TAX_RATE = 0.05;

// Fallback seed data when MSSQL is not yet configured/running
const DEMO_TABLES = [
  { TableId: 1, TableNumber: 1, Seats: 2, Zone: 'Window', IsActive: true },
  { TableId: 2, TableNumber: 2, Seats: 2, Zone: 'Window', IsActive: true },
  { TableId: 3, TableNumber: 3, Seats: 4, Zone: 'Main Hall', IsActive: true },
  { TableId: 4, TableNumber: 4, Seats: 4, Zone: 'Main Hall', IsActive: true },
  { TableId: 5, TableNumber: 5, Seats: 4, Zone: 'Main Hall', IsActive: true },
  { TableId: 6, TableNumber: 6, Seats: 6, Zone: 'Main Hall', IsActive: true },
  { TableId: 7, TableNumber: 7, Seats: 2, Zone: 'Patio', IsActive: true },
  { TableId: 8, TableNumber: 8, Seats: 4, Zone: 'Patio', IsActive: true },
  { TableId: 9, TableNumber: 9, Seats: 6, Zone: 'Patio', IsActive: true },
  { TableId: 10, TableNumber: 10, Seats: 4, Zone: 'Lounge', IsActive: true },
  { TableId: 11, TableNumber: 11, Seats: 6, Zone: 'Lounge', IsActive: true },
  { TableId: 12, TableNumber: 12, Seats: 8, Zone: 'Lounge', IsActive: true }
];

const DEMO_DRINKS = [
  { DrinkId: 1, Name: 'Espresso Double', Category: 'Coffee', Description: 'Rich double shot of freshly pulled house roast', Price: 3.50, IsAvailable: true },
  { DrinkId: 2, Name: 'Cappuccino', Category: 'Coffee', Description: 'Velvety microfoam over balanced espresso', Price: 4.50, IsAvailable: true },
  { DrinkId: 3, Name: 'Iced Caramel Latte', Category: 'Coffee', Description: 'Chilled espresso, milk, and house caramel drizzle', Price: 5.25, IsAvailable: true },
  { DrinkId: 4, Name: 'Cold Brew Tonic', Category: 'Coffee', Description: '18-hour cold brew poured over crisp tonic and orange peel', Price: 5.50, IsAvailable: true },
  { DrinkId: 5, Name: 'Matcha Oat Latte', Category: 'Tea', Description: 'Ceremonial grade Uji matcha whisked with creamy oat milk', Price: 5.75, IsAvailable: true },
  { DrinkId: 6, Name: 'Peach Iced Tea', Category: 'Tea', Description: 'Brewed black tea infused with ripe white peach', Price: 4.00, IsAvailable: true },
  { DrinkId: 7, Name: 'Earl Grey Reserve', Category: 'Tea', Description: 'Aromatic loose-leaf bergamot black tea served hot', Price: 3.75, IsAvailable: true },
  { DrinkId: 8, Name: 'Classic Mojito Zero', Category: 'Mocktails', Description: 'Muddled fresh mint, lime juice, cane syrup, and soda', Price: 5.00, IsAvailable: true },
  { DrinkId: 9, Name: 'Berry Hibiscus Fizz', Category: 'Mocktails', Description: 'Tart hibiscus infusion with crushed berries and sparkle', Price: 5.50, IsAvailable: true },
  { DrinkId: 10, Name: 'Fresh Orange Juice', Category: 'Juices', Description: '100% cold-pressed Valencia oranges, no added sugar', Price: 4.75, IsAvailable: true },
  { DrinkId: 11, Name: 'Mango Passion Cooler', Category: 'Juices', Description: 'Alphonso mango blended with tangy passionfruit', Price: 5.25, IsAvailable: true },
  { DrinkId: 12, Name: 'Sparkling Mineral Water', Category: 'Soft Drinks', Description: 'Chilled 500ml glass bottle with a slice of lemon', Price: 2.75, IsAvailable: true }
];

const demoOrders = [];
let demoOrderIdSeq = 1;

function generateInvoiceNumber() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `INV-${y}${m}${d}-${rand}`;
}

function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

async function getTables() {
  const pool = await getPool();
  if (!pool) {
    return { source: 'demo', tables: DEMO_TABLES };
  }

  const result = await pool.request().query(`
    SELECT TableId, TableNumber, Seats, Zone, IsActive
    FROM dbo.DiningTables
    WHERE IsActive = 1
    ORDER BY TableNumber ASC
  `);

  return { source: 'mssql', tables: result.recordset };
}

async function getDrinks() {
  const pool = await getPool();
  if (!pool) {
    return { source: 'demo', drinks: DEMO_DRINKS };
  }

  const result = await pool.request().query(`
    SELECT DrinkId, Name, Category, Description, Price, IsAvailable
    FROM dbo.Drinks
    WHERE IsAvailable = 1
    ORDER BY Category ASC, Name ASC
  `);

  return {
    source: 'mssql',
    drinks: result.recordset.map((d) => ({ ...d, Price: Number(d.Price) }))
  };
}

async function createOrder(tableNumber, rawItems) {
  const pool = await getPool();
  const invoiceNumber = generateInvoiceNumber();

  // Merge duplicate drinkIds safely
  const qtyByDrinkId = new Map();
  for (const item of rawItems) {
    const drinkId = Number.parseInt(item.drinkId, 10);
    const qty = Number.parseInt(item.quantity, 10);
    if (!Number.isInteger(drinkId) || drinkId <= 0 || !Number.isInteger(qty) || qty <= 0 || qty > 99) {
      const err = new Error('Invalid drink item or quantity (must be between 1 and 99).');
      err.statusCode = 422;
      throw err;
    }
    qtyByDrinkId.set(drinkId, (qtyByDrinkId.get(drinkId) || 0) + qty);
  }

  if (!pool) {
    const table = DEMO_TABLES.find((t) => t.TableNumber === tableNumber);
    if (!table) {
      const err = new Error(`Table ${tableNumber} does not exist.`);
      err.statusCode = 422;
      throw err;
    }

    const lineItems = [];
    let subtotal = 0;

    for (const [drinkId, quantity] of qtyByDrinkId.entries()) {
      const drink = DEMO_DRINKS.find((d) => d.DrinkId === drinkId && d.IsAvailable);
      if (!drink) {
        const err = new Error(`Drink ID ${drinkId} is unavailable.`);
        err.statusCode = 422;
        throw err;
      }
      const lineTotal = roundMoney(drink.Price * quantity);
      subtotal = roundMoney(subtotal + lineTotal);
      lineItems.push({
        DrinkId: drink.DrinkId,
        DrinkName: drink.Name,
        UnitPrice: drink.Price,
        Quantity: quantity,
        LineTotal: lineTotal
      });
    }

    const taxAmount = roundMoney(subtotal * TAX_RATE);
    const totalAmount = roundMoney(subtotal + taxAmount);

    const order = {
      OrderId: demoOrderIdSeq++,
      InvoiceNumber: invoiceNumber,
      TableNumber: tableNumber,
      Subtotal: subtotal,
      TaxRate: TAX_RATE,
      TaxAmount: taxAmount,
      TotalAmount: totalAmount,
      Status: 'Confirmed',
      CreatedAt: new Date().toISOString(),
      Items: lineItems,
      source: 'demo'
    };

    demoOrders.unshift(order);
    return order;
  }

  // Real Microsoft SQL Server Transaction
  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    // 1. Validate Table exists
    const tableCheck = await new sql.Request(transaction)
      .input('TableNumber', sql.Int, tableNumber)
      .query('SELECT TableNumber FROM dbo.DiningTables WHERE TableNumber = @TableNumber AND IsActive = 1');

    if (tableCheck.recordset.length === 0) {
      const err = new Error(`Table ${tableNumber} does not exist.`);
      err.statusCode = 422;
      throw err;
    }

    // 2. Fetch authoritative drink prices from MSSQL (never trust client prices)
    const drinkIds = Array.from(qtyByDrinkId.keys());
    const drinkReq = new sql.Request(transaction);
    const paramNames = drinkIds.map((id, idx) => {
      const pName = `id${idx}`;
      drinkReq.input(pName, sql.Int, id);
      return `@${pName}`;
    });

    const drinksResult = await drinkReq.query(`
      SELECT DrinkId, Name, Price
      FROM dbo.Drinks
      WHERE IsAvailable = 1 AND DrinkId IN (${paramNames.join(', ')})
    `);

    const drinkMap = new Map(drinksResult.recordset.map((d) => [d.DrinkId, d]));
    const lineItems = [];
    let subtotal = 0;

    for (const [drinkId, quantity] of qtyByDrinkId.entries()) {
      const drink = drinkMap.get(drinkId);
      if (!drink) {
        const err = new Error(`Drink ID ${drinkId} is unavailable.`);
        err.statusCode = 422;
        throw err;
      }
      const unitPrice = Number(drink.Price);
      const lineTotal = roundMoney(unitPrice * quantity);
      subtotal = roundMoney(subtotal + lineTotal);
      lineItems.push({
        DrinkId: drink.DrinkId,
        DrinkName: drink.Name,
        UnitPrice: unitPrice,
        Quantity: quantity,
        LineTotal: lineTotal
      });
    }

    const taxAmount = roundMoney(subtotal * TAX_RATE);
    const totalAmount = roundMoney(subtotal + taxAmount);

    // 3. Insert Order Header
    const orderInsert = await new sql.Request(transaction)
      .input('InvoiceNumber', sql.NVarChar(30), invoiceNumber)
      .input('TableNumber', sql.Int, tableNumber)
      .input('Subtotal', sql.Decimal(10, 2), subtotal)
      .input('TaxRate', sql.Decimal(5, 4), TAX_RATE)
      .input('TaxAmount', sql.Decimal(10, 2), taxAmount)
      .input('TotalAmount', sql.Decimal(10, 2), totalAmount)
      .query(`
        INSERT INTO dbo.Orders (InvoiceNumber, TableNumber, Subtotal, TaxRate, TaxAmount, TotalAmount, Status)
        OUTPUT INSERTED.OrderId, INSERTED.CreatedAt
        VALUES (@InvoiceNumber, @TableNumber, @Subtotal, @TaxRate, @TaxAmount, @TotalAmount, N'Confirmed')
      `);

    const { OrderId, CreatedAt } = orderInsert.recordset[0];

    // 4. Insert Order Line Items
    for (const item of lineItems) {
      await new sql.Request(transaction)
        .input('OrderId', sql.Int, OrderId)
        .input('DrinkId', sql.Int, item.DrinkId)
        .input('DrinkName', sql.NVarChar(100), item.DrinkName)
        .input('UnitPrice', sql.Decimal(10, 2), item.UnitPrice)
        .input('Quantity', sql.Int, item.Quantity)
        .input('LineTotal', sql.Decimal(10, 2), item.LineTotal)
        .query(`
          INSERT INTO dbo.OrderItems (OrderId, DrinkId, DrinkName, UnitPrice, Quantity, LineTotal)
          VALUES (@OrderId, @DrinkId, @DrinkName, @UnitPrice, @Quantity, @LineTotal)
        `);
    }

    await transaction.commit();

    return {
      OrderId,
      InvoiceNumber: invoiceNumber,
      TableNumber: tableNumber,
      Subtotal: subtotal,
      TaxRate: TAX_RATE,
      TaxAmount: taxAmount,
      TotalAmount: totalAmount,
      Status: 'Confirmed',
      CreatedAt,
      Items: lineItems,
      source: 'mssql'
    };
  } catch (err) {
    await transaction.rollback().catch(() => {});
    throw err;
  }
}

async function getRecentOrders(limit = 15) {
  const safeLimit = Math.min(Math.max(Number.parseInt(limit, 10) || 15, 1), 50);
  const pool = await getPool();
  if (!pool) {
    return { source: 'demo', orders: demoOrders.slice(0, safeLimit) };
  }

  const ordersRes = await pool.request()
    .input('Limit', sql.Int, safeLimit)
    .query(`
      SELECT TOP (@Limit)
        OrderId, InvoiceNumber, TableNumber, Subtotal, TaxRate, TaxAmount, TotalAmount, Status, CreatedAt
      FROM dbo.Orders
      ORDER BY CreatedAt DESC
    `);

  const orders = ordersRes.recordset.map((o) => ({
    ...o,
    Subtotal: Number(o.Subtotal),
    TaxRate: Number(o.TaxRate),
    TaxAmount: Number(o.TaxAmount),
    TotalAmount: Number(o.TotalAmount),
    Items: []
  }));

  if (orders.length > 0) {
    const req = pool.request();
    const idParams = orders.map((o, idx) => {
      const p = `oid${idx}`;
      req.input(p, sql.Int, o.OrderId);
      return `@${p}`;
    });

    const itemsRes = await req.query(`
      SELECT OrderId, DrinkId, DrinkName, UnitPrice, Quantity, LineTotal
      FROM dbo.OrderItems
      WHERE OrderId IN (${idParams.join(', ')})
      ORDER BY OrderItemId ASC
    `);

    const byOrder = new Map();
    for (const item of itemsRes.recordset) {
      if (!byOrder.has(item.OrderId)) byOrder.set(item.OrderId, []);
      byOrder.get(item.OrderId).push({
        DrinkId: item.DrinkId,
        DrinkName: item.DrinkName,
        UnitPrice: Number(item.UnitPrice),
        Quantity: item.Quantity,
        LineTotal: Number(item.LineTotal)
      });
    }

    for (const order of orders) {
      order.Items = byOrder.get(order.OrderId) || [];
    }
  }

  return { source: 'mssql', orders };
}

module.exports = {
  TAX_RATE,
  getTables,
  getDrinks,
  createOrder,
  getRecentOrders
};
