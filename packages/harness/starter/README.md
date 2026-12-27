# Acme UI — an agent-ready design system starter

A five-component React design system (Button, Sheet, Dialog, Toast, TextField) that AI agents can
design with from the first commit. It is what `npx ds-harness init` produces, filled in.

Built with [ds-harness](https://github.com/Yasharma117/dopamine-2.0/tree/main/packages/harness) by [Yash Sharma](https://github.com/Yasharma117).

## What's here
| Path | What |
|---|---|
| `src/components/` | Components, `tokens.css`, stories. Props are literal unions, so agents can't invent values. |
| `src/screens/SaveAddress.tsx` | An example screen built the way the rules ask. |
| `design/decisions/` | 67 core rules, all `proposed`. Read them, adopt what fits (`status: active`), retire the rest. |
| `design/recipes/save-address.md` | One complete recipe: job, surface per step, state matrix, copy deck, anti-patterns. |
| `design/components/` | One doc per component: Use when · Don't use when · Accessibility. |
| `design/feedback/` | Inbox and ledger for the learning loop. |
| `evals/fixtures/` | Code the checker must keep catching (`bad/`) or passing (`good/`). |
| `AGENTS.md`, `CLAUDE.md`, `.claude/`, `.cursor/` | Agent instructions, skills, reviewers and the edit hook, generated from config + content. |
| `.github/workflows/design-quality.yml` | The gate in CI. |

## First hour
1. Rename: `name` and `package` in `harness.config.mjs` and `package.json`, then `npx ds-harness sync`.
2. Replace `tokens.css` with your tokens; keep semantic names (`--color-*`, `--space-*`).
3. Adopt rules: `npx ds-harness doctor` lists every `proposed` one.
4. Grow through the doors: `npx ds-harness add component|recipe|decision|feedback …`.

`npx ds-harness doctor` says where you are on the maturity ladder and what's next. This starter
begins at level 1 (Described).

> ds-harness is not on npm yet. Until it is, point `devDependencies.ds-harness` at a path or a
> vendored copy of `packages/harness`, or CI's `npm ci` will fail.
