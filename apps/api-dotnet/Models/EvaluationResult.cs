namespace AgentForge.Api.Models;

public sealed record EvaluationResult(
    string Provider,
    string Model,
    string Output,
    double Score,
    bool Passed,
    long LatencyMs,
    decimal EstimatedCostUsd);
