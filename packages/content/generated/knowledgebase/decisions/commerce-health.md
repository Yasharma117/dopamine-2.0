# Commerce & health

Domain rules for pharmacy, labs and consults. These encode business, regulatory and trust
constraints that generic UI knowledge gets wrong.

---

## COM-01 · Price block: selling price first, MRP struck, discount as a percentage
`severity: warn` · `reviewer: ux`

**Rule.** Show `₹price` (bold) · `~~MRP ₹x~~` · `y% off` in that order, using `AddToCartPill`'s
`price` / `mrp` / `discount` props. Never show a discount without the MRP it's computed from.

---

## COM-02 · Prescription requirement is announced before checkout, not at payment
`severity: error` · `reviewer: ux`

**Rule.** An Rx item shows "Prescription required" on the product, in the cart row
(`OrderStrip type="Pharma Rx"`), and the cart prompts for upload **before** the address/pay step.
Discovering it at payment is the #1 source of abandoned Rx orders.

---

## COM-03 · One upsell per screen, never in the way of the primary task
`severity: warn` · `reviewer: ux`

**Rule.** A screen may carry one promotional unit (`CarePlanCard`, `EventBanner`, `Offer` banner).
It sits *after* the user's core content (the order), never between the user and their CTA, and is
never pre-selected (FRM-05).

**❌ Don't** — Care Plan card + payday banner + coupon nudge stacked above the cart items.

---

## COM-04 · Savings are shown once, as a total, near the decision
`severity: warn` · `reviewer: ux`

**Rule.** Show `SavingStrip` at the top of the cart and the breakdown in `AmountWidget`. Don't
repeat "You save ₹x" on every row and in a toast and in the action bar.

---

## COM-05 · Out-of-stock is a state, not a removal
`severity: warn` · `reviewer: ux`

**Rule.** Keep unavailable items visible with `Stepper outOfStock` and offer the alternative
(`Product alternative`). Silently dropping them from a list breaks reorder trust.

---

## COM-06 · Lab tests state preparation and report time up front
`severity: warn` · `reviewer: copy`

**Rule.** Every lab test card shows sample type, preparation (fasting), and report turnaround before
booking (`OrderStrip type="Labs Rapid Report"` for < 12h). These are health-critical (FDB-08).

---

## COM-07 · Coupons: show why one doesn't apply, and how to make it apply
`severity: warn` · `reviewer: copy`

**Rule.** Inapplicable coupons stay in the list, greyed, with the exact gap: "Add ₹120 more to use
this". Use `CouponWidget state="Not Applicable"` in the cart. Hiding them makes users think the
coupon is broken.

---

## COM-08 · Patient identity is explicit for anything medical
`severity: error` · `reviewer: ux`

**Rule.** Lab bookings, consultations and prescriptions show **who** they're for ("For: Riya, 34F")
with a way to change it, before the user commits. Family accounts make the wrong-patient error easy.
