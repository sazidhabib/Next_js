using System.Text.Json.Serialization;

namespace DrinksOrdering.Web.Models;

public sealed record Drink(
    [property: JsonPropertyName("DrinkId")] int DrinkId,
    [property: JsonPropertyName("Name")] string Name,
    [property: JsonPropertyName("Category")] string Category,
    [property: JsonPropertyName("Description")] string? Description,
    [property: JsonPropertyName("Price")] decimal Price,
    [property: JsonPropertyName("IsAvailable")] bool IsAvailable);
