namespace DrinksOrdering.Web.Services;

public sealed class OrderValidationException : Exception
{
    public int StatusCode => 422;

    public OrderValidationException(string message) : base(message)
    {
    }
}
