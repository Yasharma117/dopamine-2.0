# Feedback inbox

Everything the system learns starts here. Humans write here; agents write here (via the
`ds-feedback` skill and the quality gate's escalation step). Nothing here is a rule yet: the
`ds-learn` skill promotes entries into decisions, eval fixtures, checks, recipes or house
knowledge, and records that in [LEDGER.md](LEDGER.md).

## Raw notes
<!-- Designers: write here in any form, one bullet per thought. No IDs or format needed.
     ds-learn turns each bullet into a structured entry below and clears it from here. -->

---

## Entry format
```
### <ID> · <one-line problem statement>
**kind:** ds-gap | rule-change | new-rule | false-positive | judgement-call | recipe-gap · **status:** open | triaged | promoted | wontfix | fixed · **raised:** YYYY-MM-DD by <who/what>
**Evidence:** where it was seen (file:line, story id, measurement, reviewer finding).
**Workaround:** what screens do today (if any).
**Proposal:** the rule / fix / recipe change you'd make.
```
IDs: `GAP-NN` for design-system component gaps (they're cited in code comments, so never reuse),
`FB-NN` for everything else.

---

## Design-system gaps

## Rule and recipe feedback
