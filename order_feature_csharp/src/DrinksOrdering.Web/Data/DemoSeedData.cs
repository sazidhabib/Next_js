using DrinksOrdering.Web.Models;

namespace DrinksOrdering.Web.Data;

public static class DemoSeedData
{
    public static readonly IReadOnlyList<DiningTable> Tables =
    [
        new(1, 1, 2, "Window", true),
        new(2, 2, 2, "Window", true),
        new(3, 3, 4, "Main Hall", true),
        new(4, 4, 4, "Main Hall", true),
        new(5, 5, 4, "Main Hall", true),
        new(6, 6, 6, "Main Hall", true),
        new(7, 7, 2, "Patio", true),
        new(8, 8, 4, "Patio", true),
        new(9, 9, 6, "Patio", true),
        new(10, 10, 4, "Lounge", true),
        new(11, 11, 6, "Lounge", true),
        new(12, 12, 8, "Lounge", true)
    ];

    public static readonly IReadOnlyList<Drink> Drinks =
    [
        new(1, "Espresso Double", "Coffee", "Rich double shot of freshly pulled house roast", 3.50m, true),
        new(2, "Cappuccino", "Coffee", "Velvety microfoam over balanced espresso", 4.50m, true),
        new(3, "Iced Caramel Latte", "Coffee", "Chilled espresso, milk, and house caramel drizzle", 5.25m, true),
        new(4, "Cold Brew Tonic", "Coffee", "18-hour cold brew poured over crisp tonic and orange peel", 5.50m, true),
        new(5, "Matcha Oat Latte", "Tea", "Ceremonial grade Uji matcha whisked with creamy oat milk", 5.75m, true),
        new(6, "Peach Iced Tea", "Tea", "Brewed black tea infused with ripe white peach", 4.00m, true),
        new(7, "Earl Grey Reserve", "Tea", "Aromatic loose-leaf bergamot black tea served hot", 3.75m, true),
        new(8, "Classic Mojito Zero", "Mocktails", "Muddled fresh mint, lime juice, cane syrup, and soda", 5.00m, true),
        new(9, "Berry Hibiscus Fizz", "Mocktails", "Tart hibiscus infusion with crushed berries and sparkle", 5.50m, true),
        new(10, "Fresh Orange Juice", "Juices", "100% cold-pressed Valencia oranges, no added sugar", 4.75m, true),
        new(11, "Mango Passion Cooler", "Juices", "Alphonso mango blended with tangy passionfruit", 5.25m, true),
        new(12, "Sparkling Mineral Water", "Soft Drinks", "Chilled 500ml glass bottle with a slice of lemon", 2.75m, true)
    ];
}

public interface IDemoOrderStore
{
    int NextOrderId();
    void AddOrder(Order order);
    IReadOnlyList<Order> GetRecentOrders(int limit);
}

public sealed class DemoOrderStore : IDemoOrderStore
{
    private readonly object _lock = new();
    private readonly List<Order> _orders = [];
    private int _nextOrderId;

    public int NextOrderId() => Interlocked.Increment(ref _nextOrderId);

    public void AddOrder(Order order)
    {
        lock (_lock)
        {
            _orders.Insert(0, order);
        }
    }

    public IReadOnlyList<Order> GetRecentOrders(int limit)
    {
        lock (_lock)
        {
            return _orders.Take(limit).ToList();
        }
    }
}
