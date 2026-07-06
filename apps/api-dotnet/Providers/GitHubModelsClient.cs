using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using AgentForge.Api.Models;
using Microsoft.Extensions.Options;

namespace AgentForge.Api.Providers;

public sealed class GitHubModelsClient : IModelClient
{
    private readonly HttpClient _httpClient;
    private readonly GitHubModelsOptions _options;
    private readonly ILogger<GitHubModelsClient> _logger;

    public GitHubModelsClient(
        HttpClient httpClient,
        IOptions<GitHubModelsOptions> options,
        ILogger<GitHubModelsClient> logger)
    {
        _httpClient = httpClient;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<ModelResponse> GenerateAsync(
        string prompt,
        string input,
        CancellationToken cancellationToken)
    {
        var content = string.IsNullOrWhiteSpace(input)
            ? prompt
            : $"""
               {prompt}

               Additional context:
               {input}
               """;

        var request = new ChatCompletionRequest(
            Model: _options.Model,
            Messages:
            [
                new ChatMessage(
                    Role: "user",
                    Content: content)
            ]);

        _logger.LogInformation(
            "Calling GitHub Models with model {Model}",
            _options.Model);

        using var response = await _httpClient.PostAsJsonAsync(
            "chat/completions",
            request,
            cancellationToken);

        var responseBody = await response.Content.ReadAsStringAsync(
            cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            throw new HttpRequestException(
                $"GitHub Models returned HTTP " +
                $"{(int)response.StatusCode}: {responseBody}");
        }

        var payload =
            JsonSerializer.Deserialize<ChatCompletionResponse>(
                responseBody,
                new JsonSerializerOptions(JsonSerializerDefaults.Web))
            ?? throw new InvalidOperationException(
                "GitHub Models returned an empty response.");

        var output = payload.Choices
            .FirstOrDefault()?
            .Message
            .Content;

        if (string.IsNullOrWhiteSpace(output))
        {
            throw new InvalidOperationException(
                "GitHub Models returned no generated content.");
        }

        return new ModelResponse(
            Provider: "github-models",
            Model: payload.Model ?? _options.Model,
            Output: output,
            EstimatedCostUsd: 0m);
    }

    private sealed record ChatCompletionRequest(
        string Model,
        IReadOnlyCollection<ChatMessage> Messages);

    private sealed record ChatMessage(
        string Role,
        string Content);

    private sealed record ChatCompletionResponse(
        string? Model,
        IReadOnlyCollection<ChatChoice> Choices);

    private sealed record ChatChoice(
        ChatMessage Message);
}
