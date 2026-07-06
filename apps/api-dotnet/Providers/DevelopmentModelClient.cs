using AgentForge.Api.Models;

namespace AgentForge.Api.Providers;

public sealed class DevelopmentModelClient : IModelClient
{
    public async Task<ModelResponse> GenerateAsync(
        string prompt,
        string input,
        CancellationToken cancellationToken)
    {
        await Task.Delay(25, cancellationToken);

        var output =
            $"""
            Development provider response.

            Prompt: {prompt}
            Input: {input}

            A dependency can be supplied through a constructor, which makes
            application code easier to isolate and test.
            """;

        return new ModelResponse(
            Provider: "development",
            Model: "deterministic-stub",
            Output: output,
            EstimatedCostUsd: 0m);
    }
}
