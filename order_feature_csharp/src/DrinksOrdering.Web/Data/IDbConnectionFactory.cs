using DrinksOrdering.Web.Models;
using Microsoft.Data.SqlClient;

namespace DrinksOrdering.Web.Data;

public interface IDbConnectionFactory
{
    Task<SqlConnection?> TryOpenConnectionAsync(CancellationToken ct = default);
    Task<DbStatus> CheckHealthAsync(CancellationToken ct = default);
    DbStatus GetStatus();
    int CommandTimeoutSeconds { get; }
}
