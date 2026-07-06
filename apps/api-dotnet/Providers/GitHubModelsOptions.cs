namespace AgentForge.Api.Providers;

public sealed class GitHubModelsOptions
{
    public const string SectionName = "GitHubModels";

    public string Endpoint { get; init; } =
        "https://models.github.ai/inference/";

    public string Model { get; init; } =
        "openai/gpt-4.1";

    public string Token { get; init; } = string.Empty;

    public int TimeoutSeconds { get; init; } = 120;
}
