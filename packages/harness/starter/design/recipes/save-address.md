# Recipe: Save a delivery address

`id: save-address` · `story: screens-save-address--default` · `source: src/screens/SaveAddress.tsx`

**Job.** A shopper at checkout needs their order to reach them. They know their address; they don't
know our validation rules. Done = the address is saved and they are back at checkout with it selected.

**Entry.** "Add address" on checkout, or "Deliver to" when no address exists. **Exit.** Checkout,
new address selected, a toast confirming it.

## Steps
| # | Step | Surface | Why this surface | Decisions |
|---|---|---|---|---|
| 1 | Choose an address (returning user) | Sheet | Short contextual choice, the cart stays in view | OVL-01 |
| 2 | Add a new address | page | Keyboard for several fields; never a sheet on a sheet | OVL-04, OVL-02 |
| 3 | Confirm | Toast on checkout | Success is quiet; no dialog | OVL-07, FDB-03 |

## State matrix
| Step | Loading | Empty | Error | Offline | Success |
|---|---|---|---|---|---|
| 1 | Skeleton rows, sheet height fixed | Skip to step 2 | Inline retry in the sheet | Cached addresses, "Add address" disabled with a reason | Sheet closes, address shown on checkout |
| 2 | Button shows progress, fields stay editable | — | On the field: "Enter a 6-digit PIN code" | Toast "You're offline. We'll save when you reconnect." with Retry | Back to checkout |
| 3 | — | — | — | — | Toast "Address saved" |

## Copy deck
| Where | Copy | Notes |
|---|---|---|
| Primary CTA, step 2 | Save address | names the outcome (ACT-03) |
| PIN error | Enter a 6-digit PIN code | says how to fix it (FDB-02) |
| Success | Address saved | states the fact, no exclamation (CPY-04) |
| Sheet title, step 1 | Deliver to | short, sentence case (CPY-01) |

## Anti-patterns agents produce for this flow
- The new-address form inside the address sheet: keyboard plus several fields in a sheet (OVL-04), and a sheet opened from a sheet (OVL-02).
- A "Success!" dialog after saving (OVL-06): use the toast.
- A generic "Invalid input" banner at the top of the form instead of an error on the PIN field (FDB-02).
- "Continue" as the CTA (ACT-03).

## Component gaps
- None yet.
