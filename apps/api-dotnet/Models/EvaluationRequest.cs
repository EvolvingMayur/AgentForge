namespace AgentForge.Api.Models;

public sealed record EvaluationRequest(
    string Prompt,
    string Input,
    IReadOnlyCollection<string> ExpectedTerms);
