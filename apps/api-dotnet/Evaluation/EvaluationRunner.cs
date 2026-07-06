using System.Diagnostics;
using AgentForge.Api.Models;
using AgentForge.Api.Providers;

namespace AgentForge.Api.Evaluation;

public sealed class EvaluationRunner
{
    private const double PassingScore = 0.60;

    private readonly IModelClient _modelClient;
    private readonly KeywordEvaluator _keywordEvaluator;

    public EvaluationRunner(
        IModelClient modelClient,
        KeywordEvaluator keywordEvaluator)
    {
        _modelClient = modelClient;
        _keywordEvaluator = keywordEvaluator;
    }

    public async Task<EvaluationResult> RunAsync(
        EvaluationRequest request,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        var stopwatch = Stopwatch.StartNew();

        var modelResponse = await _modelClient.GenerateAsync(
            request.Prompt,
            request.Input,
            cancellationToken);

        stopwatch.Stop();

        var score = _keywordEvaluator.Evaluate(
            modelResponse.Output,
            request.ExpectedTerms);

        return new EvaluationResult(
            Provider: modelResponse.Provider,
            Model: modelResponse.Model,
            Output: modelResponse.Output,
            Score: score,
            Passed: score >= PassingScore,
            LatencyMs: stopwatch.ElapsedMilliseconds,
            EstimatedCostUsd: modelResponse.EstimatedCostUsd);
    }
}
