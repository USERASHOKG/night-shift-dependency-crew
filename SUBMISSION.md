# Night Shift submission notes

**Project:** Night Shift Dependency Crew  
**Repository:** https://github.com/USERASHOKG/night-shift-dependency-crew  
**SonarQube Cloud:** https://sonarcloud.io/project/overview?id=USERASHOKG_night-shift-dependency-crew (org `userashokg`, public project, Quality Gate **Passed** on `main` via Automatic Analysis; verified 2026-12-23)  
**6-hour run:** Completed 2026-12-23 06:28:54Z–12:28:56Z UTC (6.0 hours, 12 cycles, 60 steps) via `npm run overnight`; evidence in `runs/latest.jsonl`, `runs/checkpoint.json`, `runs/morning-report.md`  
**Demo video:** TODO (≤3 min: Tirion build → Omega crew → pull-the-plug resume → morning report)  
**Feedback form:** TODO (Tirion/Omega feedback form from WeMakeDevs page)  
**X post:** TODO  
**LinkedIn post:** TODO

## One-line pitch

Two crash-safe Omega agents turn overnight dependency and SonarQube drift into verified, human-approval candidate updates.

## Judging alignment

- Tirion/SonarQube: Tirion is the intended build agent; the repo includes SonarQube configuration, an Actions workflow, and a quality-gate checkpoint.
- Omega: two roles, explicit handoff, atomic checkpoints, restart-safe step cursor, and timestamped JSONL evidence.
- Together: the Fixer only proposes changes after the Scout produces evidence, and the report blocks merge until checks pass and a human approves.
- Real-team value: dependency drift and recurring quality issues are common maintenance work.
- Demo: the included script is designed to fit in three minutes and shows the pull-the-plug proof.

## Morning report

`node src/night-shift.mjs report` writes `runs/morning-report.md`: candidate updates, checks run, Sonar findings triaged, and a clear “Needs you: approve” handover. Nothing is merged automatically.
