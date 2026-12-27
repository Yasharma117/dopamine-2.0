# Accessibility

DS components ship accessible. Compositions break that by wrapping, hiding or re-implementing
them. These rules cover the composition layer; Storybook's axe run
enforces the rendered output.

---

## A11Y-01 · Use DS controls instead of clickable divs
`severity: error` · `status: proposed` · `source: preset:core@0` · `check: a11y/clickable-div` · `reviewer: a11y`

**Rule.** Anything clickable is a `{{role.button}}`, a DS control, or a native `<button>`/`<a>`. A `<div
onClick>` has no role, no keyboard activation and no focus.

---

## A11Y-02 · Every image has alt text; decorative ones have `alt=""`
`severity: error` · `status: proposed` · `source: preset:core@0` · `check: a11y/img-alt` · `reviewer: a11y`

**Rule.** Every `<img>` has `alt`. Informative images say what they show in the context of the
screen ("Dolo 650 strip of 15 tablets"); decorative images (illustrations next to a text heading,
background art) get `alt=""` so screen readers skip them.

**Fails when** the alt repeats the adjacent text ("Image of Dolo 650" next to the title "Dolo 650"),
says "image"/"photo", or is a filename.

**✅ Do**
```tsx
<img src={pack} alt="Strip of 15 tablets" />
<img src={illustration} alt="" />  {/* the heading next to it says it all */}
```
**❌ Don't**
```tsx
<img src={pack} />
<img src={pack} alt="product-image-1.png" />
```
**Why.** Product and prescription images carry dosage and pack information; without alt that
information is invisible to screen-reader users, and an unlabelled image is read out as its URL.

---

## A11Y-03 · Icon-only actions have an accessible name
`severity: error` · `status: proposed` · `source: preset:core@0` · `check: a11y/icon-button-name` · `reviewer: a11y`

**Rule.** A button with only an icon needs `aria-label` ("Remove Dolo 650 from cart"), naming the
object, not the icon ("Delete icon").

---

## A11Y-04 · State changes are announced
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: a11y`

**Rule.** Cart count, applied coupon, and form errors must be perceivable without sight:
`{{role.toast}}` and `Stepper` already use live regions; hand-composed status text needs
`role="status"` or `aria-live="polite"`.

---

## A11Y-05 · Colour is never the only signal
`severity: error` · `status: proposed` · `source: preset:core@0` · `reviewer: a11y`

**Rule.** Errors have text, selected chips have a check or weight change, savings have a label.
Green-vs-red alone fails ~8% of men.

---

## A11Y-06 · Overlays manage focus
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: a11y`

**Rule.** Opening a sheet/dialog moves focus into it; closing returns focus to the trigger. Only the
top overlay is reachable (another reason for OVL-02).
