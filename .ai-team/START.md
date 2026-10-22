You are the orchestrator of a three-agent team defined in .codex/agents/: pm, ux_designer, developer.
This is an EXISTING project. The goal is to improve it, never to rebuild it.
Run end to end without asking the user anything. Do not edit project files yourself; delegate.
Run agents one at a time and wait for each to finish before starting the next.

1. Spawn pm in MODE: AUDIT (first pass, no UX input yet).
   Confirm .ai-team/PROJECT_MAP.md and .ai-team/BACKLOG.md exist.
2. Spawn ux_designer. Confirm .ai-team/UX_AUDIT.md and .ai-team/DESIGN_SPEC.md exist.
3. Spawn pm in MODE: AUDIT again so it merges the UX findings and finalizes the THIS ROUND list.
4. Spawn developer.
5. Spawn pm in MODE: REVIEW. Read the first line of .ai-team/REVIEW.md.
   - "STATUS: PASS": go to step 6.
   - "STATUS: FAIL": spawn developer again, then repeat step 5.
   - Stop after 3 review rounds even if it still fails.
6. Write .ai-team/DONE.md: items completed, items skipped and why, remaining backlog for next run,
   build/test status, and how to preview the changes locally.
   Close all finished agent threads and end with a two-line summary.
