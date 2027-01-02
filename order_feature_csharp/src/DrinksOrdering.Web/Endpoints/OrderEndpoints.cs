using System.Text.Json;
using DrinksOrdering.Web.Data;
using DrinksOrdering.Web.Models;
using DrinksOrdering.Web.Services;

namespace DrinksOrdering.Web.Endpoints;

public static class OrderEndpoints
{
    public static WebApplication MapOrderEndpoints(this WebApplication app)
    {
        app.MapGet("/api/health", async (IDbConnectionFactory dbFactory, CancellationToken ct) =>
        {
            var status = await dbFactory.CheckHealthAsync(ct);
            return Results.Ok(new HealthResponse(true, status));
        });

        app.MapGet("/api/tables", async (
            IOrderService orderService,
            ILoggerFactory loggerFactory,
            CancellationToken ct) =>
        {
            try
            {
                var data = await orderService.GetTablesAsync(ct);
                return Results.Ok(data);
            }
            catch (Exception ex)
            {
                loggerFactory.CreateLogger("OrderEndpoints").LogError(ex, "GET /api/tables failed");
                return Results.Json(new ErrorResponse("Failed to load dining tables."), statusCode: 500);
            }
        });

        app.MapGet("/api/drinks", async (
            IOrderService orderService,
            ILoggerFactory loggerFactory,
            CancellationToken ct) =>
        {
            try
            {
                var data = await orderService.GetDrinksAsync(ct);
                return Results.Ok(data);
            }
            catch (Exception ex)
            {
                loggerFactory.CreateLogger("OrderEndpoints").LogError(ex, "GET /api/drinks failed");
                return Results.Json(new ErrorResponse("Failed to load drinks menu."), statusCode: 500);
            }
        });

        app.MapPost("/api/orders", async (
            HttpContext httpContext,
            IOrderService orderService,
            ILoggerFactory loggerFactory,
            CancellationToken ct) =>
        {
            CreateOrderRequest? request;
            try
            {
                request = await httpContext.Request.ReadFromJsonAsync<CreateOrderRequest>(
                    new JsonSerializerOptions { PropertyNameCaseInsensitive = true },
                    ct);
            }
            catch (JsonException)
            {
                return Results.UnprocessableEntity(new ErrorResponse("Invalid request body."));
            }

            if (request?.TableNumber is null or <= 0)
            {
                return Results.UnprocessableEntity(new ErrorResponse("Please select a valid table number."));
            }

            if (request.Items is not { Count: > 0 })
            {
                return Results.UnprocessableEntity(
                    new ErrorResponse("Please select at least one drink before placing an order."));
            }

            try
            {
                var order = await orderService.CreateOrderAsync(request.TableNumber.Value, request.Items, ct);
                return Results.Created($"/api/orders/{order.OrderId}", order);
            }
            catch (OrderValidationException ex)
            {
                return Results.UnprocessableEntity(new ErrorResponse(ex.Message));
            }
            catch (Exception ex)
            {
                loggerFactory.CreateLogger("OrderEndpoints").LogError(ex, "POST /api/orders failed");
                return Results.Json(new ErrorResponse("Failed to save order."), statusCode: 500);
            }
        });

        app.MapGet("/api/orders", async (
            HttpContext httpContext,
            IOrderService orderService,
            ILoggerFactory loggerFactory,
            CancellationToken ct) =>
        {
            try
            {
                int? limit = int.TryParse(httpContext.Request.Query["limit"], out var parsed)
                    ? parsed
                    : null;

                var data = await orderService.GetRecentOrdersAsync(limit, ct);
                return Results.Ok(data);
            }
            catch (Exception ex)
            {
                loggerFactory.CreateLogger("OrderEndpoints").LogError(ex, "GET /api/orders failed");
                return Results.Json(new ErrorResponse("Failed to load recent orders."), statusCode: 500);
            }
        });

        return app;
    }
}
