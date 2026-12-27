## Designing with {{name}}

{{name}} is the design system for {{product}}, shipped as `{{package}}`. You are expected to design
like a product designer on this team, not just assemble components. The knowledge you need is in
this repository, managed by ds-harness; read it, don't guess.

| What | Where |
|---|---|
| Components and their real props | `{{registry}}` (extracted from TypeScript) · docs: `{{componentDoc}}` |
| Decisions: patterns, anti-patterns, when each fails | `{{content}}/decisions/` — areas: {{areaList}} |
| Recipes: end-to-end flows (steps, surface per step, state matrix, copy deck, anti-patterns) | `{{content}}/recipes/` — {{recipeList}} |
| Known gaps and open lessons | `{{content}}/feedback/INBOX.md` |
| A summary of all of the above | `{{cmd.context}}` |

### Workflow for any screen or flow
1. **Job first.** Who, what they're trying to get done, what they had before, what done looks like.
2. **Nearest recipe** in `{{content}}/recipes/`: build from it, not from scratch.
3. **Surface per step** (page, {{role.sheet}}, {{role.dialog}}, inline, {{role.toast}}). Cite decision IDs.
4. **State matrix:** loading, empty, error, offline, success, returning user.
5. **Copy deck:** CTAs name the outcome; errors say how to fix; sentence case.
6. **Compose** from `{{package}}` only. Import from the barrel; tokens for colour and spacing.
7. **Story** for every screen, then the **quality gate** before you call it done.

### Rules that are never optional
- Import from `{{package}}`; use only documented props and their literal values.
- Tokens for colour, spacing and radius; never raw values.
- One primary action per surface; CTAs name the outcome ("{{ctaExample}}", not "Continue").
- {{role.sheet}} = a short contextual choice. Keyboard, search, long scroll or several steps = a page.
  Never open an overlay from an overlay. {{role.dialog}} is for blocking decisions, never for success.
- Every state designed; errors sit next to their cause.
- A hand-rolled control needs a written reason (ACT-10).

### Quality gate: independent, every time
After creating or changing a component, pattern, recipe or screen, run the gate before reporting
the work as done:
- `{{cmd.check}}` — deterministic checks (API, tokens, UX, copy, a11y), each citing a decision ID.
- `{{cmd.measure}} <story ids>` — renders at {{width}}px; overflow, tap targets, truncation, alignment.
- Reviewer council (copy, code, layout, UX, a11y), read-only, in parallel; up to 3 fix rounds.
Suppressions explain themselves: `// ds-quality-ignore-next-line <rule>: <reason + GAP id>`; a
deliberate layout bleed uses `data-ds-bleed="<reason + GAP id>"`.

### Prototype and evaluate
- `{{cmd.preview}}` renders stories and any `{{screens}}/<id>.tsx` live.
- `{{cmd.eval}}` scores agent-built screens against the briefs in `{{evals}}/briefs/`.

### Growing the system
The design system grows through the same doors every time, so nothing lands undocumented:
- New component → `{{cmd.add}} component <Name>` (doc + story stub; the registry picks up props).
- New pattern or recipe → `{{cmd.add}} pattern <Name>` / `{{cmd.add}} recipe <slug> "<title>"`.
- New rule → `{{cmd.add}} decision <area> "<title>"` (arrives `proposed`; a human adopts it).
- A lesson, a rule that's wrong, a DS gap → `{{cmd.add}} feedback|gap "<title>"` (to the inbox).
  Never edit `{{content}}/decisions/` silently from a feature task; promotion is a human step.
- `{{cmd.doctor}}` shows what is undocumented, unenforced or stale.

<sub>Design-system harness: {{credit}} · MIT licence.</sub>
