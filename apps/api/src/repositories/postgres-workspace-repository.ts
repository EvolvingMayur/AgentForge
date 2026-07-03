import { Pool } from "pg";
import {
  scoreEvalRun,
  seedEvalCases,
  seedEvalRun,
  seedPromptVersions,
  seedTasks,
  type AgentTask,
  type CaseResult,
  type EvalCase,
  type EvalRun,
  type PromptVersion
} from "@agentforge/domain";
import type { TaskSummary, WorkspaceRepository, WorkspaceSnapshot } from "./workspace-repository.js";

type TaskRow = {
  id: string;
  name: string;
  description: string;
  owner: string;
  production_risk: AgentTask["productionRisk"];
};

type PromptRow = {
  id: string;
  task_id: string;
  version: number;
  label: string;
  instructions: string;
  created_at: Date;
};

type CaseRow = {
  id: string;
  task_id: string;
  input: string;
  expected: Record<string, string>;
};

type RunRow = {
  id: string;
  task_id: string;
  prompt_version_id: string;
  started_at: Date;
};

type ResultRow = {
  run_id: string;
  case_id: string;
  actual: Record<string, string>;
  latency_ms: number;
  estimated_cost_usd: string;
};

export class PostgresWorkspaceRepository implements WorkspaceRepository {
  private readonly pool: Pool;

  constructor(connectionString: string) {
    this.pool = new Pool({ connectionString });
  }

  async initialize(): Promise<void> {
    await this.createSchema();
    await this.seedIfEmpty();
  }

  async getWorkspace(): Promise<WorkspaceSnapshot> {
    const [tasks, promptVersions, evalCases, evalRuns] = await Promise.all([
      this.getTasks(),
      this.getPromptVersions(),
      this.getEvalCases(),
      this.getEvalRuns()
    ]);

    return {
      tasks,
      promptVersions,
      evalCases,
      evalRuns
    };
  }

  async getTaskSummary(taskId: string): Promise<TaskSummary | null> {
    const workspace = await this.getWorkspace();
    const task = workspace.tasks.find((candidate) => candidate.id === taskId);

    if (!task) {
      return null;
    }

    const runs = workspace.evalRuns
      .filter((run) => run.taskId === taskId)
      .sort((left, right) => right.startedAt.localeCompare(left.startedAt));

    return {
      task,
      promptVersions: workspace.promptVersions.filter((prompt) => prompt.taskId === taskId),
      evalCases: workspace.evalCases.filter((evalCase) => evalCase.taskId === taskId),
      latestRun: runs[0] ?? null
    };
  }

  private async createSchema(): Promise<void> {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS agent_tasks (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        owner TEXT NOT NULL,
        production_risk TEXT NOT NULL CHECK (production_risk IN ('low', 'medium', 'high'))
      );

      CREATE TABLE IF NOT EXISTS prompt_versions (
        id TEXT PRIMARY KEY,
        task_id TEXT NOT NULL REFERENCES agent_tasks(id) ON DELETE CASCADE,
        version INTEGER NOT NULL,
        label TEXT NOT NULL,
        instructions TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL,
        UNIQUE (task_id, version)
      );

      CREATE TABLE IF NOT EXISTS eval_cases (
        id TEXT PRIMARY KEY,
        task_id TEXT NOT NULL REFERENCES agent_tasks(id) ON DELETE CASCADE,
        input TEXT NOT NULL,
        expected JSONB NOT NULL
      );

      CREATE TABLE IF NOT EXISTS eval_runs (
        id TEXT PRIMARY KEY,
        task_id TEXT NOT NULL REFERENCES agent_tasks(id) ON DELETE CASCADE,
        prompt_version_id TEXT NOT NULL REFERENCES prompt_versions(id) ON DELETE CASCADE,
        started_at TIMESTAMPTZ NOT NULL
      );

      CREATE TABLE IF NOT EXISTS case_results (
        run_id TEXT NOT NULL REFERENCES eval_runs(id) ON DELETE CASCADE,
        case_id TEXT NOT NULL REFERENCES eval_cases(id) ON DELETE CASCADE,
        actual JSONB NOT NULL,
        latency_ms INTEGER NOT NULL CHECK (latency_ms >= 0),
        estimated_cost_usd NUMERIC(12, 6) NOT NULL CHECK (estimated_cost_usd >= 0),
        PRIMARY KEY (run_id, case_id)
      );
    `);
  }

  private async seedIfEmpty(): Promise<void> {
    const result = await this.pool.query<{ count: string }>("SELECT COUNT(*) FROM agent_tasks");

    if (Number(result.rows[0]?.count ?? 0) > 0) {
      return;
    }

    const client = await this.pool.connect();

    try {
      await client.query("BEGIN");

      for (const task of seedTasks) {
        await client.query(
          `
            INSERT INTO agent_tasks (id, name, description, owner, production_risk)
            VALUES ($1, $2, $3, $4, $5)
          `,
          [task.id, task.name, task.description, task.owner, task.productionRisk]
        );
      }

      for (const prompt of seedPromptVersions) {
        await client.query(
          `
            INSERT INTO prompt_versions (id, task_id, version, label, instructions, created_at)
            VALUES ($1, $2, $3, $4, $5, $6)
          `,
          [prompt.id, prompt.taskId, prompt.version, prompt.label, prompt.instructions, prompt.createdAt]
        );
      }

      for (const evalCase of seedEvalCases) {
        await client.query(
          `
            INSERT INTO eval_cases (id, task_id, input, expected)
            VALUES ($1, $2, $3, $4)
          `,
          [evalCase.id, evalCase.taskId, evalCase.input, evalCase.expected]
        );
      }

      await client.query(
        `
          INSERT INTO eval_runs (id, task_id, prompt_version_id, started_at)
          VALUES ($1, $2, $3, $4)
        `,
        [seedEvalRun.id, seedEvalRun.taskId, seedEvalRun.promptVersionId, seedEvalRun.startedAt]
      );

      for (const result of seedEvalRun.results) {
        await client.query(
          `
            INSERT INTO case_results (run_id, case_id, actual, latency_ms, estimated_cost_usd)
            VALUES ($1, $2, $3, $4, $5)
          `,
          [
            seedEvalRun.id,
            result.caseId,
            result.actual,
            result.latencyMs,
            result.estimatedCostUsd
          ]
        );
      }

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  private async getTasks(): Promise<AgentTask[]> {
    const result = await this.pool.query<TaskRow>(`
      SELECT id, name, description, owner, production_risk
      FROM agent_tasks
      ORDER BY name
    `);

    return result.rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      owner: row.owner,
      productionRisk: row.production_risk
    }));
  }

  private async getPromptVersions(): Promise<PromptVersion[]> {
    const result = await this.pool.query<PromptRow>(`
      SELECT id, task_id, version, label, instructions, created_at
      FROM prompt_versions
      ORDER BY task_id, version
    `);

    return result.rows.map((row) => ({
      id: row.id,
      taskId: row.task_id,
      version: row.version,
      label: row.label,
      instructions: row.instructions,
      createdAt: row.created_at.toISOString()
    }));
  }

  private async getEvalCases(): Promise<EvalCase[]> {
    const result = await this.pool.query<CaseRow>(`
      SELECT id, task_id, input, expected
      FROM eval_cases
      ORDER BY id
    `);

    return result.rows.map((row) => ({
      id: row.id,
      taskId: row.task_id,
      input: row.input,
      expected: row.expected
    }));
  }

  private async getEvalRuns(): Promise<EvalRun[]> {
    const [caseResult, runResult] = await Promise.all([
      this.pool.query<CaseRow>("SELECT id, task_id, input, expected FROM eval_cases"),
      this.pool.query<RunRow>(`
        SELECT id, task_id, prompt_version_id, started_at
        FROM eval_runs
        ORDER BY started_at DESC
      `)
    ]);

    const resultRows = await this.pool.query<ResultRow>(`
      SELECT run_id, case_id, actual, latency_ms, estimated_cost_usd
      FROM case_results
      ORDER BY case_id
    `);

    const allCases = caseResult.rows.map((row) => ({
      id: row.id,
      taskId: row.task_id,
      input: row.input,
      expected: row.expected
    }));

    return runResult.rows.map((run) => {
      const results: CaseResult[] = resultRows.rows
        .filter((result) => result.run_id === run.id)
        .map((result) => ({
          caseId: result.case_id,
          actual: result.actual,
          latencyMs: result.latency_ms,
          estimatedCostUsd: Number(result.estimated_cost_usd)
        }));

      return {
        id: run.id,
        taskId: run.task_id,
        promptVersionId: run.prompt_version_id,
        startedAt: run.started_at.toISOString(),
        results,
        score: scoreEvalRun(
          allCases.filter((evalCase) => evalCase.taskId === run.task_id),
          results
        )
      };
    });
  }
}
