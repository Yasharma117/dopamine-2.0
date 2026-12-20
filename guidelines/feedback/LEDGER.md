# Learning ledger

Append-only record of what the harness learned, and from what. One row per promotion: an inbox
entry (or recurring checker evidence) that became a rule, a fixture, a check, a recipe change or
an AGENTS.md line. This is the audit trail that says *why* an agent behaves the way it does.

| Date | Source | Change | Artifacts | By |
|---|---|---|---|---|
| 2026-12-17 | Initial rulebook | 75 decisions across 9 areas, with ✅/❌ code and "Fails when" | `guidelines/decisions/*` | DS team + agent |
| 2026-12-17 | Recipe build-out (6 flows) | GAP-01…15 logged; kit workarounds (`Choice`, `Tappable`, overlay layer) | `guidelines/feedback/INBOX.md`, `recipes/kit.tsx` | agent |
| 2026-12-17 | Agents kept hand-rolling buttons/rows | New decision ACT-10 + check `ux/raw-control` + fixture | `actions.md`, `review.ts`, `evals/fixtures/bad/a11y.tsx` | agent |
| 2026-12-20 | `ds:measure` found the OTP spilling into the margin, invisible to static checks | LAY-07 extended to margin spill; `data-ds-bleed` opt-out documented | `layout.md`, `measure.ts` | agent |
| 2026-12-20 | `ds:measure` DS-level tap-target debt | ACT-09 "known DS debt" note; GAP-16 | `actions.md`, `INBOX.md` | agent |
| 2026-12-20 | Checker missed JSX right after a `// …)` comment (suppression comments hid whole subtrees) | Parser fix + good/bad regression fixtures | `jsx.ts`, `evals/fixtures/*/comment-before-jsx.tsx` | agent |
| 2026-12-20 | Measurer flagged Stepper's screen-reader-only label as truncated (FB-04) | Measurer skips visually-hidden elements; FB-04 retracted | `measure.ts`, `INBOX.md` | agent |
| 2026-12-20 | Playground render of the starter app showed empty Stepper buttons | GAP-18 logged as a consumer release blocker; kit `stepperIcons` workaround | `INBOX.md`, `recipes/kit.tsx`, `templates/react-app` | agent |
