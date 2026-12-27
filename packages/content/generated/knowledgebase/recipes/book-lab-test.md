# Recipe: Book lab test

`id: book-lab-test` · `story: recipes-book-lab-test--flow` · `source: packages/ui/src/recipes/BookLabTest.tsx`

**Job.** Schedule a home sample collection: confirm who it's for, see the preparation, pick a date and
slot, book.

**Entry.** Test added from Labs. **Exit.** Booking confirmation (next recipe: payment).

## Steps
| Step | Surface | Components | Decisions |
|---|---|---|---|
| Overview | page | `OrderStrip type="Labs Rapid Report"`, fasting line inline | COM-06, FDB-08 |
| Patient | inline row + `Bottomsheet` with `Radio` | "Self" pre-selected | COM-08, FRM-05, OVL-01 |
| Date | `HorizontalTabs type="highlighted"` | label + date subtext | NAV-04, CPY-07 |
| Slot | `SuggestionChip size="small"`, `state="selected"` | full slots `disable` | FRM-04, A11Y-05 |
| CTA | `ActionBar billing` explains disabled state | "Book for tomorrow, 9–10 AM" | ACT-03, ACT-04 |
| Day full | inline message + "See tomorrow's slots" | — | FDB-05 |

## Anti-patterns agents produce for this flow
- ❌ Patient defaults silently to the account holder with no visible "Test for" row (COM-08).
- ❌ Fasting info in a tooltip or on the confirmation page (FDB-08, COM-06).
- ❌ Slots as a `Radio` list of 12 rows (FRM-04 — short labels → chips).
- ❌ A grey "Book test" with no explanation (ACT-04).
- ❌ Date picker as a calendar `Dialog` for a 3-day window (OVL-06).
- ❌ Fully booked days shown with every chip disabled and no message (FDB-05).
