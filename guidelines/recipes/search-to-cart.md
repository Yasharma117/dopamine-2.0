# Recipe: Search to cart

`id: search-to-cart` · `story: recipes-search-to-cart--flow` · `source: packages/ui/src/recipes/SearchToCart.tsx`

**Job.** A user knows what they want ("dolo 650"). Get them from typing to a filled cart in three
taps, without leaving the results list.

**Entry.** Search bar on any hub. **Exit.** Cart, via the snackbar's "View cart", or continued browsing.

## Flow
```
Search (typing) → suggestions ──tap──▶ results (skeleton → list) ──ADD──▶ Stepper 1 + snackbar ──View cart──▶ Cart
                                         └─ zero results → empty state with "did you mean" chip
```

## Steps
| Step | Surface | Components | Decisions |
|---|---|---|---|
| Typing | page | `SearchBar state="typing"`, `SuggestionChip size="small"`, `ListRow` (kit) | FRM-04, LAY-03 |
| Loading | page | `Skeleton` (kit), same row height as results | FDB-04 |
| Results | page | rows: name, pack, price, `Tag` Rx, `Stepper type="Outline"` | COM-02, COM-05, ACT-07 |
| Added | page + `Snackbar` | Stepper shows 1, snackbar "1 item in cart · View cart" | OVL-07, FDB-03 |
| No results | page | `EmptyState` (kit) + one `SuggestionChip` | FDB-05, CPY-03 |
| Cart | page | `PageHeader usage="Cart"` | NAV-01, NAV-02 |

## State matrix
| State | Treatment |
|---|---|
| Loading | 4 skeleton rows at the real row height |
| Empty | "No results for “dolo 6500”" + closest-match chip |
| Partial | out-of-stock rows stay, Stepper `outOfStock` |
| Error | inline "Couldn't load results" + Retry in the list area |
| Ideal | result list, count line on top |

## Anti-patterns agents produce for this flow
- ❌ "Add to cart" that stays a button after tapping (ACT-07) — user can't see or undo the quantity.
- ❌ A `Dialog` "Added to cart!" per add (OVL-06) — blocks rapid multi-add.
- ❌ Removing out-of-stock items from results (COM-05) — the user's known brand "vanishes".
- ❌ Spinner centred in a blank page, then the list pops in (FDB-04).
- ❌ A snackbar per add stacking up (OVL-08) — replace the one snackbar's message with the count.

## Component gaps
- **GAP-04** `Stepper`'s add button is announced as "ADD" with no item name; four rows read
  identically to a screen reader. Needs an `itemLabel` prop ("Add Dolo 650 Tablet").
- **GAP-05** No search-result row component; rows are composed from kit + `Stepper` + `Tag`.
