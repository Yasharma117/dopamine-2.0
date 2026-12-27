# Recipe: Apply coupon

`id: apply-coupon` · `story: recipes-apply-coupon--flow` · `source: packages/ui/src/recipes/ApplyCoupon.tsx`

**Job.** A user in the cart wants the best discount. Show what's available, what isn't and why,
apply it, and return them to the *same* cart with the savings visible.

**Entry.** `CouponWidget` row in the cart. **Exit.** Same cart, `CouponWidget state="Applied"`.

## Why a full page and not a sheet
This is the canonical OVL-01 failure: the coupon list scrolls (10–30 coupons), has a text field
(keyboard, OVL-04) and terms per coupon. All three push it to a page (OVL-05).

## Steps
| Step | Surface | Components | Decisions |
|---|---|---|---|
| Cart | page | `CouponWidget state="No Coupon"` in a `Tappable` (kit), bracketed by `Band`s | LAY-03, A11Y-01 |
| Coupons | page | `PageHeader usage="Dropdown"`, `InputField type="Field with CTA text" ctaLabel="APPLY"`, rows with `Button type="Ghost"` | OVL-05, COM-07 |
| Code fails | page | `InputField state="error"` + specific helper | FRM-02, FDB-06 |
| Applied | same cart | `CouponWidget state="Applied"` (its sample content is 1MGALL · ₹150 — copy must match, GAP-12), `SavingStrip` updated, `Snackbar Success` | NAV-02, COM-04, FDB-03 |

## Copy deck
| Slot | Copy |
|---|---|
| Expired code | SUMMER50 has expired. Try one of the coupons below. |
| Not applicable row | Add ₹1,260 more to use this |
| Success | 1MGALL applied. You save ₹150. |

## Anti-patterns agents produce for this flow
- ❌ Coupon list in a `Bottomsheet height={600}` (OVL-01, OVL-04, OVL-10).
- ❌ Hiding inapplicable coupons (COM-07) — users assume the code is broken.
- ❌ "Coupon not applicable" with no reason or gap (FDB-06).
- ❌ Navigating to a *new* cart after applying, so back returns to the coupons page (NAV-02).
- ❌ Savings repeated in the snackbar, the strip, each row and the action bar (COM-04).
- ❌ Two coral "Apply" buttons per row plus a coral field CTA (ACT-01) — rows use `Ghost`.

## Component gaps
- **GAP-03** `CouponWidget` (and `OrderStrip`) expose no click target or `onClick`; the recipe wraps
  it in kit `Tappable` (a reset native button) to stay accessible.
