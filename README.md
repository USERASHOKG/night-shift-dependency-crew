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

### Optional email delivery

The morning report can also be sent by Gmail SMTP. Copy `.env.example` to `.env`, enable email, and fill in `GMAIL_USER`, a Gmail **App Password**, and `REPORT_EMAIL_TO`. Keep `.env` private and never commit it. Then run:

```bash
set -a; . ./.env; set +a
node src/night-shift.mjs report
```

Email is opt-in and disabled by default. The report is always written to `runs/morning-report.md` even when email is disabled.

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

## Submission checklist

- [x] Public GitHub repository with README and `.env.example`.
- [x] Omega agent team with clear roles and handoff.
- [x] Durable checkpoint and readable timestamped run log.
- [x] Automated tests and GitHub Actions quality workflow.
- [x] Import the repo into SonarQube Cloud and confirm the main-branch quality gate passes. https://sonarcloud.io/project/overview?id=USERASHOKG_night-shift-dependency-crew
- [x] Run the crew unattended for at least six hours and preserve the resulting `runs/` evidence outside `.gitignore` for the submission artifact. (Completed 2026-12-23: 06:28:54Z–12:28:56Z UTC, 12 cycles, 60 steps in `runs/latest.jsonl`; see `runs/morning-report.md`.)
- [ ] Record a demo video of Tirion building the project, the agents working, and the pull-the-plug test.
- [ ] Submit the Tirion/Omega feedback form.
- [ ] Add X and LinkedIn links if entering the social bonus.

## Three-minute demo script

**0:00–0:25 — Problem.** “Dependency drift and recurring SonarQube findings are boring, repeatable, and risky to leave unattended.” Show the fixture and morning-report goal.

**0:25–0:55 — Tirion.** Open the empty folder in Tirion, show the build prompt, then briefly show the generated `src/night-shift.mjs`, tests, and quality workflow.

**0:55–1:35 — Omega crew.** Show the Scout and Fixer definitions, their tools, the handoff, and the approval-first rule. Run `npm test` and `npm run demo`.

**1:35–2:15 — Pull the plug.** Show the first run pause after the handoff and `runs/checkpoint.json`. Stop the process. Start it again. Point out that Scout and handoff are not repeated.

**2:15–2:45 — Morning report.** Open `runs/latest.jsonl` and show the candidate updates, passing checks, and “needs approval” result.

**2:45–3:00 — Trust.** Show the GitHub Actions workflow and SonarQube quality-gate screen. Close with: “Omega keeps the work moving; SonarQube keeps the result honest.”

## Social post drafts

### X

Built **Night Shift Dependency Crew** for the @WeMakeDevs hackathon with @SonarSource and @FutureAGI_. Two Omega agents triage dependency/SonarQube drift overnight, checkpoint every step, survive a pull-the-plug restart, and leave a human-approval morning report. #NightShift #AI #DevTools

### LinkedIn

I built Night Shift Dependency Crew for the WeMakeDevs Night Shift hackathon. The project pairs a Dependency Scout with a Safe Fixer on Omega: they inspect dependency and SonarQube evidence, prepare bounded candidate updates, run checks, and persist progress after every step. The key demo is intentionally unglamorous: stop the process halfway through, restart it, and watch it continue without repeating finished work. SonarQube remains the quality gate and a human remains the merge approver.

## License

MIT
