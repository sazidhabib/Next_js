using DrinksOrdering.Web.Models;

namespace DrinksOrdering.Web.Services;

public interface IOrderService
{
    Task<TablesResponse> GetTablesAsync(CancellationToken ct = default);
    Task<DrinksResponse> GetDrinksAsync(CancellationToken ct = default);
    Task<Order> CreateOrderAsync(int tableNumber, IReadOnlyList<CreateOrderItemRequest> rawItems, CancellationToken ct = default);
    Task<OrdersResponse> GetRecentOrdersAsync(int? limit = null, CancellationToken ct = default);
}
