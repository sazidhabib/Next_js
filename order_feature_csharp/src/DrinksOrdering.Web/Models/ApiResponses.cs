using System.Text.Json.Serialization;

namespace DrinksOrdering.Web.Models;

public sealed record DbStatus(
    [property: JsonPropertyName("connected")] bool Connected,
    [property: JsonPropertyName("mode")] string Mode,
    [property: JsonPropertyName("server")] string Server,
    [property: JsonPropertyName("database")] string Database);

public sealed record HealthResponse(
    [property: JsonPropertyName("ok")] bool Ok,
    [property: JsonPropertyName("db")] DbStatus Db);

public sealed record TablesResponse(
    [property: JsonPropertyName("source")] string Source,
    [property: JsonPropertyName("tables")] IReadOnlyList<DiningTable> Tables);

public sealed record DrinksResponse(
    [property: JsonPropertyName("source")] string Source,
    [property: JsonPropertyName("drinks")] IReadOnlyList<Drink> Drinks);

public sealed record OrdersResponse(
    [property: JsonPropertyName("source")] string Source,
    [property: JsonPropertyName("orders")] IReadOnlyList<Order> Orders);

public sealed record ErrorResponse(
    [property: JsonPropertyName("error")] string Error);
