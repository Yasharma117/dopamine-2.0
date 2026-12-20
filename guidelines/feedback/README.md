# The feedback loop — how the harness gets better

Guidelines decay the moment they're written. This folder is the training and feedback data layer
that keeps them alive: every mistake an agent makes, every rule a designer disagrees with, every DS
limitation a screen works around, becomes evidence. Evidence becomes rules, rules become checks and
fixtures, and the next agent doesn't make the same mistake.

```
       capture                    triage                     promote                    enforce
 ┌──────────────────┐     ┌───────────────────┐     ┌─────────────────────────┐   ┌─────────────────────┐
 │ designer notes   │     │                   │     │ decision rule (md)      │   │ AGENTS.md / MCP     │
 │ /ds-feedback     │ ──▶ │  INBOX.md         │ ──▶ │ eval fixture (bad/good) │──▶│ ds:check hook       │
 │ gate escalations │     │  npm run ds:learn │     │ checker rule (review.ts)│   │ reviewer agents     │
 │ suppressions     │     │  (/ds-learn)      │     │ reviewer prompt         │   │ recipes             │
 │ checker history  │     │                   │     │ recipe anti-pattern     │   │                     │
 └──────────────────┘     └───────────────────┘     └─────────────────────────┘   └─────────────────────┘
                                                              │
                                                      LEDGER.md (why it changed)
```

## Where evidence comes from
| Source | Written by | What it means |
|---|---|---|
| `INBOX.md` → **Raw notes** | you, in any words | "This is wrong / we always do it this way." |
| `INBOX.md` entries | `/ds-feedback`, the quality gate (step ⑥) | Structured: kind, evidence, proposal |
| Suppressions in source | authors, with a reason | Each one is either a DS gap or a rule that's wrong |
| `.ds-quality/history.jsonl` | every `ds:check` run, incl. the edit hook | Which mistakes agents keep making |
| Reviewer `rule_feedback` | the council agents | Rules that are too strict, too loose or missing |

## Turning evidence into rules — `/ds-learn`
`npm run ds:learn` writes a triage report (`.ds-quality/learn-report.md`): open inbox items,
suppressions grouped by rule and GAP, rules that keep firing, error-severity decisions with no
check, checker rules with no fixture. `/ds-learn` walks a human through it and, for each accepted
item, makes **all** the artifacts at once:

1. **Decision** — new or edited rule in `guidelines/decisions/<area>.md`, exact format, new ID
   (never reuse or renumber; retire with `severity: retired`).
2. **Fixture** — `evals/fixtures/bad/<case>.tsx` with `// expect: <rule>` (and a `good/` twin when a
   false positive is the risk). A rule without a failing example isn't real.
3. **Check** — a rule in `packages/quality/src/review.ts` (static) or `measure.ts` (rendered), if
   it can be decided mechanically. Otherwise the owning reviewer agent's prompt gets a line.
4. **Guidance** — recurring mistakes go into `AGENTS.md` → Rules and the nearest recipe's
   "Anti-patterns agents produce", because prevention beats detection.
5. **Ledger** — one row in `LEDGER.md`; inbox entry → `status: promoted` with the artifacts listed.

`npm test` (→ `test:quality`) proves every fixture still triggers exactly its expected rules and
that every rule the checker cites exists in the decisions — so a promotion can't silently rot.

## Rules of the loop
- **Humans promote, agents propose.** Agents write to the inbox; they never edit decisions from a
  feature task. A rule changes only through `/ds-learn` with someone saying yes.
- **Evidence over opinion.** An entry without a file, story, measurement or quote is a note, not a rule.
- **DS gaps get fixed at the source.** A GAP worked around in ≥2 places is a component backlog item,
  not a pattern.
- **Retire, don't delete.** Old IDs are cited in code and history.
