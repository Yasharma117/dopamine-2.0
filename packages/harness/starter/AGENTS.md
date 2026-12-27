# Agent instructions

<!-- ds-harness:start — generated; edit harness.config.mjs or the design content, then run sync -->
## Designing with Acme UI

Acme UI is the design system for Acme UI, shipped as `@acme/ui`. You are expected to design
like a product designer on this team, not just assemble components. The knowledge you need is in
this repository, managed by ds-harness; read it, don't guess.

| What | Where |
|---|---|
| Components and their real props | `.ds-quality/registry.json` (extracted from TypeScript) · docs: `design/components/{Name}.md` |
| Decisions: patterns, anti-patterns, when each fails | `design/decisions/` — areas: accessibility (A11Y), actions (ACT), copy (CPY), feedback (FDB), forms (FRM), layout (LAY), navigation (NAV), overlays (OVL) |
| Recipes: end-to-end flows (steps, surface per step, state matrix, copy deck, anti-patterns) | `design/recipes/` — `save-address` |
| Known gaps and open lessons | `design/feedback/INBOX.md` |
| A summary of all of the above | `npx ds-harness context` |

### Workflow for any screen or flow
1. **Job first.** Who, what they're trying to get done, what they had before, what done looks like.
2. **Nearest recipe** in `design/recipes/`: build from it, not from scratch.
3. **Surface per step** (page, Sheet, Dialog, inline, Toast). Cite decision IDs.
4. **State matrix:** loading, empty, error, offline, success, returning user.
5. **Copy deck:** CTAs name the outcome; errors say how to fix; sentence case.
6. **Compose** from `@acme/ui` only. Import from the barrel; tokens for colour and spacing.
7. **Story** for every screen, then the **quality gate** before you call it done.

### Rules that are never optional
- Import from `@acme/ui`; use only documented props and their literal values.
- Tokens for colour, spacing and radius; never raw values.
- One primary action per surface; CTAs name the outcome ("Pay $442", not "Continue").
- Sheet = a short contextual choice. Keyboard, search, long scroll or several steps = a page.
  Never open an overlay from an overlay. Dialog is for blocking decisions, never for success.
- Every state designed; errors sit next to their cause.
- A hand-rolled control needs a written reason (ACT-10).

### Quality gate: independent, every time
After creating or changing a component, pattern, recipe or screen, run the gate before reporting
the work as done:
- `npx ds-harness check` — deterministic checks (API, tokens, UX, copy, a11y), each citing a decision ID.
- `npx ds-harness measure <story ids>` — renders at 360px; overflow, tap targets, truncation, alignment.
- Reviewer council (copy, code, layout, UX, a11y), read-only, in parallel; up to 3 fix rounds.
Suppressions explain themselves: `// ds-quality-ignore-next-line <rule>: <reason + GAP id>`; a
deliberate layout bleed uses `data-ds-bleed="<reason + GAP id>"`.

### Prototype and evaluate
- `npm run storybook` renders stories and any `src/screens/<id>.tsx` live.
- `npx ds-harness eval` scores agent-built screens against the briefs in `evals/briefs/`.

### Growing the system
The design system grows through the same doors every time, so nothing lands undocumented:
- New component → `npx ds-harness add component <Name>` (doc + story stub; the registry picks up props).
- New pattern or recipe → `npx ds-harness add pattern <Name>` / `npx ds-harness add recipe <slug> "<title>"`.
- New rule → `npx ds-harness add decision <area> "<title>"` (arrives `proposed`; a human adopts it).
- A lesson, a rule that's wrong, a DS gap → `npx ds-harness add feedback|gap "<title>"` (to the inbox).
  Never edit `design/decisions/` silently from a feature task; promotion is a human step.
- `npx ds-harness doctor` shows what is undocumented, unenforced or stale.
<!-- ds-harness:end -->
