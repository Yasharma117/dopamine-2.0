# Dopamine2.0

A private documentation platform, Storybook, token pipeline, and registry-ready React package.

## Workspace

- `app/` — multi-route documentation website.
- `packages/tokens/` — canonical token JSON and generated CSS/TypeScript.
- `packages/content/` — typed manifests shared by website and Storybook.
- `packages/ui/` — distributable React components and stories.
- `skills/` — Figma-to-spec and deterministic token audit workflow.
- `guidelines/` — the design harness: `decisions/` (75 rules with IDs and ✅/❌ code), `recipes/`
  (6 end-to-end flows), `feedback/` (inbox + ledger). Start at [guidelines/HARNESS.md](guidelines/HARNESS.md).
- `packages/quality/` — the independent quality layer: static checker, layout measurer, brief
  evals, learning report. `.claude/agents/` + `.claude/skills/` hold the reviewer council and workflows.
- `playground/` — a React app that renders every story and prototype screen from source, with code
  and a live quality report. `templates/react-app/` is the starter for consuming apps.

## Commands

```bash
npm run dev
npm run storybook
npm run playground          # React playground on :5173
npm test
npm run build
npm run pack:ui
npm run ds:check            # quality checker (also runs on every agent edit)
npm run ds:measure -- <story-id>   # rendered layout checks (Storybook or playground running)
npm run ds:learn            # feedback-loop triage report
```

`npm run build` regenerates tokens, builds the UI package, creates the static Storybook under `/storybook`, and produces the deployable website.

## MCP — generate UI with any coding agent

A Model Context Protocol server (`packages/mcp/`) serves the design system to any Claude surface
so it can **discover, document, and preview** Dopamine2.0 UI. It ships two ways from one
`npm run build`: a self-contained local package (`dist/` + bundled `data/`) and a remote endpoint
on the site Worker (`app/mcp/route.ts` → `/mcp`). Both serve the same 17 tools — see
[packages/mcp/README.md](packages/mcp/README.md) for how to add it to claude.ai web, Claude
Desktop, and Claude Code.

- Source of truth: `scripts/generate-registry.mts` extracts real prop types from the TypeScript
  components, merges the curated manifest prose + spec retrieval keywords, and emits
  `packages/content/generated/registry.json` + an LLM knowledgebase (incl. decisions and recipes).
  `scripts/build-previews.mjs` bundles every story file into a live React module plus its readable React source (and a static HTML fallback), and
  `scripts/bundle-mcp.mjs` copies it all into the package (`data/`) and one `edge-bundle.json` for
  the Worker — so the local package and remote endpoint never drift.
- Tools (17): `list_components`, `search_components`, `get_component_docs`, `list_patterns`,
  `get_pattern_docs`, `get_general_docs`, `get_tokens`, `get_agent_rules`, `preview_component`,
  `preview_pattern` (React source + runnable module by default; `format: "html"` for a static snapshot), `list_decisions`, `get_decisions`, `list_recipes`,
  `get_recipe`, `preview_recipe`, `review_code`, `scaffold_react_app`.
- The remote `/mcp` endpoint is gated by a bearer token — `wrangler secret put MCP_TOKEN` (returns
  `503` until set). This repo ships `.mcp.json` (auto-discovered by Claude Code) and `AGENTS.md`.
- Deferred: Figma Code Connect (frame→component).

## Component release

1. Supply an approved, node-specific Figma link.
2. Component God writes the spec without generating code.
3. Token Police verifies every token and required state.
4. Implement the React API with generated tokens.
5. Add stories, interaction assertions, accessibility checks, and the shared manifest.
6. Build and install the packed package in a consumer before promotion.

The canonical token JSON wins when implementation and Figma disagree; mismatches remain explicit audit items.
