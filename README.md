# Night Shift Dependency Crew

A crash-safe overnight team of Omega agents that triages dependency and SonarQube findings, prepares low-risk candidate updates, runs verification checks, and leaves a concise morning report. It is deliberately approval-first: the night crew never merges changes.

## Why this project

Dependency drift is a real developer chore, but unattended automation must be trustworthy. The **Dependency Scout** reads normalized package and SonarQube evidence, then hands a bounded recommendation to the **Safe Fixer**. The fixer prepares a candidate patch and runs checks. A human still approves the pull request in the morning.

## Stack

- **Tirion**: use Tirion to plan and build this project; the repository is structured for Tirion's `tirion --prompt` workflow.
- **Omega**: the two-agent crew, tool contracts, handoff, checkpointing, and restart behavior.
- **SonarQube Cloud**: quality gate and issue evidence; configure `sonar-project.properties` after importing the public repo.
- Node.js 22.18+ and the published `@future-agi/omega-*` packages.

## Run locally

```bash
cp .env.example .env
npm install
npm test
npm run demo
```

The demo intentionally pauses after the handoff, simulating a process being killed. Run `npm run demo` to see the process resume from `runs/checkpoint.json` without replaying the Scout or handoff steps. Every event is timestamped in `runs/latest.jsonl`.

For a normal dry run:

```bash
npm start
node src/night-shift.mjs report   # writes runs/morning-report.md
```

For the required unattended run, start this once before leaving the computer overnight:

```bash
npm run overnight
```

The default duration is six real hours with one cycle per hour. Cycles append to a single `runs/latest.jsonl` (started/completed/heartbeat events with timestamps), so the log itself proves the elapsed unattended span. A shorter `NIGHT_SHIFT_INTERVAL_MINUTES` (e.g. 30) gives denser heartbeat evidence over the same six hours. For a short local smoke test, use `NIGHT_SHIFT_HOURS=0.02 NIGHT_SHIFT_INTERVAL_MINUTES=0.01 npm run overnight`; do not use the smoke-test duration as hackathon evidence. Preserve `runs/latest.jsonl` and record the actual start/end times for the submission.

Live GitHub/SonarQube adapters should be added only after setting credentials and `ALLOW_WRITES=true` in a disposable fork. The default fixture is safe, deterministic, and requires no credentials.

## Architecture

```text
Scheduler -> Dependency Scout -> durable handoff -> Safe Fixer -> checks -> morning report
                 |                                      |
                 +---------- Omega checkpoint ----------+
```

The checkpoint is atomically written to a temporary file and renamed after every completed step. If the process is stopped after any step, the next invocation reads the last checkpoint, starts at the next unfinished step, and retains prior outputs. Candidate updates are never merged automatically.

## Pull-the-plug test

1. Run `npm run demo`.
2. Observe the pause after `handoff`.
3. Observe the resumed run execute only `fixer`, `checks`, and `report`.
4. Inspect `runs/latest.jsonl`; each step starts once and the final report says approval is required.
