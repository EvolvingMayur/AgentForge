namespace AgentForge.Api.Models;

public sealed record ModelResponse(
    string Provider,
    string Model,
    string Output,
    decimal EstimatedCostUsd);
