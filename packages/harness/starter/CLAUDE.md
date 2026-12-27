# Claude Code

<!-- ds-harness:start — generated; edit harness.config.mjs or the design content, then run sync -->
@AGENTS.md

## Claude Code specifics (ds-harness)
- Skills: `ds-design-screen` (build a screen/flow), `ds-quality-gate` (review it), `ds-grow` (add a
  component, pattern, recipe or rule), `ds-feedback` (capture a lesson), `ds-learn` (promote
  lessons into rules — human-in-the-loop).
- Reviewer subagents live in `.claude/agents/`. Launch them in parallel from the gate.
- The PostToolUse hook runs `npx --no-install ds-harness check --hook; s=$?; if [ $s -ne 0 ] && [ $s -ne 2 ]; then echo "ds-harness: the design-quality hook could not run (is ds-harness installed?); this edit was not checked" >&2; exit 2; fi; exit $s` on every Write/Edit. If it exits 2, the findings on
  stderr are blocking: fix them before moving on.
<!-- ds-harness:end -->
