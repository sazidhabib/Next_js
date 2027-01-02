using DrinksOrdering.Web.Configuration;
using DrinksOrdering.Web.Data;
using DrinksOrdering.Web.Endpoints;
using DrinksOrdering.Web.Services;

var builder = WebApplication.CreateBuilder(args);

// Match Express 100kb JSON payload limit
builder.WebHost.ConfigureKestrel(options =>
{
    options.Limits.MaxRequestBodySize = 100 * 1024;
});

// Support PORT env var if ASPNETCORE_URLS is not explicitly set
var portEnv = Environment.GetEnvironmentVariable("PORT");
var urlsEnv = Environment.GetEnvironmentVariable("ASPNETCORE_URLS");
if (string.IsNullOrWhiteSpace(urlsEnv) && int.TryParse(portEnv, out var port) && port > 0)
{
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");
}

// Configuration (appsettings.json + env var overrides matching Node.js .env)
builder.Services
    .AddOptions<DatabaseOptions>()
    .Bind(builder.Configuration.GetSection(DatabaseOptions.SectionName))
    .PostConfigure(options => options.ApplyEnvironmentOverrides());

// Services
builder.Services.AddSingleton<IDbConnectionFactory, SqlConnectionFactory>();
builder.Services.AddSingleton<IDemoOrderStore, DemoOrderStore>();
builder.Services.AddScoped<IOrderService, OrderService>();

var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();

app.MapOrderEndpoints();
app.MapFallbackToFile("index.html");

app.Run();

public partial class Program { }
