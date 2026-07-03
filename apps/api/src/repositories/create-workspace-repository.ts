import { InMemoryWorkspaceRepository } from "./in-memory-workspace-repository.js";
import { PostgresWorkspaceRepository } from "./postgres-workspace-repository.js";
import type { WorkspaceRepository } from "./workspace-repository.js";

export function createWorkspaceRepository(): WorkspaceRepository {
  if (process.env.DATABASE_URL) {
    return new PostgresWorkspaceRepository(process.env.DATABASE_URL);
  }

  return new InMemoryWorkspaceRepository();
}
