import {
  seedEvalCases,
  seedEvalRun,
  seedPromptVersions,
  seedTasks
} from "@agentforge/domain";
import type { TaskSummary, WorkspaceRepository, WorkspaceSnapshot } from "./workspace-repository.js";

export class InMemoryWorkspaceRepository implements WorkspaceRepository {
  async initialize(): Promise<void> {
    return;
  }

  async getWorkspace(): Promise<WorkspaceSnapshot> {
    return {
      tasks: seedTasks,
      promptVersions: seedPromptVersions,
      evalCases: seedEvalCases,
      evalRuns: [seedEvalRun]
    };
  }

  async getTaskSummary(taskId: string): Promise<TaskSummary | null> {
    const task = seedTasks.find((candidate) => candidate.id === taskId);

    if (!task) {
      return null;
    }

    return {
      task,
      promptVersions: seedPromptVersions.filter((prompt) => prompt.taskId === taskId),
      evalCases: seedEvalCases.filter((evalCase) => evalCase.taskId === taskId),
      latestRun: seedEvalRun.taskId === taskId ? seedEvalRun : null
    };
  }
}
