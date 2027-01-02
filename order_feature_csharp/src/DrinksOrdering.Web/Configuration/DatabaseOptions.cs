namespace DrinksOrdering.Web.Configuration;

public sealed class DatabaseOptions
{
    public const string SectionName = "Database";

    public string Server { get; set; } = "localhost";
    public int Port { get; set; } = 1433;
    public string Database { get; set; } = "DrinksOrderDB";
    public string User { get; set; } = "sa";
    public string Password { get; set; } = string.Empty;
    public bool Encrypt { get; set; } = false;
    public bool TrustServerCertificate { get; set; } = true;
    public int ConnectTimeoutSeconds { get; set; } = 5;
    public int CommandTimeoutSeconds { get; set; } = 10;

    public void ApplyEnvironmentOverrides()
    {
        var server = Environment.GetEnvironmentVariable("DB_SERVER");
        if (!string.IsNullOrWhiteSpace(server))
        {
            Server = server.Trim();
        }

        var portRaw = Environment.GetEnvironmentVariable("DB_PORT");
        if (int.TryParse(portRaw, out var port) && port > 0)
        {
            Port = port;
        }

        var database = Environment.GetEnvironmentVariable("DB_DATABASE");
        if (!string.IsNullOrWhiteSpace(database))
        {
            Database = database.Trim();
        }

        var user = Environment.GetEnvironmentVariable("DB_USER");
        if (!string.IsNullOrWhiteSpace(user))
        {
            User = user.Trim();
        }

        var password = Environment.GetEnvironmentVariable("DB_PASSWORD");
        if (password is not null)
        {
            Password = password;
        }

        var encryptRaw = Environment.GetEnvironmentVariable("DB_ENCRYPT");
        if (!string.IsNullOrWhiteSpace(encryptRaw))
        {
            Encrypt = string.Equals(encryptRaw, "true", StringComparison.OrdinalIgnoreCase);
        }

        var trustRaw = Environment.GetEnvironmentVariable("DB_TRUST_SERVER_CERTIFICATE");
        if (!string.IsNullOrWhiteSpace(trustRaw))
        {
            TrustServerCertificate = !string.Equals(trustRaw, "false", StringComparison.OrdinalIgnoreCase);
        }
    }
}
