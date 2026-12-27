# ds-harness

**Make a design system something AI agents can design with, and keep it that way as the product grows.**

Created by **[Yash Sharma](https://github.com/Yasharma117)** · MIT licence

A component library tells an agent *what exists*. It doesn't tell it *when to use what*, what a good
checkout looks like end to end, or that it just shipped a sheet on top of a sheet. ds-harness adds
those three layers to any React + Storybook design system and wires them into the agent's loop:

| Layer | What it is | Where it lives |
|---|---|---|
| **Decisions** | Rules with an ID, when they apply, when they fail, a ✅/❌ pair and the why (`OVL-02 · Never stack a sheet on a sheet`). | `design/decisions/*.md` |
| **Recipes** | Worked end-to-end flows: job, surface per step, state matrix, copy deck, the anti-patterns agents produce. | `design/recipes/*.md` |
| **Gate** | A deterministic checker on every agent edit, a rendered measurer, five read-only reviewer agents, CI. | hook · `check` · `measure` · `.claude/agents` |
| **Loop** | An inbox for lessons, a ledger of what got promoted, a doctor that says what's missing. | `design/feedback/` · `doctor` · `learn` |

Dopamine2.0 (Tata 1mg) is adopter #1: the core preset is its rules with the brand taken out, and a
parity test proves the generalised checker finds exactly what Dopamine's own checker found.

---

## Start

Three doors, same framework. Pick by where you are.

**You have a React design system.**
```sh
npm i -D ds-harness react-docgen-typescript
npx ds-harness init           # detects barrel, tokens, Storybook and which component plays which role
npx ds-harness doctor         # what's missing, in order
```
`init` writes `harness.config.mjs`; `design/` with the 67 core rules (all `proposed`), recipe,
component and feedback scaffolding; and the agent wiring: `AGENTS.md`, `CLAUDE.md`, `.claude/`
skills, reviewers and the edit hook; `.cursor/rules`; and a CI workflow.

**You're starting a design system.** Copy [`starter/`](starter) — five components (Button, Sheet,
Dialog, Toast, TextField), tokens, stories, one example screen, one complete recipe, fixtures — already
through `init`. It sits at maturity level 1, with nothing between you and level 2 but adopting the rules.

**You want the behaviour in Claude Code everywhere.**
```
/plugin install ds-harness --marketplace Yasharma117/dopamine-2.0
```
The plugin carries the skills, reviewers and hook. It does nothing in a repository without
`harness.config.mjs`, and steps aside where the repository already runs its own hook. The plugin is
behaviour; your repository is knowledge. You still run `init`.

---

## The idea: rules are written against roles

A rule like "never open a sheet from a sheet" is true in every design system. The *component name*
isn't. So rules, prompts and checks talk about **roles** — `sheet`, `dialog`, `toast`, `button`,
`textField`, `actionBar`, `header` … — and `harness.config.mjs` says which of your components plays
each one:

```js
roles: {
  button: { component: "Button", primary: { variant: "primary" } }, // how a primary is spelled
  sheet:  { component: "Sheet", heightProp: "height", maxHeight: 560 },
  dialog: { component: "Modal" },
  toast:  { component: "Toast" },
  textField: "TextField"
}
```
`{{role.sheet}}` in a preset rule renders as `<Sheet>` for you, `<Bottomsheet>` for Dopamine. Numbers
work the same way: the sheet cap, the page gutter, the target width and the currency come from config,
so the same rule reads `≤ 560px` in one repository and `≤ 600px` in another.

## How it grows

Nothing enters the system undocumented, because there is one door per kind of thing:

| You need | Run | It arrives with |
|---|---|---|
| a component | `ds-harness add component <Name>` | doc scaffold (Use when · Don't use when · Accessibility) + story stub; props come from TypeScript |
| a flow | `ds-harness add recipe <slug> "<title>"` | the five sections doctor checks for |
| a rule | `ds-harness add decision <area> "<title>"` | the next free ID, `status: proposed` |
| a lesson or a gap | `ds-harness add feedback\|gap "<title>"` | an inbox entry the learning loop triages |
| a check's proof | `ds-harness add fixture <name> --bad --expect <rule>` | a file the checker must keep catching |

**Lifecycle.** Every rule carries `status` (proposed → active → deprecated → retired), `owner`,
`since`, `review-by` and `source`. Agents and the preset can only *propose*. Adopting is a human
edit. `doctor` lists what's still proposed and what's past its review date.

**Upgrades.** `ds-harness upgrade` lists core rules added since you started. `--apply` appends
them as `proposed` and regenerates the agent files. Your edits to existing rules are never touched.

**Learning.** Reviewers and agents write lessons to `design/feedback/INBOX.md`. The `ds-learn`
skill triages them with you: lessons become rules, fixtures, checks or house knowledge (the
`knowledge` block in config, which is rendered into every reviewer's prompt). Each promotion is
recorded in `LEDGER.md`. `ds-harness learn` brings the evidence: the rules that fire most, the
suppressions, the GAP ids cited in code.

## Maturity: what `doctor` measures

| Level | Means | Checks |
|---|---|---|
| 1 Described | Agents know what exists | barrel, props extracted, doc + story per component, docs with real judgement sections |
| 2 Ruled | Agents know when to use what | decisions exist, unique IDs, every cited check exists, **adopted** (not just proposed), owned, not overdue |
| 3 Shown | Agents can copy a good flow | recipes exist, every recipe has all five sections, recipes cite real decisions |
| 4 Enforced | Mistakes can't land quietly | edit hook, CI, agent files in sync, suppressions within budget and each with a reason, every GAP cited is logged |
| 5 Learning | The system improves from use | inbox used, ledger has promotions, every check has a fixture |

`doctor --ci` fails on hard failures only (✖), so a team can adopt at level 1 and climb.

## The gate can't be quietly faked

These are the loopholes we closed, and how. Each one is tested in `tests/harness.test.mts`.

- **The hook fails closed.** If the checker can't run (no install, a crash), the edit is blocked with
  a message, never waved through.
- **Fixtures are run, not counted.** `eval --fixtures` (in CI) fails if a check stops catching its
  bad fixture or starts flagging a good one.
- **Scaffolds don't count as docs.** A section that still holds only `…` is missing.
- **Suppressions explain themselves.** `// ds-quality-ignore-next-line <rule>: <reason + GAP id>`;
  doctor fails unexplained ones and enforces a budget.
- **Agent files can't drift.** Generated files carry a mark; `sync --check` in CI fails if they no
  longer match config + content. Delete the mark to own a file; sync then leaves it alone.
- **Agents grade nothing they built.** Reviewers are read-only subagents with their own prompts.

## Commands

```
init                     set up a repo (config, content, preset rules, agent files, hook, CI)
check [paths] [--changed|--hook|--json|--rules]   deterministic design checks
measure <story ids>|--url <url>                    rendered checks at the target width (Playwright)
doctor [--ci|--json|--verbose]                     maturity, coverage, drift
add component|pattern|recipe|decision|gap|feedback|fixture
sync [--check]           regenerate agent instructions from config + content
upgrade [--apply]        new preset rules from a newer framework version
context [--json]         one page an agent reads before designing
registry                 extract component props from TypeScript
learn [--json]           evidence for the feedback loop
eval [brief] [file]      score agent-built screens against briefs
eval --fixtures          prove every check still catches its fixture
plugin [outDir]          build the Claude Code plugin
```

## Config reference

Everything is in [`src/config.ts`](src/config.ts) with a comment per field. The ones you will touch:

| Key | What it controls |
|---|---|
| `name`, `product`, `package`, `platform` | How prompts name the system, and the import path agents must use |
| `paths` | Components, barrel, tokens CSS, content folder, component doc pattern (`{Name}` / `{slug}`), stories, compositions, screens, evals |
| `roles` | Which component plays each role, and the props that matter (primary variant, sheet cap, dialog heading) |
| `copy` | Currency (`example`, `wrong` regexes, `avoid` as written), proper nouns, label limits, CTA props |
| `tokens` | Spacing prefix and grid, base-palette prefix compositions must not use |
| `rules` | Turn a check off, change its severity, or point it at your decision ID |
| `render` | Storybook URL, widths, gutter, tap-target size, DS class prefix |
| `commands` | The commands prompts tell agents to run, if you wrap ds-harness in your own npm scripts |
| `knowledge` | House knowledge per discipline, rendered into reviewer and skill prompts |
| `maturity` | Coverage threshold, suppression budget, review cadence |

Dopamine's [`harness.config.mjs`](../../harness.config.mjs) is a full example; the starter's is minimal.

## Using it as a library

```ts
import { loadProfile, review, diagnose, decisions } from "ds-harness";
```
The same engine powers the CLI. Use it from an MCP server, a docs site or a PR bot.

## Limits, said plainly

- **React + Storybook only**, for now. The checker reads JSX; the measurer renders Storybook. Native
  and other frameworks need an adapter that doesn't exist yet.
- **The checker is static.** It catches API misuse, raw values, overlay stacking and copy patterns.
  Judgement (is this the right flow?) is the reviewers' job, and they are as good as the rules and
  recipes you give them.
- **The core preset is opinionated.** It is one mobile-commerce team's proven rules, generalised. Some
  examples will read as retail. Retire what doesn't fit; that's what `proposed` is for.
- **Not on npm yet.** Until it is, install from a path (`npm i -D ../dopamine-2.0/packages/harness`)
  or vendor the package.
- **One width per run.** `measure` renders at the first configured width. Font scaling, long
  translations and RTL are not measured.

## Author and licence

ds-harness was designed and built by **[Yash Sharma](https://github.com/Yasharma117)**, starting from the
design harness first built for Dopamine2.0. It is released under the [MIT licence](LICENSE): use it, change it
and ship it, and keep the copyright notice with every copy.
