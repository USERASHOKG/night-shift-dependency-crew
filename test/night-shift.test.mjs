import test from "node:test";
import assert from "node:assert/strict";
import { readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { run } from "../src/night-shift.mjs";

const runs = join(process.cwd(), "runs");
test("pull-the-plug resume skips completed work and produces a report", async () => {
  const paused = await run({ reset: true, stopAfter: 1 });
  assert.equal(paused.status, "paused");
  assert.deepEqual(paused.completed.map((s) => s.name), ["scout", "handoff"]);
  const resumed = await run();
  assert.equal(resumed.status, "succeeded");
  assert.deepEqual(resumed.completed.map((s) => s.name), ["scout", "handoff", "fixer", "checks", "report"]);
  assert.equal(resumed.changes.length, 2);
  const lines = (await readFile(join(runs, "latest.jsonl"), "utf8")).trim().split("\n");
  assert.equal(lines.filter((line) => JSON.parse(line).event === "step.started").length, 5);
});

test.after(async () => { await rm(runs, { recursive: true, force: true }); });
