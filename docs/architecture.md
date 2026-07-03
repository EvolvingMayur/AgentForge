# Architecture

AgentForge is designed around a small set of stable concepts:

- `AgentTask`: the business workflow the agent is expected to perform.
- `PromptVersion`: a versioned instruction set used to run the agent.
- `EvalCase`: a realistic input with expected outputs.
- `EvalRun`: the result of testing one prompt version against many cases.
- `EvalScore`: the measurable output of a run, including accuracy, latency, cost, and failed cases.

## First Slice

The first slice avoids external model calls. It uses deterministic seeded outputs so the evaluation logic can be tested without API keys or network dependencies.

This matters because the core engineering signal is not "calling an LLM API." The signal is designing the system that measures whether AI behavior is good enough to ship.

## Next Persistence Boundary

The API currently imports seeded data from `@agentforge/domain`. The next step is to introduce a repository interface:

```text
TaskRepository
PromptVersionRepository
EvalCaseRepository
EvalRunRepository
```

That gives the project a clean path to PostgreSQL while keeping the domain package reusable in tests, API handlers, and background workers.
