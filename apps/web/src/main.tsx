import React from "react";
import { createRoot } from "react-dom/client";
import {
  seedEvalCases,
  seedEvalRun,
  seedPromptVersions,
  seedTasks
} from "@agentforge/domain";
import "./styles.css";

function App() {
  const task = seedTasks[0];
  const prompt = seedPromptVersions[0];
  const score = seedEvalRun.score;

  return (
    <main className="app-shell">
      <section className="hero">
        <div>
          <p className="eyebrow">AgentForge</p>
          <h1>Evaluate AI agents before they reach production.</h1>
          <p className="lede">
            A practical workspace for prompt versions, evaluation cases, run scorecards,
            latency, cost, and failure analysis.
          </p>
        </div>
        <div className="score-panel" aria-label="Latest evaluation score">
          <span className="score-label">Latest accuracy</span>
          <strong>{Math.round(score.accuracy * 100)}%</strong>
          <span>{score.passedCases} of {score.totalCases} cases passed</span>
        </div>
      </section>

      <section className="dashboard">
        <article className="summary">
          <span>Task</span>
          <h2>{task.name}</h2>
          <p>{task.description}</p>
          <dl>
            <div>
              <dt>Owner</dt>
              <dd>{task.owner}</dd>
            </div>
            <div>
              <dt>Risk</dt>
              <dd>{task.productionRisk}</dd>
            </div>
          </dl>
        </article>

        <article className="summary">
          <span>Prompt version</span>
          <h2>v{prompt.version}: {prompt.label}</h2>
          <p>{prompt.instructions}</p>
        </article>

        <article className="metric">
          <span>Avg latency</span>
          <strong>{score.averageLatencyMs}ms</strong>
        </article>

        <article className="metric">
          <span>Estimated cost</span>
          <strong>${score.estimatedCostUsd.toFixed(3)}</strong>
        </article>
      </section>

      <section className="cases">
        <div className="section-heading">
          <span>Evaluation cases</span>
          <h2>Realistic inputs with expected behavior</h2>
        </div>
        <div className="case-list">
          {seedEvalCases.map((evalCase) => {
            const failed = score.failedCases.includes(evalCase.id);

            return (
              <article className="case-card" key={evalCase.id}>
                <div className="case-status" data-failed={failed}>
                  {failed ? "Needs review" : "Passed"}
                </div>
                <p>{evalCase.input}</p>
                <code>
                  {evalCase.expected.category} / {evalCase.expected.priority}
                </code>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
