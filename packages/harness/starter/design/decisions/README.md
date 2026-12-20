# Design decisions

Component docs say **what a component is**. Decisions say **when to reach for it, when it fails,
and what to use instead.** They are the judgement layer: what a senior designer carries in their
head and a new designer (or an agent) doesn't have yet.

## Rule format (machine-read — keep it exact)
```
## OVL-02 · Never stack a sheet on a sheet
`severity: error` · `status: active` · `check: ux/nested-overlay` · `reviewer: ux` · `owner: @design-systems` · `review-by: 2027-06-30`

**Rule.** One sentence, imperative.
**Use when** / **Fails when** → bullet lists. "Fails when" names the alternative.
**✅ Do** / **❌ Don't** → real code using real props.
**Why.** The consequence, ideally measurable.
```
- **ID** — `<PREFIX>-<NN>`, never reused, never renumbered. Retire with `severity: retired`.
- **severity** — `error` blocks the quality gate · `warn` must be justified · `info` is guidance.
- **status** — `proposed` (from a preset or an agent; not yet adopted) · `active` · `deprecated` · `retired`.
- **check** — the automated rule that enforces it, if one exists (`ds-harness check --rules` lists them).
- **reviewer** — which council agent owns it (`ux`, `copy`, `layout`, `code`, `a11y`).
- **owner / review-by** — who keeps it true, and when it must be looked at again. `doctor` flags overdue rules.
- **source** — where it came from (`preset:core@1`, an inbox ID, research).

Add a rule with `ds-harness add decision <area> "<title>"`. One file per area; the prefix comes
from the file's first rule.
