using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace DrinksOrdering.Tests;

public sealed class ApiIntegrationTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public ApiIntegrationTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task GetHealth_ReturnsOkWithDemoStatus()
    {
        var response = await _client.GetAsync("/api/health");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var root = doc.RootElement;
        Assert.True(root.GetProperty("ok").GetBoolean());

        var db = root.GetProperty("db");
        Assert.False(db.GetProperty("connected").GetBoolean());
        Assert.Equal("demo", db.GetProperty("mode").GetString());
        Assert.True(db.TryGetProperty("server", out _));
        Assert.True(db.TryGetProperty("database", out _));
    }

    [Fact]
    public async Task GetTables_ReturnsExpectedPascalCaseSchema()
    {
        var response = await _client.GetAsync("/api/tables");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var root = doc.RootElement;
        Assert.Equal("demo", root.GetProperty("source").GetString());

        var tables = root.GetProperty("tables");
        Assert.Equal(12, tables.GetArrayLength());

        var first = tables[0];
        Assert.True(first.TryGetProperty("TableId", out _));
        Assert.True(first.TryGetProperty("TableNumber", out _));
        Assert.True(first.TryGetProperty("Seats", out _));
        Assert.True(first.TryGetProperty("Zone", out _));
        Assert.True(first.TryGetProperty("IsActive", out _));
    }

    [Fact]
    public async Task GetDrinks_ReturnsExpectedPascalCaseSchema()
    {
        var response = await _client.GetAsync("/api/drinks");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var root = doc.RootElement;
        Assert.Equal("demo", root.GetProperty("source").GetString());

        var drinks = root.GetProperty("drinks");
        Assert.Equal(12, drinks.GetArrayLength());

        var first = drinks[0];
        Assert.True(first.TryGetProperty("DrinkId", out _));
        Assert.True(first.TryGetProperty("Name", out _));
        Assert.True(first.TryGetProperty("Category", out _));
        Assert.True(first.TryGetProperty("Description", out _));
        Assert.True(first.TryGetProperty("Price", out _));
        Assert.True(first.TryGetProperty("IsAvailable", out _));
    }

    [Fact]
    public async Task PostOrder_ValidPayload_Returns201AndPersistsInRecentOrders()
    {
        var payload = new
        {
            tableNumber = 3,
            items = new[]
            {
                new { drinkId = 1, quantity = 2 },
                new { drinkId = 2, quantity = 1 }
            }
        };

        var response = await _client.PostAsJsonAsync("/api/orders", payload);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var root = doc.RootElement;
        Assert.True(root.TryGetProperty("OrderId", out _));
        var invoiceNumber = root.GetProperty("InvoiceNumber").GetString();
        Assert.NotNull(invoiceNumber);
        Assert.Equal(3, root.GetProperty("TableNumber").GetInt32());
        Assert.Equal(11.50m, root.GetProperty("Subtotal").GetDecimal());
        Assert.Equal(0.05m, root.GetProperty("TaxRate").GetDecimal());
        Assert.Equal(0.58m, root.GetProperty("TaxAmount").GetDecimal());
        Assert.Equal(12.08m, root.GetProperty("TotalAmount").GetDecimal());
        Assert.Equal("Confirmed", root.GetProperty("Status").GetString());
        Assert.True(root.TryGetProperty("CreatedAt", out _));
        Assert.Equal(2, root.GetProperty("Items").GetArrayLength());
        Assert.Equal("demo", root.GetProperty("source").GetString());

        var historyResponse = await _client.GetAsync("/api/orders");
        Assert.Equal(HttpStatusCode.OK, historyResponse.StatusCode);

        using var historyDoc = JsonDocument.Parse(await historyResponse.Content.ReadAsStringAsync());
        var orders = historyDoc.RootElement.GetProperty("orders").EnumerateArray().ToList();
        Assert.Contains(orders, o => o.GetProperty("InvoiceNumber").GetString() == invoiceNumber);
    }

    [Fact]
    public async Task PostOrder_InvalidPayloads_Return422WithErrorField()
    {
        var badTable = await _client.PostAsJsonAsync("/api/orders", new
        {
            tableNumber = 0,
            items = new[] { new { drinkId = 1, quantity = 1 } }
        });
        Assert.Equal(HttpStatusCode.UnprocessableEntity, badTable.StatusCode);
        using (var d = JsonDocument.Parse(await badTable.Content.ReadAsStringAsync()))
        {
            Assert.False(string.IsNullOrWhiteSpace(d.RootElement.GetProperty("error").GetString()));
        }

        var emptyItems = await _client.PostAsJsonAsync("/api/orders", new
        {
            tableNumber = 1,
            items = Array.Empty<object>()
        });
        Assert.Equal(HttpStatusCode.UnprocessableEntity, emptyItems.StatusCode);
        using (var d = JsonDocument.Parse(await emptyItems.Content.ReadAsStringAsync()))
        {
            Assert.False(string.IsNullOrWhiteSpace(d.RootElement.GetProperty("error").GetString()));
        }

        var badQty = await _client.PostAsJsonAsync("/api/orders", new
        {
            tableNumber = 1,
            items = new[] { new { drinkId = 1, quantity = 100 } }
        });
        Assert.Equal(HttpStatusCode.UnprocessableEntity, badQty.StatusCode);
        using (var d = JsonDocument.Parse(await badQty.Content.ReadAsStringAsync()))
        {
            Assert.False(string.IsNullOrWhiteSpace(d.RootElement.GetProperty("error").GetString()));
        }
    }

    [Fact]
    public async Task GetRoot_ServesIndexHtml()
    {
        var response = await _client.GetAsync("/");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("text/html", response.Content.Headers.ContentType?.MediaType);

        var html = await response.Content.ReadAsStringAsync();
        Assert.Contains("Brew &amp; Pour", html);
    }
}
