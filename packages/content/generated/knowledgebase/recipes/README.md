# Recipes

End-to-end product workflows, composed only from Dopamine2.0 components plus the layout kit
(`packages/ui/src/recipes/kit.tsx`). A recipe answers what a component page can't: **which surface,
in which order, in which states, with which copy, and why.**

| Recipe | Job | Key lesson |
|---|---|---|
| [login-otp](login-otp.md) | Verify identity, return to origin | Multi-step → pages, errors on the field |
| [search-to-cart](search-to-cart.md) | Typed intent → filled cart | Add becomes Stepper; snackbar receipt |
| [apply-coupon](apply-coupon.md) | Best discount, same cart | Scrolling list + keyboard → page, not sheet |
| [select-address](select-address.md) | Where the order goes | Sheet → page hand-off, never sheet-on-sheet |
| [upload-prescription](upload-prescription.md) | Rx gate before payment | Health status persists inline |
| [book-lab-test](book-lab-test.md) | Who, when, how to prepare | Patient identity explicit; disabled CTA explains |

## Anatomy of a recipe (the contract)
Every recipe doc has: **Job**, **Entry/Exit**, **Flow** map, **Steps** table (surface · components ·
decisions), **State matrix** where data loads, **Copy deck**, **Anti-patterns agents produce**, and
**Component gaps**. Every recipe component has: a `*_STEPS` list, an `initialStep` prop, a `Flow`
story whose play function walks the happy path, and a `Storyboard` story.

## Adding a recipe
1. Write `guidelines/recipes/<id>.md` with the sections above. Cite decision IDs, don't restate them.
2. Build `packages/ui/src/recipes/<Name>.tsx` from DS components + kit only.
3. Add `<Name>.stories.tsx` (copy an existing one — Flow + Storyboard).
4. Run the quality gate (`/ds-quality-gate`) — it must pass with no errors.
5. `npm run generate:registry` publishes it to the MCP (`list_recipes`, `get_recipe`, `preview_recipe`).
