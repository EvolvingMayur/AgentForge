using AgentForge.Api.Evaluation;
using AgentForge.Api.Models;
using AgentForge.Api.Providers;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();

builder.Services.AddSingleton<KeywordEvaluator>();
builder.Services.AddSingleton<IModelClient, DevelopmentModelClient>();
builder.Services.AddScoped<EvaluationRunner>();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.MapPost(
        "/api/evaluation-runs",
        async (
            EvaluationRequest request,
            EvaluationRunner runner,
            CancellationToken cancellationToken) =>
        {
            var validationErrors =
                ValidateRequest(request);

            if (validationErrors.Count > 0)
            {
                return Results.ValidationProblem(validationErrors);
            }

            var result = await runner.RunAsync(
                request,
                cancellationToken);

            return Results.Ok(result);
        })
    .WithName("CreateEvaluationRun");

app.Run();

static Dictionary<string, string[]> ValidateRequest(
    EvaluationRequest request)
{
    var errors = new Dictionary<string, string[]>();

    if (string.IsNullOrWhiteSpace(request.Prompt))
    {
        errors[nameof(request.Prompt)] =
            ["Prompt is required."];
    }

    if (request.ExpectedTerms is null ||
        request.ExpectedTerms.Count == 0)
    {
        errors[nameof(request.ExpectedTerms)] =
            ["At least one expected term is required."];
    }

    return errors;
}

public partial class Program;
