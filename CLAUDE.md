@AGENTS.md

## Claude Code specifics
- Skills: `ds-design-screen` (build a screen/flow), `ds-quality-gate` (review it), `ds-feedback`
  (capture a lesson), `ds-learn` (promote lessons into rules — human-in-the-loop).
- Reviewer subagents live in `.claude/agents/`. Launch them in parallel from the gate.
- The PostToolUse hook runs `packages/quality/src/cli.ts --hook` on every Write/Edit. If it exits 2,
  the findings on stderr are blocking: fix them before moving on.
- Browser tests and `ds:measure` here need `PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium`
  when the preinstalled Chromium doesn't match the project's Playwright version.
