using AgentForge.Api.Evaluation;

namespace AgentForge.Api.Tests;

public sealed class KeywordEvaluatorTests
{
    private readonly KeywordEvaluator _evaluator = new();

    [Fact]
    public void ReturnsFullScore_WhenAllTermsExist()
    {
        var output =
            "Dependency injection commonly uses constructor injection for testable code.";

        var expectedTerms = new[]
        {
            "dependency",
            "constructor",
            "test"
        };

        var score = _evaluator.Evaluate(
            output,
            expectedTerms);

        Assert.Equal(1.0, score);
    }

    [Fact]
    public void IsCaseInsensitive()
    {
        var output =
            "DEPENDENCY injection uses a CONSTRUCTOR.";

        var expectedTerms = new[]
        {
            "dependency",
            "constructor"
        };

        var score = _evaluator.Evaluate(
            output,
            expectedTerms);

        Assert.Equal(1.0, score);
    }

    [Fact]
    public void IgnoresDuplicateExpectedTerms()
    {
        var output = "Dependency injection is useful.";

        var expectedTerms = new[]
        {
            "dependency",
            "DEPENDENCY",
            "missing"
        };

        var score = _evaluator.Evaluate(
            output,
            expectedTerms);

        Assert.Equal(0.5, score);
    }
}
