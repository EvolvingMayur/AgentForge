using AgentForge.Api.Models;

namespace AgentForge.Api.Providers;

public interface IModelClient
{
    Task<ModelResponse> GenerateAsync(
        string prompt,
        string input,
        CancellationToken cancellationToken);
}
