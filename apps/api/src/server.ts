import cors from "@fastify/cors";
import Fastify from "fastify";
import {
  seedEvalCases,
  seedEvalRun,
  seedPromptVersions,
  seedTasks
} from "@agentforge/domain";

const app = Fastify({
  logger: true
});

await app.register(cors, {
  origin: true
});

app.get("/health", async () => ({
  status: "ok",
  service: "agentforge-api"
}));

app.get("/api/workspace", async () => ({
  tasks: seedTasks,
  promptVersions: seedPromptVersions,
  evalCases: seedEvalCases,
  evalRuns: [seedEvalRun]
}));

app.get("/api/tasks/:taskId/summary", async (request, reply) => {
  const { taskId } = request.params as { taskId: string };
  const task = seedTasks.find((candidate) => candidate.id === taskId);

  if (!task) {
    return reply.code(404).send({
      message: "Task not found"
    });
  }

  return {
    task,
    promptVersions: seedPromptVersions.filter((prompt) => prompt.taskId === taskId),
    evalCases: seedEvalCases.filter((evalCase) => evalCase.taskId === taskId),
    latestRun: seedEvalRun.taskId === taskId ? seedEvalRun : null
  };
});

const port = Number(process.env.PORT ?? 4317);
const host = process.env.HOST ?? "0.0.0.0";

await app.listen({ port, host });
