# Night Shift submission notes

**Project:** Night Shift Dependency Crew  
**Repository:** https://github.com/USERASHOKG/night-shift-dependency-crew  
**SonarQube Cloud:** TODO after import  
**Demo video:** TODO  
**Feedback form:** TODO  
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
