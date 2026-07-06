namespace AgentForge.Api.Evaluation;

public sealed class KeywordEvaluator
{
    public double Evaluate(
        string output,
        IEnumerable<string> expectedTerms)
    {
        ArgumentNullException.ThrowIfNull(output);
        ArgumentNullException.ThrowIfNull(expectedTerms);

        var normalizedTerms = expectedTerms
            .Where(term => !string.IsNullOrWhiteSpace(term))
            .Select(term => term.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray();

        if (normalizedTerms.Length == 0)
        {
            throw new ArgumentException(
                "At least one expected term is required.",
                nameof(expectedTerms));
        }

        var matchedTerms = normalizedTerms.Count(
            term => output.Contains(
                term,
                StringComparison.OrdinalIgnoreCase));

        return (double)matchedTerms / normalizedTerms.Length;
    }
}
