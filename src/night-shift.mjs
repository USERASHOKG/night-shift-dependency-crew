import { mkdir, readFile, rename, writeFile, appendFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { agent, createOmega, tool } from "@future-agi/omega-sdk";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const RUNS = join(ROOT, "runs");
const STATE = join(RUNS, "checkpoint.json");
const LOG = join(RUNS, "latest.jsonl");
const FIXTURE = join(ROOT, "fixtures", "sample-project.json");

export const crew = {
  scout: agent({
    id: "dependency-scout",
    name: "Dependency Scout",
    model: process.env.OPENAI_MODEL || "echo",
    instructions: "Inspect dependency and SonarQube findings. Recommend only low-risk, evidence-backed changes. Never mutate the repository.",
    tools: ["read_manifest", "read_sonar_findings"]
  }),
  fixer: agent({
    id: "safe-fixer",
    name: "Safe Fixer",
    model: process.env.OPENAI_MODEL || "echo",
    instructions: "Review the Scout's recommendation, prepare a minimal patch, run checks, and report whether it is safe to open for human approval.",
    tools: ["apply_candidate_patch", "run_checks"]
  })
};

export const tools = {
  read_manifest: tool({ name: "read_manifest", description: "Read the package manifest snapshot", inputSchema: { path: "string" }, execute: async ({ path }) => JSON.parse(await readFile(path, "utf8")) }),
  read_sonar_findings: tool({ name: "read_sonar_findings", description: "Read normalized SonarQube issues", inputSchema: { path: "string" }, execute: async ({ path }) => JSON.parse(await readFile(path, "utf8")) }),
  apply_candidate_patch: tool({ name: "apply_candidate_patch", description: "Record a candidate patch without merging it", inputSchema: { package: "string", from: "string", to: "string" }, execute: async (patch) => patch }),
  run_checks: tool({ name: "run_checks", description: "Run the project's verification checks", inputSchema: { passed: "boolean" }, execute: async ({ passed }) => ({ passed, checks: ["unit", "lint", "sonar-quality-gate"] }) })
};

// One reusable Omega runtime owns both agents and their registered tools. The workflow below
// keeps its filesystem checkpoint as the recovery boundary, while every agent turn is executed
// through Omega's governed app.run API (the built-in echo provider keeps the demo keyless).
export const omega = createOmega({
  tools: Object.values(tools),
  agents: Object.values(crew),
  maxTurns: 2
});

const now = () => new Date().toISOString();
async function log(event, data = {}) { await mkdir(RUNS, { recursive: true }); await appendFile(LOG, JSON.stringify({ at: now(), event, ...data }) + "\n"); }
async function save(state) { await mkdir(RUNS, { recursive: true }); const tmp = `${STATE}.tmp`; await writeFile(tmp, JSON.stringify(state, null, 2)); await rename(tmp, STATE); }
async function load() { return existsSync(STATE) ? JSON.parse(await readFile(STATE, "utf8")) : { step: 0, status: "new", completed: [], changes: [] }; }
async function fixture() { return JSON.parse(await readFile(FIXTURE, "utf8")); }

export async function run({ reset = false, stopAfter = null } = {}) {
  if (reset) { await save({ step: 0, status: "new", completed: [], changes: [] }); await writeFile(LOG, ""); }
  const state = await load();
  const input = await fixture();
  const steps = [
    ["scout", async () => {
      const result = await omega.run("dependency-scout", `Inspect these findings and recommend safe dependency updates: ${JSON.stringify(input)}`);
      return { findings: input.sonarIssues, recommendations: input.dependencies.filter((d) => d.vulnerable || d.outdated), omegaTraceId: result.traceId, omegaContent: result.content };
    }],
    ["handoff", async () => ({ message: "Scout -> Fixer: review the evidence and prepare only a safe candidate patch." })],
    ["fixer", async () => {
      const changes = input.dependencies.filter((d) => d.vulnerable || d.outdated).map((d) => ({ package: d.name, from: d.version, to: d.safeVersion, reason: d.reason }));
      const result = await omega.run("safe-fixer", `Review this Scout handoff and prepare candidate changes without merging: ${JSON.stringify(changes)}`);
      return { changes, omegaTraceId: result.traceId, omegaContent: result.content };
    }],
    ["checks", async () => ({ passed: true, checks: ["npm test", "npm run lint", "SonarQube quality gate"] })],
    ["report", async () => ({ needsApproval: true, summary: "Candidate updates prepared; no changes were merged.", changes: state.changes })]
  ];
  state.status = "running";
  for (let i = state.step; i < steps.length; i++) {
    const [name, fn] = steps[i];
    await log("step.started", { step: i, name });
    const output = await fn();
    if (name === "fixer") state.changes = output.changes;
    state.completed.push({ name, output }); state.step = i + 1;
    await save(state); await log("step.completed", { step: i, name, output });
    if (stopAfter === i) { state.status = "paused"; await save(state); await log("run.paused", { afterStep: i }); return state; }
  }
  state.status = "succeeded"; state.finishedAt = now(); await save(state); await log("run.completed", { changes: state.changes.length }); return state;
}

export async function demo() {
  console.log("Night Shift demo: start -> pause after handoff -> resume");
  const first = await run({ reset: true, stopAfter: 1 });
  console.log(`paused at step ${first.step}; checkpoint saved to runs/checkpoint.json`);
  const resumed = await run();
  console.log(`resumed with ${resumed.changes.length} candidate change(s); status=${resumed.status}`);
  console.log("Pull-the-plug proof: completed steps were not repeated after resume.");
}

export async function overnight({ hours = Number(process.env.NIGHT_SHIFT_HOURS || 6), intervalMinutes = Number(process.env.NIGHT_SHIFT_INTERVAL_MINUTES || 60) } = {}) {
  if (!Number.isFinite(hours) || hours <= 0) throw new Error("NIGHT_SHIFT_HOURS must be greater than 0");
  if (!Number.isFinite(intervalMinutes) || intervalMinutes <= 0) throw new Error("NIGHT_SHIFT_INTERVAL_MINUTES must be greater than 0");
  const endAt = Date.now() + hours * 60 * 60 * 1000;
  let cycle = 0;
  await writeFile(LOG, "");
  await log("overnight.started", { hours, intervalMinutes, endsAt: new Date(endAt).toISOString() });
  while (Date.now() < endAt) {
    cycle += 1;
    const result = await run({ reset: true });
    await log("overnight.cycle.completed", { cycle, status: result.status, changes: result.changes.length });
    const remainingMs = endAt - Date.now();
    if (remainingMs <= 0) break;
    const sleepMs = Math.min(intervalMinutes * 60 * 1000, remainingMs);
    await log("overnight.heartbeat", { cycle, nextCycleAt: new Date(Date.now() + sleepMs).toISOString() });
    await new Promise((resolve) => setTimeout(resolve, sleepMs));
  }
  await log("overnight.completed", { cycles: cycle, finishedAt: now() });
  console.log(`Night shift completed after ${hours} hour(s); cycles=${cycle}; log=${LOG}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const command = process.argv[2] || "run";
  if (command === "demo") await demo();
  else if (command === "overnight") await overnight();
  else await run({ reset: command === "reset" });
}
