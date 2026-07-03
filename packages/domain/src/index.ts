export type AgentTask = {
  id: string;
  name: string;
  description: string;
  owner: string;
  productionRisk: "low" | "medium" | "high";
};

export type PromptVersion = {
  id: string;
  taskId: string;
  version: number;
  label: string;
  instructions: string;
  createdAt: string;
};

export type EvalCase = {
  id: string;
  taskId: string;
  input: string;
  expected: Record<string, string>;
};

export type CaseResult = {
  caseId: string;
  actual: Record<string, string>;
  latencyMs: number;
  estimatedCostUsd: number;
};

export type EvalScore = {
  totalCases: number;
  passedCases: number;
  failedCases: string[];
  accuracy: number;
  averageLatencyMs: number;
  estimatedCostUsd: number;
};

export type EvalRun = {
  id: string;
  taskId: string;
  promptVersionId: string;
  startedAt: string;
  score: EvalScore;
  results: CaseResult[];
};

export function scoreEvalRun(cases: EvalCase[], results: CaseResult[]): EvalScore {
  const casesById = new Map(cases.map((evalCase) => [evalCase.id, evalCase]));
  const failedCases: string[] = [];
  let passedCases = 0;
  let latencyTotal = 0;
  let costTotal = 0;

  for (const result of results) {
    const evalCase = casesById.get(result.caseId);

    if (!evalCase) {
      failedCases.push(result.caseId);
      continue;
    }

    const passed = Object.entries(evalCase.expected).every(
      ([key, expectedValue]) => normalize(result.actual[key]) === normalize(expectedValue)
    );

    if (passed) {
      passedCases += 1;
    } else {
      failedCases.push(result.caseId);
    }

    latencyTotal += result.latencyMs;
    costTotal += result.estimatedCostUsd;
  }

  const totalCases = cases.length;

  return {
    totalCases,
    passedCases,
    failedCases,
    accuracy: totalCases === 0 ? 0 : round(passedCases / totalCases),
    averageLatencyMs: results.length === 0 ? 0 : Math.round(latencyTotal / results.length),
    estimatedCostUsd: round(costTotal)
  };
}

export const seedTasks: AgentTask[] = [
  {
    id: "task-support-triage",
    name: "Support Ticket Triage",
    description: "Classify customer support tickets by category and urgency before routing.",
    owner: "Customer Operations",
    productionRisk: "medium"
  }
];

export const seedPromptVersions: PromptVersion[] = [
  {
    id: "prompt-support-v1",
    taskId: "task-support-triage",
    version: 1,
    label: "Baseline classifier",
    instructions:
      "Classify the ticket into Billing, Technical, Account, or Other. Assign Low, Medium, or High priority.",
    createdAt: "2026-07-04T00:00:00.000Z"
  }
];

export const seedEvalCases: EvalCase[] = [
  {
    id: "case-double-charge",
    taskId: "task-support-triage",
    input: "My payment was deducted twice and I need this fixed today.",
    expected: {
      category: "Billing",
      priority: "High"
    }
  },
  {
    id: "case-password-reset",
    taskId: "task-support-triage",
    input: "I cannot sign in because the password reset link expired.",
    expected: {
      category: "Account",
      priority: "Medium"
    }
  },
  {
    id: "case-api-timeout",
    taskId: "task-support-triage",
    input: "Our integration API has been timing out for the last hour.",
    expected: {
      category: "Technical",
      priority: "High"
    }
  }
];

export const seedEvalRun: EvalRun = {
  id: "run-support-v1-001",
  taskId: "task-support-triage",
  promptVersionId: "prompt-support-v1",
  startedAt: "2026-07-04T00:10:00.000Z",
  results: [
    {
      caseId: "case-double-charge",
      actual: {
        category: "Billing",
        priority: "High"
      },
      latencyMs: 1180,
      estimatedCostUsd: 0.006
    },
    {
      caseId: "case-password-reset",
      actual: {
        category: "Account",
        priority: "Low"
      },
      latencyMs: 940,
      estimatedCostUsd: 0.004
    },
    {
      caseId: "case-api-timeout",
      actual: {
        category: "Technical",
        priority: "High"
      },
      latencyMs: 1320,
      estimatedCostUsd: 0.007
    }
  ],
  score: scoreEvalRun(seedEvalCases, [
    {
      caseId: "case-double-charge",
      actual: {
        category: "Billing",
        priority: "High"
      },
      latencyMs: 1180,
      estimatedCostUsd: 0.006
    },
    {
      caseId: "case-password-reset",
      actual: {
        category: "Account",
        priority: "Low"
      },
      latencyMs: 940,
      estimatedCostUsd: 0.004
    },
    {
      caseId: "case-api-timeout",
      actual: {
        category: "Technical",
        priority: "High"
      },
      latencyMs: 1320,
      estimatedCostUsd: 0.007
    }
  ])
};

function normalize(value: string | undefined): string {
  return value?.trim().toLowerCase() ?? "";
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}
