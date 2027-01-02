using System.Data;
using DrinksOrdering.Web.Data;
using DrinksOrdering.Web.Models;
using Microsoft.Data.SqlClient;

namespace DrinksOrdering.Web.Services;

public sealed class OrderService : IOrderService
{
    public const decimal TaxRate = 0.05m;

    private readonly IDbConnectionFactory _dbFactory;
    private readonly IDemoOrderStore _demoStore;

    public OrderService(IDbConnectionFactory dbFactory, IDemoOrderStore demoStore)
    {
        _dbFactory = dbFactory;
        _demoStore = demoStore;
    }

    public static decimal RoundMoney(decimal value) =>
        Math.Round(value, 2, MidpointRounding.AwayFromZero);

    private static string GenerateInvoiceNumber() =>
        $"INV-{DateTime.Now:yyyyMMdd}-{Random.Shared.Next(1000, 10000)}";

    public async Task<TablesResponse> GetTablesAsync(CancellationToken ct = default)
    {
        await using var conn = await _dbFactory.TryOpenConnectionAsync(ct);
        if (conn is null)
        {
            return new TablesResponse("demo", DemoSeedData.Tables);
        }

        const string query = """
            SELECT TableId, TableNumber, Seats, Zone, IsActive
            FROM dbo.DiningTables
            WHERE IsActive = 1
            ORDER BY TableNumber ASC
            """;

        await using var cmd = new SqlCommand(query, conn)
        {
            CommandTimeout = _dbFactory.CommandTimeoutSeconds
        };

        var tables = new List<DiningTable>();
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        while (await reader.ReadAsync(ct))
        {
            tables.Add(new DiningTable(
                TableId: reader.GetInt32(0),
                TableNumber: reader.GetInt32(1),
                Seats: reader.GetInt32(2),
                Zone: reader.GetString(3),
                IsActive: reader.GetBoolean(4)));
        }

        return new TablesResponse("mssql", tables);
    }

    public async Task<DrinksResponse> GetDrinksAsync(CancellationToken ct = default)
    {
        await using var conn = await _dbFactory.TryOpenConnectionAsync(ct);
        if (conn is null)
        {
            return new DrinksResponse("demo", DemoSeedData.Drinks);
        }

        const string query = """
            SELECT DrinkId, Name, Category, Description, Price, IsAvailable
            FROM dbo.Drinks
            WHERE IsAvailable = 1
            ORDER BY Category ASC, Name ASC
            """;

        await using var cmd = new SqlCommand(query, conn)
        {
            CommandTimeout = _dbFactory.CommandTimeoutSeconds
        };

        var drinks = new List<Drink>();
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        while (await reader.ReadAsync(ct))
        {
            drinks.Add(new Drink(
                DrinkId: reader.GetInt32(0),
                Name: reader.GetString(1),
                Category: reader.GetString(2),
                Description: reader.IsDBNull(3) ? null : reader.GetString(3),
                Price: reader.GetDecimal(4),
                IsAvailable: reader.GetBoolean(5)));
        }

        return new DrinksResponse("mssql", drinks);
    }

    public async Task<Order> CreateOrderAsync(
        int tableNumber,
        IReadOnlyList<CreateOrderItemRequest> rawItems,
        CancellationToken ct = default)
    {
        if (tableNumber <= 0)
        {
            throw new OrderValidationException("Please select a valid table number.");
        }

        if (rawItems is not { Count: > 0 })
        {
            throw new OrderValidationException("Please select at least one drink before placing an order.");
        }

        // Merge duplicate drinkIds safely while preserving insertion order
        var orderedIds = new List<int>();
        var qtyByDrinkId = new Dictionary<int, int>();

        foreach (var item in rawItems)
        {
            if (item.DrinkId is null or <= 0 || item.Quantity is null or <= 0 or > 99)
            {
                throw new OrderValidationException(
                    "Invalid drink item or quantity (must be between 1 and 99).");
            }

            var drinkId = item.DrinkId.Value;
            var qty = item.Quantity.Value;

            if (qtyByDrinkId.TryGetValue(drinkId, out var existing))
            {
                qtyByDrinkId[drinkId] = existing + qty;
            }
            else
            {
                orderedIds.Add(drinkId);
                qtyByDrinkId[drinkId] = qty;
            }
        }

        var invoiceNumber = GenerateInvoiceNumber();
        await using var conn = await _dbFactory.TryOpenConnectionAsync(ct);

        if (conn is null)
        {
            return CreateDemoOrder(tableNumber, invoiceNumber, orderedIds, qtyByDrinkId);
        }

        return await CreateSqlOrderAsync(conn, tableNumber, invoiceNumber, orderedIds, qtyByDrinkId, ct);
    }

    private Order CreateDemoOrder(
        int tableNumber,
        string invoiceNumber,
        List<int> orderedIds,
        Dictionary<int, int> qtyByDrinkId)
    {
        var table = DemoSeedData.Tables.FirstOrDefault(t => t.TableNumber == tableNumber);
        if (table is null)
        {
            throw new OrderValidationException($"Table {tableNumber} does not exist.");
        }

        var lineItems = new List<OrderItem>();
        decimal subtotal = 0m;

        foreach (var drinkId in orderedIds)
        {
            var drink = DemoSeedData.Drinks.FirstOrDefault(d => d.DrinkId == drinkId && d.IsAvailable);
            if (drink is null)
            {
                throw new OrderValidationException($"Drink ID {drinkId} is unavailable.");
            }

            var qty = qtyByDrinkId[drinkId];
            var lineTotal = RoundMoney(drink.Price * qty);
            subtotal = RoundMoney(subtotal + lineTotal);

            lineItems.Add(new OrderItem(
                DrinkId: drink.DrinkId,
                DrinkName: drink.Name,
                UnitPrice: drink.Price,
                Quantity: qty,
                LineTotal: lineTotal));
        }

        var taxAmount = RoundMoney(subtotal * TaxRate);
        var totalAmount = RoundMoney(subtotal + taxAmount);

        var order = new Order
        {
            OrderId = _demoStore.NextOrderId(),
            InvoiceNumber = invoiceNumber,
            TableNumber = tableNumber,
            Subtotal = subtotal,
            TaxRate = TaxRate,
            TaxAmount = taxAmount,
            TotalAmount = totalAmount,
            Status = "Confirmed",
            CreatedAt = DateTime.UtcNow,
            Items = lineItems,
            Source = "demo"
        };

        _demoStore.AddOrder(order);
        return order;
    }

    private async Task<Order> CreateSqlOrderAsync(
        SqlConnection conn,
        int tableNumber,
        string invoiceNumber,
        List<int> orderedIds,
        Dictionary<int, int> qtyByDrinkId,
        CancellationToken ct)
    {
        await using var tx = (SqlTransaction)await conn.BeginTransactionAsync(ct);

        try
        {
            // 1. Validate Table exists
            const string tableQuery = """
                SELECT TableNumber
                FROM dbo.DiningTables
                WHERE TableNumber = @TableNumber AND IsActive = 1
                """;

            await using (var tableCmd = new SqlCommand(tableQuery, conn, tx)
            {
                CommandTimeout = _dbFactory.CommandTimeoutSeconds
            })
            {
                tableCmd.Parameters.Add(new SqlParameter("@TableNumber", SqlDbType.Int) { Value = tableNumber });
                var result = await tableCmd.ExecuteScalarAsync(ct);
                if (result is null)
                {
                    throw new OrderValidationException($"Table {tableNumber} does not exist.");
                }
            }

            // 2. Fetch authoritative drink prices from MSSQL (never trust client prices)
            var drinkMap = new Dictionary<int, (string Name, decimal Price)>();
            await using (var drinkCmd = new SqlCommand { Connection = conn, Transaction = tx, CommandTimeout = _dbFactory.CommandTimeoutSeconds })
            {
                var paramNames = new string[orderedIds.Count];
                for (var i = 0; i < orderedIds.Count; i++)
                {
                    var name = $"@id{i}";
                    paramNames[i] = name;
                    drinkCmd.Parameters.Add(new SqlParameter(name, SqlDbType.Int) { Value = orderedIds[i] });
                }

                drinkCmd.CommandText = $"""
                    SELECT DrinkId, Name, Price
                    FROM dbo.Drinks
                    WHERE IsAvailable = 1 AND DrinkId IN ({string.Join(", ", paramNames)})
                    """;

                await using var reader = await drinkCmd.ExecuteReaderAsync(ct);
                while (await reader.ReadAsync(ct))
                {
                    drinkMap[reader.GetInt32(0)] = (reader.GetString(1), reader.GetDecimal(2));
                }
            }

            var lineItems = new List<OrderItem>();
            decimal subtotal = 0m;

            foreach (var drinkId in orderedIds)
            {
                if (!drinkMap.TryGetValue(drinkId, out var drink))
                {
                    throw new OrderValidationException($"Drink ID {drinkId} is unavailable.");
                }

                var qty = qtyByDrinkId[drinkId];
                var lineTotal = RoundMoney(drink.Price * qty);
                subtotal = RoundMoney(subtotal + lineTotal);

                lineItems.Add(new OrderItem(
                    DrinkId: drinkId,
                    DrinkName: drink.Name,
                    UnitPrice: drink.Price,
                    Quantity: qty,
                    LineTotal: lineTotal));
            }

            var taxAmount = RoundMoney(subtotal * TaxRate);
            var totalAmount = RoundMoney(subtotal + taxAmount);

            // 3. Insert Order Header
            const string insertOrderSql = """
                INSERT INTO dbo.Orders (InvoiceNumber, TableNumber, Subtotal, TaxRate, TaxAmount, TotalAmount, Status)
                OUTPUT INSERTED.OrderId, INSERTED.CreatedAt
                VALUES (@InvoiceNumber, @TableNumber, @Subtotal, @TaxRate, @TaxAmount, @TotalAmount, N'Confirmed')
                """;

            int orderId;
            DateTime createdAt;

            await using (var orderCmd = new SqlCommand(insertOrderSql, conn, tx)
            {
                CommandTimeout = _dbFactory.CommandTimeoutSeconds
            })
            {
                orderCmd.Parameters.Add(new SqlParameter("@InvoiceNumber", SqlDbType.NVarChar, 30) { Value = invoiceNumber });
                orderCmd.Parameters.Add(new SqlParameter("@TableNumber", SqlDbType.Int) { Value = tableNumber });
                orderCmd.Parameters.Add(new SqlParameter("@Subtotal", SqlDbType.Decimal) { Precision = 10, Scale = 2, Value = subtotal });
                orderCmd.Parameters.Add(new SqlParameter("@TaxRate", SqlDbType.Decimal) { Precision = 5, Scale = 4, Value = TaxRate });
                orderCmd.Parameters.Add(new SqlParameter("@TaxAmount", SqlDbType.Decimal) { Precision = 10, Scale = 2, Value = taxAmount });
                orderCmd.Parameters.Add(new SqlParameter("@TotalAmount", SqlDbType.Decimal) { Precision = 10, Scale = 2, Value = totalAmount });

                await using var reader = await orderCmd.ExecuteReaderAsync(ct);
                if (!await reader.ReadAsync(ct))
                {
                    throw new InvalidOperationException("Failed to retrieve inserted OrderId.");
                }
                orderId = reader.GetInt32(0);
                createdAt = reader.GetDateTime(1);
            }

            // 4. Insert Order Line Items
            const string insertItemSql = """
                INSERT INTO dbo.OrderItems (OrderId, DrinkId, DrinkName, UnitPrice, Quantity, LineTotal)
                VALUES (@OrderId, @DrinkId, @DrinkName, @UnitPrice, @Quantity, @LineTotal)
                """;

            foreach (var item in lineItems)
            {
                await using var itemCmd = new SqlCommand(insertItemSql, conn, tx)
                {
                    CommandTimeout = _dbFactory.CommandTimeoutSeconds
                };
                itemCmd.Parameters.Add(new SqlParameter("@OrderId", SqlDbType.Int) { Value = orderId });
                itemCmd.Parameters.Add(new SqlParameter("@DrinkId", SqlDbType.Int) { Value = item.DrinkId });
                itemCmd.Parameters.Add(new SqlParameter("@DrinkName", SqlDbType.NVarChar, 100) { Value = item.DrinkName });
                itemCmd.Parameters.Add(new SqlParameter("@UnitPrice", SqlDbType.Decimal) { Precision = 10, Scale = 2, Value = item.UnitPrice });
                itemCmd.Parameters.Add(new SqlParameter("@Quantity", SqlDbType.Int) { Value = item.Quantity });
                itemCmd.Parameters.Add(new SqlParameter("@LineTotal", SqlDbType.Decimal) { Precision = 10, Scale = 2, Value = item.LineTotal });
                await itemCmd.ExecuteNonQueryAsync(ct);
            }

            await tx.CommitAsync(ct);

            return new Order
            {
                OrderId = orderId,
                InvoiceNumber = invoiceNumber,
                TableNumber = tableNumber,
                Subtotal = subtotal,
                TaxRate = TaxRate,
                TaxAmount = taxAmount,
                TotalAmount = totalAmount,
                Status = "Confirmed",
                CreatedAt = createdAt,
                Items = lineItems,
                Source = "mssql"
            };
        }
        catch
        {
            try
            {
                await tx.RollbackAsync(CancellationToken.None);
            }
            catch
            {
                // Ignore rollback errors if connection dropped
            }
            throw;
        }
    }

    public async Task<OrdersResponse> GetRecentOrdersAsync(int? limit = null, CancellationToken ct = default)
    {
        var safeLimit = Math.Clamp(limit ?? 15, 1, 50);
        await using var conn = await _dbFactory.TryOpenConnectionAsync(ct);

        if (conn is null)
        {
            return new OrdersResponse("demo", _demoStore.GetRecentOrders(safeLimit));
        }

        const string ordersQuery = """
            SELECT TOP (@Limit)
                OrderId, InvoiceNumber, TableNumber, Subtotal, TaxRate, TaxAmount, TotalAmount, Status, CreatedAt
            FROM dbo.Orders
            ORDER BY CreatedAt DESC
            """;

        var orders = new List<Order>();
        await using (var cmd = new SqlCommand(ordersQuery, conn)
        {
            CommandTimeout = _dbFactory.CommandTimeoutSeconds
        })
        {
            cmd.Parameters.Add(new SqlParameter("@Limit", SqlDbType.Int) { Value = safeLimit });
            await using var reader = await cmd.ExecuteReaderAsync(ct);
            while (await reader.ReadAsync(ct))
            {
                orders.Add(new Order
                {
                    OrderId = reader.GetInt32(0),
                    InvoiceNumber = reader.GetString(1),
                    TableNumber = reader.GetInt32(2),
                    Subtotal = reader.GetDecimal(3),
                    TaxRate = reader.GetDecimal(4),
                    TaxAmount = reader.GetDecimal(5),
                    TotalAmount = reader.GetDecimal(6),
                    Status = reader.GetString(7),
                    CreatedAt = reader.GetDateTime(8),
                    Items = [],
                    Source = "mssql"
                });
            }
        }

        if (orders.Count > 0)
        {
            var byOrderId = orders.ToDictionary(o => o.OrderId, o => o.Items);
            await using var itemsCmd = new SqlCommand
            {
                Connection = conn,
                CommandTimeout = _dbFactory.CommandTimeoutSeconds
            };

            var paramNames = new string[orders.Count];
            for (var i = 0; i < orders.Count; i++)
            {
                var name = $"@oid{i}";
                paramNames[i] = name;
                itemsCmd.Parameters.Add(new SqlParameter(name, SqlDbType.Int) { Value = orders[i].OrderId });
            }

            itemsCmd.CommandText = $"""
                SELECT OrderId, DrinkId, DrinkName, UnitPrice, Quantity, LineTotal
                FROM dbo.OrderItems
                WHERE OrderId IN ({string.Join(", ", paramNames)})
                ORDER BY OrderItemId ASC
                """;

            await using var reader = await itemsCmd.ExecuteReaderAsync(ct);
            while (await reader.ReadAsync(ct))
            {
                var orderId = reader.GetInt32(0);
                if (byOrderId.TryGetValue(orderId, out var items))
                {
                    items.Add(new OrderItem(
                        DrinkId: reader.GetInt32(1),
                        DrinkName: reader.GetString(2),
                        UnitPrice: reader.GetDecimal(3),
                        Quantity: reader.GetInt32(4),
                        LineTotal: reader.GetDecimal(5)));
                }
            }
        }

        return new OrdersResponse("mssql", orders);
    }
}
