using System.Text.Json.Serialization;

namespace DrinksOrdering.Web.Models;

public sealed record DiningTable(
    [property: JsonPropertyName("TableId")] int TableId,
    [property: JsonPropertyName("TableNumber")] int TableNumber,
    [property: JsonPropertyName("Seats")] int Seats,
    [property: JsonPropertyName("Zone")] string Zone,
    [property: JsonPropertyName("IsActive")] bool IsActive);
