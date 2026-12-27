# Dopamine2.0 React app

A minimal Vite + React app wired to `@dopamine2.0/ui`, with a real screen to start from.

```bash
# 1. put the design-system tarball next to package.json (ask the DS team, or `npm run pack:ui` in the DS repo)
# 2. install and run
npm install
npm run dev
```

- `src/App.tsx` is a small, interactive cart screen built only from DS components and tokens.
  Replace it with your screen. Keep the `styles.css` import in `src/main.tsx`.
- `AGENTS.md` tells coding agents how to build with the design system: recipes first, decisions by ID,
  one primary action, every state designed, and a review before "done".
- `.mcp.json` connects Claude Code to the Dopamine2.0 MCP server (set `DOPAMINE2_MCP_TOKEN`). Use
  `get_recipe`, `get_decisions`, `get_component_docs`, and run `review_code` on every screen you write.
