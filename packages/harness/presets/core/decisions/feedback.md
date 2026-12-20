# Feedback & system states

Every screen has at least five states: **loading, empty, partial, error, ideal**. Designing only the
ideal state is the single most common gap in generated UI. A recipe is not done until every step
lists all five (see `guidelines/recipes/`).

---

## FDB-01 · Design the five states for every data-driven view
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** For every view that loads data, specify: loading (skeleton or in-place progress), empty
(why + next action), partial (some data failed), error (what happened + recovery), ideal.

**✅ Do** — Search results: loading skeleton rows → "No results for 'dolo 6500'. Did you mean
Dolo 650?" with a suggestion chip → results.
**❌ Don't** — a blank white list while fetching, and the same blank list when nothing matched.

---

## FDB-02 · Errors live next to their cause
`severity: warn` · `status: proposed` · `source: preset:core@0` · `check: ux/snackbar-error-no-action` · `reviewer: ux`

**Rule.** Pick the error surface by **where the fix is**:

| Cause | Surface |
|---|---|
| A field's value | that field's `helperText` + `state="error"` |
| A section's data failed | inline card in that section with "Retry" |
| The whole page failed | page-level empty state with "Retry" |
| A background action failed | `{{role.toast}} type="Error"` with `action="Retry"` |
| A blocking condition (session expired) | `{{role.dialog}}` |

**❌ Don't** — wrong OTP shown as a red snackbar at the bottom while the OTP cells look fine.

---

## FDB-03 · Success should be quiet
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** Confirm success with the lightest touch that is still noticed: state change in place
(Stepper shows 1, CouponWidget shows "Applied"), optionally a `{{role.toast}} type="Success"`. No dialogs,
no confetti for routine actions. Reserve celebration for genuinely rare milestones (first order).

---

## FDB-04 · Loading keeps the layout still
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: layout`

**Rule.** Loading placeholders occupy the same box as the content they replace, so nothing jumps
when data arrives. Use in-place `{{role.button}} loading` for actions (ACT-06).

**❌ Don't** — a centered spinner that is replaced by a 900px list, shoving the CTA down.

---

## FDB-05 · Empty states explain and offer one next step
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: copy`

**Rule.** An empty state has: what's empty (plain words), why (if known), and **one** action.

| ✅ Do | ❌ Don't |
|---|---|
| "Your cart is empty. Medicines you add will appear here." + "Browse medicines" | "No data" |
| "No lab reports yet. Book a test to see results here." + "Book a test" | "Oops! Nothing here!" |

---

## FDB-06 · Never blame the user; tell them how to fix it
`severity: warn` · `status: proposed` · `source: preset:core@0` · `check: copy/blame` · `reviewer: copy`

**Rule.** Error copy states what happened and the fix. No "invalid", no "wrong", no "Oops".

| ✅ Do | ❌ Don't |
|---|---|
| "That code didn't match. Check the SMS and try again." | "Invalid OTP" |
| "Enter a 6-digit pincode" | "Wrong pincode!" |
| "This coupon needs a minimum order of {{currencySymbol}}499. Add {{currencySymbol}}120 more." | "Coupon not applicable" |

---

## FDB-07 · Offline and timeout are first-class states
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** Each recipe step defines what happens with no network: keep entered data, show a
`{{role.toast}} type="Error" message="You're offline" action="Retry"`, and never clear the form.

---

## FDB-08 · Health-critical information is never transient
`severity: error` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** Anything about medicine safety, prescription status, dosage, or test preparation
("Fast for 10 hours") is shown inline and persistently — never only in a snackbar or tooltip that
disappears.
