namespace DrinksOrdering.Web.Models;

public sealed class CreateOrderRequest
{
    public int? TableNumber { get; set; }
    public List<CreateOrderItemRequest>? Items { get; set; }
}

public sealed class CreateOrderItemRequest
{
    public int? DrinkId { get; set; }
    public int? Quantity { get; set; }
}
