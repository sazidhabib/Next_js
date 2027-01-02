using DrinksOrdering.Web.Configuration;
using DrinksOrdering.Web.Models;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Options;

namespace DrinksOrdering.Web.Data;

public sealed class SqlConnectionFactory : IDbConnectionFactory
{
    private readonly DatabaseOptions _options;
    private readonly ILogger<SqlConnectionFactory> _logger;
    private readonly string _connectionString;
    private volatile bool _isConnected;

    public SqlConnectionFactory(
        IOptions<DatabaseOptions> options,
        ILogger<SqlConnectionFactory> logger)
    {
        _options = options.Value;
        _logger = logger;

        var builder = new SqlConnectionStringBuilder
        {
            DataSource = $"{_options.Server},{_options.Port}",
            InitialCatalog = _options.Database,
            UserID = _options.User,
            Password = _options.Password,
            Encrypt = _options.Encrypt,
            TrustServerCertificate = _options.TrustServerCertificate,
            ConnectTimeout = _options.ConnectTimeoutSeconds,
            MaxPoolSize = 10,
            MinPoolSize = 0
        };

        _connectionString = builder.ConnectionString;
    }

    public int CommandTimeoutSeconds => _options.CommandTimeoutSeconds;

    public async Task<SqlConnection?> TryOpenConnectionAsync(CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(_options.Password))
        {
            _isConnected = false;
            return null;
        }

        SqlConnection? connection = null;
        try
        {
            connection = new SqlConnection(_connectionString);
            await connection.OpenAsync(ct);
            if (!_isConnected)
            {
                _logger.LogInformation(
                    "[DB] Connected to Microsoft SQL Server ({Server}/{Database})",
                    _options.Server,
                    _options.Database);
            }
            _isConnected = true;
            return connection;
        }
        catch (Exception ex) when (ex is SqlException or InvalidOperationException or TimeoutException)
        {
            connection?.Dispose();
            _isConnected = false;
            _logger.LogWarning(
                "[DB] MSSQL unavailable ({Message}). Running in Demo Memory Mode.",
                ex.Message);
            return null;
        }
    }

    public async Task<DbStatus> CheckHealthAsync(CancellationToken ct = default)
    {
        await using var conn = await TryOpenConnectionAsync(ct);
        return GetStatus();
    }

    public DbStatus GetStatus() => new(
        Connected: _isConnected,
        Mode: _isConnected ? "mssql" : "demo",
        Server: _options.Server,
        Database: _options.Database);
}
