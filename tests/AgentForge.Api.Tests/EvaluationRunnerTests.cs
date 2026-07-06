using AgentForge.Api.Evaluation;
using AgentForge.Api.Models;
using AgentForge.Api.Providers;

namespace AgentForge.Api.Tests;

public sealed class EvaluationRunnerTests
{
    [Fact]
    public async Task RecordsLatencyAndProviderMetadata()
    {
        var modelClient = new FakeModelClient();

        var runner = new EvaluationRunner(
            modelClient,
            new KeywordEvaluator());

        var request = new EvaluationRequest(
            Prompt: "Explain dependency injection.",
            Input: "Audience is a junior developer.",
            ExpectedTerms:
            [
                "dependency",
                "constructor",
                "test"
            ]);

        var result = await runner.RunAsync(
            request,
            CancellationToken.None);

        Assert.Equal("fake-provider", result.Provider);
        Assert.Equal("fake-model", result.Model);
        Assert.Equal(1.0, result.Score);
        Assert.True(result.Passed);
        Assert.True(result.LatencyMs >= 10);
        Assert.Equal(0m, result.EstimatedCostUsd);
    }

    private sealed class FakeModelClient : IModelClient
    {
        public async Task<ModelResponse> GenerateAsync(
            string prompt,
            string input,
            CancellationToken cancellationToken)
        {
            await Task.Delay(15, cancellationToken);

            return new ModelResponse(
                Provider: "fake-provider",
                Model: "fake-model",
                Output:
                    "A dependency is passed through a constructor and is easier to test.",
                EstimatedCostUsd: 0m);
        }
    }
}
