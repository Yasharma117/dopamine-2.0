---
name: ds-grow
description: Grow the this design system design system the governed way — add a component, pattern, recipe or decision rule so it arrives documented, storied, checked and reviewable. Use when someone says "add a component", "we need a new pattern", "write a recipe for <flow>", "make this a rule", or when a screen needed something the system doesn't have yet.
---

> **First:** run `npx ds-harness context`. It prints this project's design system: package, component roles, content paths (`<content>`, `<components>`, …), house knowledge and the exact commands. Every `<placeholder>` below refers to it.

# Growing this design system

A design system rots when things land through side doors: a component with no doc, a pattern that
lives in one screen, a rule in someone's head. Every addition goes through one of four doors, and
each door leaves the same trail: **source → doc → story → rule/recipe link → gate → doctor**.

Start with `npx ds-harness context` to see what already exists. Search before adding; the best new
component is the one you didn't need.

## Door 1 — a component
Only when no existing component (or composition of them) can do the job, and the need recurs.
1. `npx ds-harness add component <Name>` → doc at `<component docs>` + a story stub.
2. Write `<components>/<Name>.tsx` with typed props; literal unions for variants (they become the
   checker's allowed values). Export it from the barrel.
3. Fill the doc's **Use when / Don't use when / Accessibility**. "Don't use when" names the
   component to use instead; that line is what stops the next agent from misusing it.
4. If it plays a role (sheet, toast, primary button…), map it in `harness.config.mjs` → `roles`.
5. Story with every variant and state. Gate it.

## Door 2 — a pattern
A reusable arrangement of components (a cart summary, an address card list) used by 2+ screens.
1. `npx ds-harness add pattern <Name>` → a composition stub + story.
2. Compose from `the DS package` only. Gate it.
3. Mention it in the recipes that use it.

## Door 3 — a recipe
An end-to-end job (log in, pay, book, return). Copy the closest recipe's structure.
1. `npx ds-harness add recipe <slug> "<title>"`.
2. Fill **Job · Steps (surface per step, with decision IDs) · State matrix · Copy deck ·
   Anti-patterns agents produce**. Anti-patterns are the most valuable section: write down what an
   agent got wrong when it built this flow without the recipe.
3. Build the storyboard story (every step side by side) and the interactive flow story. Gate both.

## Door 4 — a decision rule
When a judgement call keeps coming up, or a reviewer's `rule_feedback` points at a gap.
1. `npx ds-harness add decision <area> "<title>"` → next ID, `status: proposed`.
2. Write **Rule · Use when · Fails when → use X instead · ✅ Do · ❌ Don't · Why**. Real code in
   both pairs, using real components.
3. If it is mechanically decidable, say so in the inbox: a check can enforce it (`check:` meta).
4. A human flips `status: proposed` → `active` (the `ds-learn` skill does this with them).

## Done means
`npx ds-harness doctor` shows the new thing as documented, storied and linked, and the gate passes.
