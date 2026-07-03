import cors from "@fastify/cors";
import Fastify from "fastify";
import { createWorkspaceRepository } from "./repositories/create-workspace-repository.js";

const app = Fastify({
  logger: true
});
const workspaceRepository = createWorkspaceRepository();

await workspaceRepository.initialize();

await app.register(cors, {
  origin: true
});

app.get("/health", async () => ({
  status: "ok",
  service: "agentforge-api"
}));

app.get("/api/workspace", async () => ({
  ...(await workspaceRepository.getWorkspace())
}));

app.get("/api/tasks/:taskId/summary", async (request, reply) => {
  const { taskId } = request.params as { taskId: string };
  const summary = await workspaceRepository.getTaskSummary(taskId);

  if (!summary) {
    return reply.code(404).send({
      message: "Task not found"
    });
  }

  return summary;
});

const port = Number(process.env.PORT ?? 4317);
const host = process.env.HOST ?? "0.0.0.0";

await app.listen({ port, host });
