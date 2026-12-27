# Recipe: Select delivery address

`id: select-address` · `story: recipes-select-delivery-address--flow` · `source: packages/ui/src/recipes/SelectAddress.tsx`

**Job.** Before payment, confirm where the order goes. Most users pick a saved address in one tap;
some add a new one.

**Entry.** Cart CTA "Continue to select address". **Exit.** Same cart, address set, CTA "Proceed to pay".

## Flow — the sheet → page hand-off (the OVL-02 lesson)
```
Cart ──CTA──▶ Sheet: saved addresses (Radio, default pre-selected)
                ├── Deliver here ──▶ Cart (address set)
                └── Add new address ──▶ [sheet closes] ──▶ Page: address form ──Save──▶ Cart
                                                              └── back with input → Dialog "Discard?"
```
**Never** open the form as a second sheet over the first (OVL-02), and never put a 5-field form in a
sheet at all (OVL-04).

## Steps
| Step | Surface | Components | Decisions |
|---|---|---|---|
| Cart | page | `PageHeader usage="Cart"`, `ActionBar` | ACT-02, ACT-03 |
| Saved addresses | `Bottomsheet title subtitle` | `Radio` ×≤6, `Button` Fill + Ghost | OVL-01, FRM-04, FRM-05, ACT-01 |
| New address | page | `InputField` ×5, pincode first | OVL-04, FRM-01, FRM-08 |
| Validation | page | `InputField state="error"` on submit | FRM-02 |
| Discard? | `Dialog variant="image-2cta"` | safe action is Fill | OVL-11, ACT-05 |
| Selected | page | inline status "Arrives by 9 PM today at Home" | NAV-02, CPY-03, CPY-07 |

## When this recipe changes shape
- **> 6 saved addresses** → the sheet becomes a page with search (OVL-01 fails when list scrolls).
- **Single saved address** → skip the sheet; show it inline in the cart with "Change".
- **No saved address** → go straight to the form page.

## Anti-patterns agents produce for this flow
- ❌ Sheet-on-sheet for "Add new address" (OVL-02).
- ❌ Address form in a sheet with `height={600}` (OVL-04, OVL-10).
- ❌ Asking for city/state (FRM-01) — the pincode gives both.
- ❌ Back from the form silently discards typed fields (OVL-11).
- ❌ Two Fill buttons in the sheet ("Deliver here" + "Add new") (ACT-01).

## Component gaps
- **GAP-01** — `PageHeader usage="Dropdown"` shows a chevron after the subtitle.
- **GAP-06** — `InputField type="Field with CTA logo"` is the only CTA-less-looking text field; a
  plain text field (no trailing action) is missing.
