using System.Text.Json.Serialization;

namespace DrinksOrdering.Web.Models;

public sealed class Order
{
    [JsonPropertyName("OrderId")]
    public int OrderId { get; init; }

    [JsonPropertyName("InvoiceNumber")]
    public string InvoiceNumber { get; init; } = string.Empty;

    [JsonPropertyName("TableNumber")]
    public int TableNumber { get; init; }

    [JsonPropertyName("Subtotal")]
    public decimal Subtotal { get; init; }

    [JsonPropertyName("TaxRate")]
    public decimal TaxRate { get; init; }

    [JsonPropertyName("TaxAmount")]
    public decimal TaxAmount { get; init; }

    [JsonPropertyName("TotalAmount")]
    public decimal TotalAmount { get; init; }

    [JsonPropertyName("Status")]
    public string Status { get; init; } = "Confirmed";

    [JsonPropertyName("CreatedAt")]
    public DateTime CreatedAt { get; init; }

    [JsonPropertyName("Items")]
    public List<OrderItem> Items { get; init; } = [];

    [JsonPropertyName("source")]
    public string Source { get; init; } = "demo";
}
