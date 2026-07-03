import type { AgentTask, EvalCase, EvalRun, PromptVersion } from "@agentforge/domain";

export type WorkspaceSnapshot = {
  tasks: AgentTask[];
  promptVersions: PromptVersion[];
  evalCases: EvalCase[];
  evalRuns: EvalRun[];
};

export type TaskSummary = {
  task: AgentTask;
  promptVersions: PromptVersion[];
  evalCases: EvalCase[];
  latestRun: EvalRun | null;
};

export interface WorkspaceRepository {
  initialize(): Promise<void>;
  getWorkspace(): Promise<WorkspaceSnapshot>;
  getTaskSummary(taskId: string): Promise<TaskSummary | null>;
}
