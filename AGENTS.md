# Building UI with Dopamine2.0

You are generating UI for a product that uses the **Dopamine2.0** design system (Tata 1mg),
shipped as the `@dopamine2.0/ui` React package. Use the Dopamine2.0 MCP server as your source of
truth — do not guess component APIs, and do not guess design decisions either.

## Workflow
1. **Discover** — `list_components` for the catalogue, or `search_components "<what the user
   wants>"` to find the right one by intent.
2. **Read the contract** — `get_component_docs "<Name>"` before using a component. It returns the
   real props (extracted from TypeScript), variants/states, do/don't, accessibility, and an
   example. Use only documented props and their literal union values.
3. **Start from a recipe** — `list_recipes` / `get_recipe "<job>"` for end-to-end flows (login with
   OTP, search → cart, coupons, address, prescription upload, lab booking). A recipe is a worked
   reference: steps, surface per step, full state matrix, copy deck, and the anti-patterns agents
   usually produce. Build from the closest one; `preview_recipe` shows its storyboard.
4. **Check the decisions** — `get_decisions "<area or ID>"` (overlays, actions, feedback, forms,
   navigation, layout, copy, commerce-health, accessibility). Each rule has an ID (e.g. `OVL-02`),
   when it applies, when it fails, a ✅/❌ code pair and the why. Cite IDs when you choose a surface.
5. **Preview** — `preview_component "<Name>"` / `preview_pattern "<name>"` return every
   variant **in React** by default: the readable story/screen source (importing from
   `@dopamine2.0/ui`) plus a runnable module to show as a React artifact. `format: "html"` is a
   static fallback for viewers that can't run React. `scaffold_react_app` returns a Vite + React starter wired to the package.
6. **Tokens & setup** — `get_general_docs "install"`, `"theming-tokens"`, `"conventions"`;
   `get_tokens` for exact values.
7. **Review before you say done** — `review_code` runs the same deterministic checker this repo's
   gate uses (API, tokens, UX, copy, a11y rules) and returns findings that cite decision IDs.

## Rules
- Import from the barrel: `import { X } from "@dopamine2.0/ui"`, and load
  `import "@dopamine2.0/ui/styles.css"` once at the app root.
- Prefer DS components over hand-written markup wherever one exists. A hand-rolled control needs
  a written reason (`ACT-10`).
- Drive colour/spacing/radius from tokens; never hardcode design values.
- One primary action per surface; CTAs name the outcome ("Pay ₹442", not "Continue").
- Bottom sheet = short contextual choice. Keyboard, search, long scroll or multiple steps = page.
  Never open a sheet from a sheet. Dialogs are for blocking decisions, never for success.
- Design every state: loading, empty, error, offline, success. Errors sit next to their cause.
- ESM only; React 18+.

<!-- ds-harness:start — generated; edit harness.config.mjs or the design content, then run sync -->
## Designing with Dopamine2.0

Dopamine2.0 is the design system for Tata 1mg, shipped as `@dopamine2.0/ui`. You are expected to design
like a product designer on this team, not just assemble components. The knowledge you need is in
this repository, managed by ds-harness; read it, don't guess.

| What | Where |
|---|---|
| Components and their real props | `packages/content/generated/registry.json` (extracted from TypeScript) · docs: `packages/content/generated/knowledgebase/components/{slug}.md` |
| Decisions: patterns, anti-patterns, when each fails | `guidelines/decisions/` — areas: accessibility (A11Y), actions (ACT), commerce-health (COM), copy (CPY), feedback (FDB), forms (FRM), layout (LAY), navigation (NAV), overlays (OVL) |
| Recipes: end-to-end flows (steps, surface per step, state matrix, copy deck, anti-patterns) | `guidelines/recipes/` — `apply-coupon`, `book-lab-test`, `login-otp`, `search-to-cart`, `select-address`, `upload-prescription` |
| Known gaps and open lessons | `guidelines/feedback/INBOX.md` |
| A summary of all of the above | `npm run -s ds -- context` |

### Workflow for any screen or flow
1. **Job first.** Who, what they're trying to get done, what they had before, what done looks like.
2. **Nearest recipe** in `guidelines/recipes/`: build from it, not from scratch.
3. **Surface per step** (page, Bottomsheet, Dialog, inline, Snackbar). Cite decision IDs.
4. **State matrix:** loading, empty, error, offline, success, returning user.
5. **Copy deck:** CTAs name the outcome; errors say how to fix; sentence case.
6. **Compose** from `@dopamine2.0/ui` only. Import from the barrel; tokens for colour and spacing.
7. **Story** for every screen, then the **quality gate** before you call it done.

### Rules that are never optional
- Import from `@dopamine2.0/ui`; use only documented props and their literal values.
- Tokens for colour, spacing and radius; never raw values.
- One primary action per surface; CTAs name the outcome ("Pay ₹442", not "Continue").
- Bottomsheet = a short contextual choice. Keyboard, search, long scroll or several steps = a page.
  Never open an overlay from an overlay. Dialog is for blocking decisions, never for success.
- Every state designed; errors sit next to their cause.
- A hand-rolled control needs a written reason (ACT-10).

### Quality gate: independent, every time
After creating or changing a component, pattern, recipe or screen, run the gate before reporting
the work as done:
- `npm run ds:check` — deterministic checks (API, tokens, UX, copy, a11y), each citing a decision ID.
- `npm run ds:measure -- <story ids>` — renders at 360px; overflow, tap targets, truncation, alignment.
- Reviewer council (copy, code, layout, UX, a11y), read-only, in parallel; up to 3 fix rounds.
Suppressions explain themselves: `// ds-quality-ignore-next-line <rule>: <reason + GAP id>`; a
deliberate layout bleed uses `data-ds-bleed="<reason + GAP id>"`.

### Prototype and evaluate
- `npm run playground` renders stories and any `playground/src/screens/<id>.tsx` live.
- `npm run ds:eval` scores agent-built screens against the briefs in `evals/briefs/`.

### Growing the system
The design system grows through the same doors every time, so nothing lands undocumented:
- New component → `npm run ds:add -- component <Name>` (doc + story stub; the registry picks up props).
- New pattern or recipe → `npm run ds:add -- pattern <Name>` / `npm run ds:add -- recipe <slug> "<title>"`.
- New rule → `npm run ds:add -- decision <area> "<title>"` (arrives `proposed`; a human adopts it).
- A lesson, a rule that's wrong, a DS gap → `npm run ds:add -- feedback|gap "<title>"` (to the inbox).
  Never edit `guidelines/decisions/` silently from a feature task; promotion is a human step.
- `npm run ds:doctor` shows what is undocumented, unenforced or stale.
<!-- ds-harness:end -->
