# Design decisions

Component docs say **what a component is**. Decisions say **when to reach for it, when it fails,
and what to use instead.** They are the judgement layer — the part a senior designer carries in
their head and a new designer (or an agent) doesn't have yet.

## Areas
| File | Prefix | Covers |
|---|---|---|
| [overlays.md](overlays.md) | `OVL` | Inline vs snackbar vs sheet vs page vs dialog; nesting; dismissal |
| [actions.md](actions.md) | `ACT` | Primary actions, CTA labels, disabled states, destructive actions |
| [feedback.md](feedback.md) | `FDB` | Loading, empty, error, success, offline; where errors live |
| [forms.md](forms.md) | `FRM` | Field order, validation, OTP, Radio vs Checkbox vs Toggle vs Chip |
| [navigation.md](navigation.md) | `NAV` | Headers, back, tabs, flows, deep links |
| [layout.md](layout.md) | `LAY` | 16/8/4 grid, bands vs hairlines, sticky regions, overflow |
| [copy.md](copy.md) | `CPY` | Voice, sentence case, ₹ formatting, tone, placeholders |
| [commerce-health.md](commerce-health.md) | `COM` | Pricing, Rx, upsells, coupons, patient identity |
| [accessibility.md](accessibility.md) | `A11Y` | Composition-level a11y the components can't guarantee |

## Rule format (machine-read — keep it exact)
```
## OVL-02 · Never stack a sheet on a sheet
`severity: error` · `check: ux/nested-overlay` · `reviewer: ux`

**Rule.** One sentence, imperative.
**Use when** / **Fails when** → bullet lists. "Fails when" names the alternative.
**✅ Do** / **❌ Don't** → real code using real props.
**Why.** The consequence, ideally measurable.
```
- **ID** — `<PREFIX>-<NN>`, never reused, never renumbered. Retire with `severity: retired`.
- **severity** — `error` blocks the quality gate · `warn` must be justified · `info` is guidance.
- **check** — the automated rule in `packages/quality` that enforces it, if one exists.
- **reviewer** — which council agent owns it (`ux`, `copy`, `layout`, `code`, `a11y`).

`npm run generate:registry` parses these headings into `decisions.json`; the MCP serves them
(`list_decisions`, `get_decisions`), findings from `npm run ds:check` cite them, and the feedback
loop (`guidelines/feedback/`) adds to them.

## The overlay decision, in one line
**inline → snackbar → sheet → page → dialog.** Move right only when the left option fails one of
its "Fails when" tests.
