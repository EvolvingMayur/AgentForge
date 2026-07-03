import { describe, expect, it } from "vitest";
import { scoreEvalRun, type EvalCase } from "./index.js";

describe("scoreEvalRun", () => {
  const cases: EvalCase[] = [
    {
      id: "case-1",
      taskId: "task-1",
      input: "Charged twice",
      expected: {
        category: "Billing",
        priority: "High"
      }
    },
    {
      id: "case-2",
      taskId: "task-1",
      input: "Reset link expired",
      expected: {
        category: "Account",
        priority: "Medium"
      }
    }
  ];

  it("scores accuracy, failed cases, latency, and cost", () => {
    const score = scoreEvalRun(cases, [
      {
        caseId: "case-1",
        actual: {
          category: "billing",
          priority: "high"
        },
        latencyMs: 1000,
        estimatedCostUsd: 0.004
      },
      {
        caseId: "case-2",
        actual: {
          category: "Account",
          priority: "Low"
        },
        latencyMs: 1400,
        estimatedCostUsd: 0.006
      }
    ]);

    expect(score).toEqual({
      totalCases: 2,
      passedCases: 1,
      failedCases: ["case-2"],
      accuracy: 0.5,
      averageLatencyMs: 1200,
      estimatedCostUsd: 0.01
    });
  });
});
