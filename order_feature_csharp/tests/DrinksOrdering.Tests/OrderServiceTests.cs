using System.Text.RegularExpressions;
using DrinksOrdering.Web.Data;
using DrinksOrdering.Web.Models;
using DrinksOrdering.Web.Services;
using Microsoft.Data.SqlClient;
using Xunit;

namespace DrinksOrdering.Tests;

public sealed class OrderServiceTests
{
    private sealed class FakeDemoConnectionFactory : IDbConnectionFactory
    {
        public int CommandTimeoutSeconds => 10;

        public Task<SqlConnection?> TryOpenConnectionAsync(CancellationToken ct = default) =>
            Task.FromResult<SqlConnection?>(null);

        public Task<DbStatus> CheckHealthAsync(CancellationToken ct = default) =>
            Task.FromResult(GetStatus());

        public DbStatus GetStatus() => new(false, "demo", "localhost", "DrinksOrderDB");
    }

    private static OrderService CreateSut() =>
        new(new FakeDemoConnectionFactory(), new DemoOrderStore());

    [Fact]
    public async Task GetTablesAsync_Returns12DemoTablesInOrder()
    {
        var sut = CreateSut();

        var result = await sut.GetTablesAsync();

        Assert.Equal("demo", result.Source);
        Assert.Equal(12, result.Tables.Count);
        Assert.Equal(Enumerable.Range(1, 12), result.Tables.Select(t => t.TableNumber));
    }

    [Fact]
    public async Task GetDrinksAsync_Returns12DemoDrinksWithPrices()
    {
        var sut = CreateSut();

        var result = await sut.GetDrinksAsync();

        Assert.Equal("demo", result.Source);
        Assert.Equal(12, result.Drinks.Count);
        Assert.All(result.Drinks, d => Assert.True(d.Price > 0));
    }

    [Fact]
    public async Task CreateOrderAsync_MergesDuplicateDrinksAndCalculatesTaxAndTotalAccurately()
    {
        var sut = CreateSut();
        var items = new List<CreateOrderItemRequest>
        {
            new() { DrinkId = 1, Quantity = 2 }, // Espresso Double $3.50 x 2 = $7.00
            new() { DrinkId = 1, Quantity = 1 }, // Merged -> total qty 3 = $10.50
            new() { DrinkId = 3, Quantity = 2 }  // Iced Caramel Latte $5.25 x 2 = $10.50
        };

        var order = await sut.CreateOrderAsync(4, items);

        Assert.Equal(1, order.OrderId);
        Assert.Equal(4, order.TableNumber);
        Assert.Matches(new Regex(@"^INV-\d{8}-\d{4}$"), order.InvoiceNumber);
        Assert.Equal("Confirmed", order.Status);
        Assert.Equal("demo", order.Source);
        Assert.Equal(2, order.Items.Count);
        Assert.Equal(3, order.Items[0].Quantity);
        Assert.Equal(10.50m, order.Items[0].LineTotal);
        Assert.Equal(2, order.Items[1].Quantity);
        Assert.Equal(10.50m, order.Items[1].LineTotal);
        Assert.Equal(21.00m, order.Subtotal);
        Assert.Equal(0.05m, order.TaxRate);
        Assert.Equal(1.05m, order.TaxAmount);
        Assert.Equal(22.05m, order.TotalAmount);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(999)]
    public async Task CreateOrderAsync_InvalidTable_ThrowsOrderValidationException(int tableNumber)
    {
        var sut = CreateSut();
        var items = new List<CreateOrderItemRequest>
        {
            new() { DrinkId = 1, Quantity = 1 }
        };

        await Assert.ThrowsAsync<OrderValidationException>(() =>
            sut.CreateOrderAsync(tableNumber, items));
    }

    [Fact]
    public async Task CreateOrderAsync_EmptyItems_ThrowsOrderValidationException()
    {
        var sut = CreateSut();

        await Assert.ThrowsAsync<OrderValidationException>(() =>
            sut.CreateOrderAsync(1, []));
    }

    [Theory]
    [InlineData(1, 0)]
    [InlineData(1, 100)]
    [InlineData(999, 1)]
    public async Task CreateOrderAsync_InvalidItemsOrQuantities_ThrowsOrderValidationException(
        int drinkId,
        int quantity)
    {
        var sut = CreateSut();
        var items = new List<CreateOrderItemRequest>
        {
            new() { DrinkId = drinkId, Quantity = quantity }
        };

        await Assert.ThrowsAsync<OrderValidationException>(() =>
            sut.CreateOrderAsync(1, items));
    }

    [Fact]
    public async Task GetRecentOrdersAsync_ReturnsNewestFirstAndClampsLimit()
    {
        var sut = CreateSut();
        var first = await sut.CreateOrderAsync(1, [new() { DrinkId = 1, Quantity = 1 }]);
        var second = await sut.CreateOrderAsync(2, [new() { DrinkId = 2, Quantity = 1 }]);

        var all = await sut.GetRecentOrdersAsync(100);
        Assert.Equal("demo", all.Source);
        Assert.Equal(2, all.Orders.Count);
        Assert.Equal(second.OrderId, all.Orders[0].OrderId);
        Assert.Equal(first.OrderId, all.Orders[1].OrderId);

        var clamped = await sut.GetRecentOrdersAsync(0);
        Assert.Single(clamped.Orders);
        Assert.Equal(second.OrderId, clamped.Orders[0].OrderId);
    }
}
