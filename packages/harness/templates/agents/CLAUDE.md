@AGENTS.md

## Claude Code specifics (ds-harness)
- Skills: `ds-design-screen` (build a screen/flow), `ds-quality-gate` (review it), `ds-grow` (add a
  component, pattern, recipe or rule), `ds-feedback` (capture a lesson), `ds-learn` (promote
  lessons into rules — human-in-the-loop).
- Reviewer subagents live in `.claude/agents/`. Launch them in parallel from the gate.
- The PostToolUse hook runs `{{hookCommand}}` on every Write/Edit. If it exits 2, the findings on
  stderr are blocking: fix them before moving on.
