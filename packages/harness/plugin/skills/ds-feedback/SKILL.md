---
name: ds-feedback
description: Capture a design lesson, rule disagreement, design-system gap or judgement call into the this design system feedback inbox (<content>/feedback/INBOX.md). Use when a designer says "we don't do it like that", when a reviewer returns rule_feedback, when you suppress a check or work around a DS component, or when you made a call the decision rules don't cover.
---

> **First:** run `npx ds-harness context`. It prints this project's design system: package, component roles, content paths (`<content>`, `<components>`, …), house knowledge and the exact commands. Every `<placeholder>` below refers to it.

# Capture feedback

The inbox is how the harness learns. One good entry saves every future agent the same mistake.

1. **Check it isn't already there.** `grep -n "<keyword or GAP id>" <content>/feedback/INBOX.md`.
   If it is, add your evidence to the existing entry instead of a new one.
2. **Pick the kind.**
   - `ds-gap` — a component can't do what the screen needs (new ID: next free `GAP-NN`; it will be
     cited in code comments).
   - `rule-change` — a rule in `<content>/decisions/` is wrong, too strict or too loose.
   - `new-rule` — a decision the rules don't cover yet, made more than once.
   - `false-positive` — the checker/measurer flagged correct work.
   - `judgement-call` — you decided something ambiguous; record why so it can become a rule.
   - `recipe-gap` — a common flow with no recipe, or a recipe missing a state.
3. **Write the entry** under the right section, in the exact format at the top of `INBOX.md`:
   ```
   ### FB-NN · <one-line problem statement>
   **kind:** … · **status:** open · **raised:** <today> by <you/skill/story>
   **Evidence:** file:line, story id, measurement or reviewer quote — required.
   **Workaround:** what was done for now.
   **Proposal:** the rule/fix you'd make, citing decision IDs it touches.
   ```
   A designer's message that isn't structured enough yet goes under **Raw notes** as one bullet,
   in their words.
4. **If you suppressed a check**, the suppression comment must cite the same ID
   (`// ds-quality-ignore-next-line <rule>: <reason> (GAP-NN)`).
5. **Don't edit `<content>/decisions/`.** Promotion happens through the `ds-learn` skill with a human.
6. Tell the user in one line: the ID you created and what it proposes.
