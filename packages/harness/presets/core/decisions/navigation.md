# Navigation & wayfinding

---

## NAV-01 · Pick the {{role.header}} by where the user is in the app
`severity: warn` · `status: proposed` · `source: preset:core@0` · `check: api/invalid-value` · `reviewer: ux`

**Rule.** The header variant follows the screen's place in the app, so users always know where they are and what back does.

| Screen | `{{role.header}} usage` |
|---|---|
| Homepage | `Floating` or `Location` (location is the context for everything below) |
| Cart / PDP (has a cart affordance) | `Cart` |
| Any pushed page (coupons, address form, OTP) | `Dropdown` with `heading` + `onBack` |
| Health records hub | `HIH` |
| Family switcher | `FamilyHub` |

**❌ Don't** — use `Location` on a pushed form page; it implies the user can change delivery
location from there.

---

## NAV-02 · Every pushed page has a back, and back is predictable
`severity: error` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** Back returns to exactly where the user came from, with scroll position and input intact.
After a completed sub-task (coupon applied, address added), **return** to the origin — don't push a
new copy of it.

**❌ Don't** — Cart → Coupons → apply → *navigate to a new Cart* → back goes to Coupons again.

---

## NAV-03 · Bottom navigation is for top-level destinations only
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** `Navigation` appears on top-level hubs (Home, Labs, Pharmacy, For you). Hide it on pushed
pages, checkout, and any task flow; a task flow should only have back and its primary action.

---

## NAV-04 · Horizontal tabs switch views of one thing; vertical tabs browse a category tree
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** `HorizontalTabs` for 2–5 peer views of the same content (Overview / Ingredients / Reviews;
dates in a slot picker). `VerticalTabs` for a left rail of categories with a scrolling grid
(Pharmacy categories).

**Fails when** — more than 5 horizontal tabs with long labels → they scroll off and become
undiscoverable; use `VerticalTabs` or chips.

---

## NAV-05 · Don't trap users in a flow
`severity: error` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** Every step of a flow offers a way out (back or close) that leaves no half-applied state
behind. Payment and OTP steps included.

---

## NAV-06 · Deep links land on a page that can stand alone
`severity: info` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** Any screen reachable from a notification or link must render without prior steps' state
(fetch what it needs). This is another reason multi-step tasks belong on pages (OVL-03).
