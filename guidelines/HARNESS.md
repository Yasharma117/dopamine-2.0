# How the Dopamine2.0 harness works

Components are the alphabet. This harness is the grammar, the editor and the memory: it teaches an
agent (or a new designer) **how to decide**, shows **what good looks like end to end**, checks the
work **independently**, and **learns** from every miss.

It runs on [ds-harness](../packages/harness/README.md), the reusable framework extracted from it.
Dopamine's specifics (roles, currency, house knowledge) live in [`harness.config.mjs`](../harness.config.mjs).

```
  KNOW                      MAKE                       CHECK                          LEARN
  ─────────────────────     ───────────────────────    ────────────────────────────   ─────────────────────
  decisions/  (75 rules,    ds-design-screen skill     ① ds:check   static, on       INBOX.md  (you + agents)
   ✅/❌, IDs)              → nearest recipe           every edit (hook)               ds:learn  (evidence)
  recipes/   (6 flows)      → surface per step         ② ds:measure rendered, 360px    /ds-learn (promote)
  components (registry)     → state matrix, copy       ③ council    copy·code·layout   LEDGER.md (why)
  Do & Don't gallery        → compose + story              ·ux·a11y, in parallel             │
        ▲                   playground / MCP previews  ④ verdict, ≤3 fix loops ──────────────┘
        └──────────────────────────────────── rules, fixtures, checks, recipes ◀──────────────┘
```

## 1 · Know — decisions and recipes
- **`guidelines/decisions/`**: 75 rules in 9 areas, each with an ID (`OVL-02`), *Use when*,
  *Fails when* (which names the alternative), a ✅/❌ code pair, and *Why*. The overlay rule in one
  line: **inline → snackbar → sheet → page → dialog**; move right only when the left option fails.
  Storybook → **Decisions** renders them, and the **Do & Don't gallery** shows the critical ones live.
- **`guidelines/recipes/`**: six end-to-end flows (login with OTP, search → cart, coupons, address,
  prescription upload, lab booking). Each has the job, steps with the surface chosen per step and the
  decision IDs why, the full state matrix, a copy deck, the anti-patterns agents produce, and the DS
  gaps hit. Storybook → **Recipes**: a clickable `Flow` (with a play test) and a `Storyboard` of every state.

## 2 · Make — like a designer
`ds-design-screen` (`.claude/skills/`) is the workflow: write the job, start from the closest recipe,
decide the surface for every step, design every state, write the copy, *then* compose from
`@dopamine2.0/ui`. Prototype in the **playground** (`npm run playground`), a React app that renders
every story and every `playground/src/screens/<id>.tsx` live, with the code and the checker's verdict
beside it. Outside this repo, the MCP serves the same material: `get_recipe`, `get_decisions`,
`preview_* format:"react"` (live React modules) and `scaffold_react_app`.

## 3 · Check — an independent gate
The agent that built the UI doesn't grade it.
1. **`npm run ds:check`**: a dependency-free TSX analyser. It covers real props and values
   from the registry, tokens, overlay stacking, one primary per surface, dialogs used for success,
   copy (placeholders, vague CTAs, ₹ format, case, tone, blame) and a11y basics. It runs automatically
   on every Write/Edit (`.claude/settings.json` hook) and blocks on errors. The MCP's `review_code`
   runs the same code.
2. **`npm run ds:measure -- <story ids | --url>`**: renders at 360px in Chromium and measures what
   static analysis can't: overflow and margin spill (LAY-07), tap targets (ACT-09), truncation
   (CPY-08) and edge alignment (LAY-02). DS-internal debt is reported once, separately.
3. **The council** (`.claude/agents/`): `ds-copy-reviewer`, `ds-code-reviewer`,
   `ds-layout-reviewer`, `ds-ux-reviewer` and `ds-a11y-reviewer` run in parallel and read-only. Each
   defers to the tools and judges only what they can't. Each returns JSON findings that cite a
   decision ID with evidence.
4. **`ds-quality-gate`** orchestrates: static → rendered → council → merge (tool findings are facts,
   a reviewer *error* needs a cited rule and evidence) → PASS / PASS WITH NOTES / FAIL → at most 3
   fix iterations → escalate the rest.

The checker is itself tested: `evals/fixtures/{bad,good}` declare exactly which findings they must
produce. `evals/briefs/` scores whole screens against design briefs (`npm run ds:eval`).

## 4 · Learn — the feedback layer
`guidelines/feedback/INBOX.md` is the file you keep writing to. Put raw notes at the top in any words;
agents add structured entries (DS gaps, rule disagreements, judgement calls, false positives).
`npm run ds:learn` mines the inbox, every suppression in the code, checker history and rule coverage
into a ranked report. **`/ds-learn`** turns accepted items into *all* the artifacts at once: a
decision rule, a failing fixture, a check or a reviewer line, an AGENTS.md line and a recipe
anti-pattern. It records each in `LEDGER.md`. Agents propose; humans promote.

## Commands
| | |
|---|---|
| `npm run storybook` | Components, patterns, recipes, decisions, this page |
| `npm run playground` | React playground: stories, screens, code, live quality |
| `npm run ds:check [files] [--changed]` | Static quality checker |
| `npm run ds:measure -- <ids> \| --url <url>` | Rendered layout measurement (needs Storybook or the playground running) |
| `npm run ds:eval [brief]` | Score `playground/src/screens/<brief>.tsx` against its design brief |
| `npm run ds:learn` | Triage report for the feedback loop |
| `npm run test:quality` / `test:mcp` | Evals of the evaluator; MCP tools and React previews |
