---
name: ds-learn
description: Run the this design system learning loop — triage the feedback inbox, suppressions and checker history, then promote accepted items into decision rules, eval fixtures, checker rules, reviewer prompts, recipes and AGENTS.md, recording each in the ledger. Use when the user asks to update the design rules, process design feedback or the decisions file, "teach" the agents, or periodically (e.g. weekly).
---

> **First:** run `npx ds-harness context`. It prints this project's design system: package, component roles, content paths (`<content>`, `<components>`, …), house knowledge and the exact commands. Every `<placeholder>` below refers to it.

# Promote feedback into the harness

Human-in-the-loop by design: you prepare and propose; the user approves each promotion.

## 1. Gather evidence
```
npx ds-harness check            # refresh history with the current state of the repo
npx ds-harness learn            # triage report → <out>/learn-report.md
```
Read the report, `<content>/feedback/INBOX.md`, and `<content>/feedback/LEDGER.md` (so you don't
re-propose something already promoted or rejected).

## 2. Structure raw notes
Turn each bullet under **Raw notes** into a structured entry (kind, evidence, proposal). Ask the
user only when a note is genuinely ambiguous. Remove the bullet once it has an entry.

## 3. Propose a batch
Group open items into a short table for the user — at most ~10 per session, highest leverage first
(recurring checker rules, GAPs worked around in ≥2 places, error-severity decisions with no check):

| # | Item | Proposal | Artifacts it will touch |
|---|---|---|---|

Ask the user to accept, edit or reject each. Rejected → `status: wontfix` with their reason.

## 4. Promote each accepted item — all artifacts, not just the prose
1. **Decision**: edit or add in `<content>/decisions/<area>.md` in the exact machine format
   (`## ID · Title`, meta line with severity/check/reviewer, Rule / Use when / Fails when / ✅ / ❌ / Why).
   Next free ID in the area; never renumber; retire with `severity: retired`.
2. **Fixture**: `evals/fixtures/bad/<case>.tsx` starting with `// expect: <rule>` — the smallest
   realistic screen that makes the mistake. Add a `good/` twin if a false positive is likely.
3. **Check**: if it's mechanically decidable, add the rule to `RULES` and the visitor in
   the framework checker (static) or `npx ds-harness measure` (rendered). If not, add one line to the
   owning reviewer in `.claude/agents/ds-<reviewer>-reviewer.md`.
4. **Prevention**: recurring mistakes → one line in `AGENTS.md` → Rules, and an entry in the nearest
   recipe's "Anti-patterns agents produce". Visual rules → a Do/Don't pair in
   your Do & Don't gallery story, if the design system has one.
5. **DS gaps**: don't promote them into rules. Write the component change as a spec note in
   `specs/<Component>.md` → "Open issues" and keep the GAP open until the component ships.
6. **Record**: a row in `LEDGER.md`; the inbox entry → `status: promoted` + list of artifacts.

## 5. Prove it
```
npm run test:quality     # fixtures trigger exactly their rules; every cited decision exists
npx ds-harness check         # recipes/patterns (the reference) still pass
npm run generate:registry && npm run build:mcp   # publish decisions to the MCP (if available)
```
A promotion that breaks a recipe means the rule or the recipe is wrong — resolve it before
committing, don't suppress it.

## 6. Report
What was promoted (IDs + artifacts), what was rejected, what's still open, and the next highest-
leverage item. Commit as one change: "Learn: <summary of promoted IDs>".
