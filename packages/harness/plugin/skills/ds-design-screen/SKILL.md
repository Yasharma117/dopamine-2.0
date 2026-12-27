---
name: ds-design-screen
description: Design and build a this design system (this product) screen or end-to-end flow the way a product designer would — job first, nearest recipe as reference, surface decisions per step, full state matrix, copy deck, then composition from the DS package, a story, and the quality gate. Use for any request to design, prototype, mock up or build a screen/flow/journey with the design system.
---

> **First:** run `npx ds-harness context`. It prints this project's design system: package, component roles, content paths (`<content>`, `<components>`, …), house knowledge and the exact commands. Every `<placeholder>` below refers to it.

# Design a screen like a designer, not a component picker

Agents that jump straight to JSX produce screens that render and still fail users: a form in a
sheet, a success dialog, no offline state, "Submit". This skill puts the design work first.

## 1. Frame the job (write it down, 5 lines max)
- **Job:** "When ___, I want to ___, so I can ___."
- **Entry:** where the user comes from (and what context they carry).
- **Exit:** where they land on success, and on abandon.
- **Constraints:** money? identity? regulated content? time-bound (OTP, slots)?
   - House knowledge: the `knowledge.constraints` lines in `npx ds-harness context`.

## 2. Start from the nearest recipe — never from a blank file
`<content>/recipes/README.md` lists them (login-otp, search-to-cart, apply-coupon, select-address,
upload-prescription, book-lab-test). Open the closest one **and its storyboard** in Storybook
(Recipes → <name> → Storyboard). Reuse its step structure, kit primitives
(`the shared layout helpers`) and copy voice. Note what is different about this job.
Nothing close? Say so — that's a recipe gap for the inbox.

## 3. Decide the surface for every step
Fill this table before any code. Each row cites the decision that justifies it.

| Step | Surface (page / sheet / dialog / inline) | Why (decision ID) | Primary CTA (outcome) |
|---|---|---|---|

Rules of thumb (full rules in `<content>/decisions/overlays.md`): sheet = short contextual choice
that returns to the same place (OVL-01); page = keyboard, search, scroll or multiple steps
(OVL-03/04/05); dialog = blocking decision only, never success (OVL-06); never a sheet on a sheet
(OVL-02); success is quiet (FDB-03).

## 4. State matrix — every step, every state
loading · empty · error (validation / network / server) · offline · partial · success ·
returning user. Mark each N/A with a reason, or design it. (FDB-01, FDB-07)

## 5. Copy deck — before layout
Every string on every step: titles, CTAs, helper text, errors, empty states, snackbars. Sentence
case, ₹ without space, numbers over adjectives, CTA = outcome, errors say what to do (CPY-*,
ACT-03, FDB-06). Watch DS default copy that leaks (components that render placeholder copy when a prop is omitted — the checker lists them).

## 6. Compose
- Get each component's contract first: MCP `get_component_docs "<Name>"` (or
  `the registry`). Only documented props and literal union values.
- Import from `the DS package`; tokens for every colour/space/radius; the recipe kit for layout.
- Known DS gaps and their sanctioned workarounds are in each recipe's "Component gaps" section and
  `<content>/feedback/INBOX.md`. Cite the GAP id in a comment when you use one.
- Model the flow as one `step` state with an exported `*_STEPS` list and an `initialStep` prop, so
  every state is reachable from a story (see any recipe component).

## 7. Make it reviewable
- A story with a `Flow` (interactive, play function walking the happy path) and a `Storyboard`
  (every step side by side). For quick screens: `<screens>/<id>.tsx` renders at
  `http://localhost:5173/#/render/screens/<id>`.
- Run the **`ds-quality-gate`** skill. Not done until it passes.

## 8. Hand-off note to the user (short)
The step table, which recipe you started from and what you changed, the gate verdict, and any
open DS gaps you hit. If you had to make a judgement call the rules don't cover, run
the `ds-feedback` skill so the next agent doesn't have to guess.
