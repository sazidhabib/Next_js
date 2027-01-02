using System.Text.Json.Serialization;

namespace DrinksOrdering.Web.Models;

public sealed record OrderItem(
    [property: JsonPropertyName("DrinkId")] int DrinkId,
    [property: JsonPropertyName("DrinkName")] string DrinkName,
    [property: JsonPropertyName("UnitPrice")] decimal UnitPrice,
    [property: JsonPropertyName("Quantity")] int Quantity,
    [property: JsonPropertyName("LineTotal")] decimal LineTotal);
