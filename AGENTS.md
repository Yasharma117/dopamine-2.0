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

## Working in this repository
- **Design like a designer**: for any screen or flow, follow `.claude/skills/ds-design-screen`.
  Job → nearest recipe (`guidelines/recipes/`) → surface per step → state matrix → copy deck →
  compose → story. Decisions live in `guidelines/decisions/`; Storybook shows them visually under
  **Recipes** (storyboards) and **Decisions → Do & Don't gallery**.
- **Quality gate — independent, every time.** After creating or changing any component, pattern,
  recipe or screen, run the `ds-quality-gate` skill before reporting the work as done. It runs:
  - `npm run ds:check` — deterministic checker (also runs automatically on every Write/Edit via the
    PostToolUse hook in `.claude/settings.json`; exit 2 means fix before continuing);
  - `npm run ds:measure -- <story ids>` — renders at 360px and measures overflow, tap targets,
    truncation, alignment;
  - the reviewer council in `.claude/agents/` — `ds-copy-reviewer`, `ds-code-reviewer`,
    `ds-layout-reviewer`, `ds-ux-reviewer`, `ds-a11y-reviewer` — in parallel, read-only.
  Max 3 fix iterations; what's left goes to the feedback inbox.
- **Suppressions must explain themselves**: `// ds-quality-ignore-next-line <rule>: <reason + GAP id>`;
  a deliberate layout bleed uses `data-ds-bleed="<reason>"`.
- **Feedback loop**: when you hit a judgement call the rules don't cover, a rule that's wrong, or a
  DS component limitation, capture it with `/ds-feedback` (→ `guidelines/feedback/INBOX.md`). A
  human runs `/ds-learn` to promote inbox items into decision rules, eval fixtures and checks.
  Never edit `guidelines/decisions/` silently from a feature task.
- **Prototype fast**: `npm run playground` — a React app that renders every Storybook story and any
  `playground/src/screens/<id>.tsx` live, with source. `npm run ds:eval` scores screens against the
  design briefs in `evals/briefs/`.
