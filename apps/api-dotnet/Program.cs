using System.Net.Http.Headers;
using AgentForge.Api.Evaluation;
using AgentForge.Api.Models;
using AgentForge.Api.Providers;
using Microsoft.Extensions.Options;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();
builder.Services.AddSingleton<KeywordEvaluator>();
builder.Services.AddScoped<EvaluationRunner>();

var modelProvider =
    builder.Configuration["ModelProvider"]
    ?? "Development";

switch (modelProvider.ToLowerInvariant())
{
    case "development":
        builder.Services.AddSingleton<
            IModelClient,
            DevelopmentModelClient>();
        break;

    case "githubmodels":
    case "github-models":
        builder.Services
            .AddOptions<GitHubModelsOptions>()
            .BindConfiguration(
                GitHubModelsOptions.SectionName)
            .Validate(
                options => Uri.TryCreate(
                    options.Endpoint,
                    UriKind.Absolute,
                    out _),
                "GitHub Models endpoint must be a valid URI.")
            .Validate(
                options =>
                    !string.IsNullOrWhiteSpace(options.Model),
                "GitHub Models model is required.")
            .Validate(
                options =>
                    !string.IsNullOrWhiteSpace(options.Token),
                "GitHub Models token is required.")
            .Validate(
                options => options.TimeoutSeconds > 0,
                "Timeout must be greater than zero.")
            .ValidateOnStart();

        builder.Services.AddHttpClient<
            IModelClient,
            GitHubModelsClient>(
            (serviceProvider, client) =>
            {
                var options = serviceProvider
                    .GetRequiredService<
                        IOptions<GitHubModelsOptions>>()
                    .Value;

                client.BaseAddress = new Uri(
                    options.Endpoint.TrimEnd('/') + "/");

                client.Timeout = TimeSpan.FromSeconds(
                    options.TimeoutSeconds);

                client.DefaultRequestHeaders.Authorization =
                    new AuthenticationHeaderValue(
                        "Bearer",
                        options.Token);

                client.DefaultRequestHeaders.Accept.Add(
                    new MediaTypeWithQualityHeaderValue(
                        "application/vnd.github+json"));

                client.DefaultRequestHeaders.Add(
                    "X-GitHub-Api-Version",
                    "2022-11-28");
            });
        break;

    default:
        throw new InvalidOperationException(
            $"Unsupported model provider: {modelProvider}");
}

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
            var validationErrors = ValidateRequest(request);

            if (validationErrors.Count > 0)
            {
                return Results.ValidationProblem(
                    validationErrors);
            }

            try
            {
                var result = await runner.RunAsync(
                    request,
                    cancellationToken);

                return Results.Ok(result);
            }
            catch (HttpRequestException)
            {
                return Results.Problem(
                    title: "Model provider request failed",
                    detail:
                        "The configured model provider could not complete the request.",
                    statusCode:
                        StatusCodes.Status502BadGateway);
            }
            catch (TaskCanceledException)
                when (!cancellationToken.IsCancellationRequested)
            {
                return Results.Problem(
                    title: "Model provider timed out",
                    detail:
                        "The configured model provider exceeded its timeout.",
                    statusCode:
                        StatusCodes.Status504GatewayTimeout);
            }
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
