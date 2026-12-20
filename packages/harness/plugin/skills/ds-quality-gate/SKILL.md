---
name: ds-quality-gate
description: Independent quality gate for this design system UI. Run after creating or changing any component, pattern, recipe or screen that uses the DS package — and before saying UI work is done. Runs the deterministic checker and layout measurer, then fans out the copy, code, layout, UX and a11y reviewer agents in parallel, merges their findings into one verdict, drives up to 3 fix iterations, and escalates what remains to the feedback inbox.
---

> **First:** run `npx ds-harness context`. It prints this project's design system: package, component roles, content paths (`<content>`, `<components>`, …), house knowledge and the exact commands. Every `<placeholder>` below refers to it.

# DS quality gate

The agent that built the UI does not grade its own work. This gate does — with tools first, then
independent reviewers who each own one discipline. It is deliberately **separate** from the
authoring workflow: reviewers are read-only and see only the files, the rules and the render.

```
 changed files
      │
 ① deterministic ── ds:check (static)  ──┐   cheap, authoritative, runs on every edit (hook)
 ② rendered     ── ds:measure + axe   ──┤
 ③ council      ── copy · code · layout · ux · a11y  (parallel subagents, read-only)
      │
 ④ merge → verdict ─ PASS / PASS WITH NOTES / FAIL
 ⑤ fix loop (author fixes → re-run only what failed) × max 3
 ⑥ escalate → <content>/feedback/INBOX.md  (rule gaps, DS debt, reviewer disagreements)
```

## ① Deterministic — always, first
```
npx ds-harness check <changed files> --json
```
Errors here are cheap to fix and non-negotiable: fix them **before** spending reviewer tokens.
(The PostToolUse hook in `.claude/settings.json` already runs this on every Write/Edit, so most
errors never reach the gate.)

## ② Rendered — when there is something to render
1. Make sure Storybook is up: `curl -sf the Storybook URL/index.json >/dev/null || npm run storybook &`
   (or `npm run storybook` for quick screens in `<screens>/`).
2. Find the story ids for the changed files (`index.json` → entries whose `importPath` matches).
3. Measure: `npx ds-harness measure <ids…> --json`
4. Axe: `npx vitest run --project=storybook <stories file>`

If nothing can render (no story yet), the gate's first finding is "write a story" — a screen
without a story can't be measured, tested or reviewed visually.

## ③ Council — parallel, read-only
Launch the reviewers **in one message** (parallel Agent calls), each with: the changed file paths,
the story ids, the screenshot paths from ②, and the nearest recipe (`<content>/recipes/`).

| Reviewer | `subagent_type` | Run when |
|---|---|---|
| Copy | `ds-copy-reviewer` | any user-visible string changed |
| Code | `ds-code-reviewer` | any `.tsx` changed |
| Layout | `ds-layout-reviewer` | anything rendered changed |
| UX | `ds-ux-reviewer` | a screen, flow, overlay or recipe changed (skip for a single leaf component) |
| A11y | `ds-a11y-reviewer` | anything interactive changed |

Skip reviewers that have nothing to review — say which were skipped and why. Each returns JSON.

## ④ Merge → one verdict
1. **Authority order:** checker and measurer findings are facts. Axe failures are facts.
   Reviewer findings are judgement.
2. **Evidence rule:** a reviewer `error` must cite a decision ID whose severity is `error` and
   point at a file:line, quoted string or measured frame. Otherwise downgrade it to `warn`.
3. **De-dupe** by (decision, file, line/frame). Keep the most specific `fix`.
4. **Separate DS debt** (`ds_debt`, "DS component" frames, known GAP ids) from screen findings —
   debt doesn't fail the screen unless the screen ignored a documented workaround.
5. **Verdict:** any error → **FAIL**; only warnings → **PASS WITH NOTES**; nothing → **PASS**.

Report it like this (and nothing chattier):
```
DS quality gate — FAIL (iteration 1/3)
  static  ds:check   0 errors · 1 warning
  render  ds:measure 1 error (LAY-07) · axe 0 violations
  council copy ✔ · code ✔ · layout ✖ · ux ▲ · a11y ✔   (skipped: none)

  ✖ LAY-07  ApplyCoupon.tsx · frame "2 · Coupon list" — OTP row runs 16px into the right margin
           fix: let the row wrap, or opt out with a documented bleed (GAP-NN)
  ▲ OVL-01  SelectAddress.tsx:82 — confirm the new-address form is a page, not a sheet
  DS debt (→ inbox): ACT-09 header icon buttons 40×40 ×12
```

## ⑤ Fix loop — max 3 iterations
- The **author** (the agent that wrote the code, or you if you are the author) fixes errors first,
  then warnings that have a concrete `fix`.
- Re-run only the stages that failed, plus ① (always — fixes cause regressions).
- Stop at PASS, or after **3 iterations**. Never loop on the same finding twice without a change
  in approach; if a fix didn't take, that's an escalation, not a fourth try.
- Never "fix" a finding by suppressing it unless the suppression cites a GAP id or decision and a
  real reason (`ds-quality-ignore-next-line <rule>: <reason>` / `data-ds-bleed="<reason>"`).

## ⑥ Escalate — this is how the harness learns
Append to `<content>/feedback/INBOX.md` (format is in that file), one entry per item:
- every finding still open after iteration 3;
- every `rule_feedback` a reviewer returned (rule too strict, too loose, missing, contradicts another);
- new DS debt not already listed under a GAP id;
- any place you, the author, disagreed with a reviewer and why.

Don't edit decision files from the gate. Promoting inbox items into rules, fixtures and checks is
the `ds-learn` skill's job, with a human in the loop.

## Done means
The work is done when the gate says PASS or PASS WITH NOTES, the notes are either fixed or in the
inbox, and you have shown the verdict block to the user. "It compiles" is not done.
