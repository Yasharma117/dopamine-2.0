# Accessibility

DS components ship accessible. Compositions break that by wrapping, hiding or re-implementing
them. These rules cover the composition layer; Storybook's axe run (`npm run test:storybook`)
enforces the rendered output.

---

## A11Y-01 · Use DS controls instead of clickable divs
`severity: error` · `check: a11y/clickable-div` · `reviewer: a11y`

**Rule.** Anything clickable is a `Button`, a DS control, or a native `<button>`/`<a>`. A `<div
onClick>` has no role, no keyboard activation and no focus.

---

## A11Y-02 · Every image has alt text; decorative ones have `alt=""`
`severity: error` · `check: a11y/img-alt` · `reviewer: a11y`

---

## A11Y-03 · Icon-only actions have an accessible name
`severity: error` · `check: a11y/icon-button-name` · `reviewer: a11y`

**Rule.** A button with only an icon needs `aria-label` ("Remove Dolo 650 from cart"), naming the
object, not the icon ("Delete icon").

---

## A11Y-04 · State changes are announced
`severity: warn` · `reviewer: a11y`

**Rule.** Cart count, applied coupon, and form errors must be perceivable without sight:
`Snackbar` and `Stepper` already use live regions; hand-composed status text needs
`role="status"` or `aria-live="polite"`.

---

## A11Y-05 · Colour is never the only signal
`severity: error` · `reviewer: a11y`

**Rule.** Errors have text, selected chips have a check or weight change, savings have a label.
Green-vs-red alone fails ~8% of men.

---

## A11Y-06 · Overlays manage focus
`severity: warn` · `reviewer: a11y`

**Rule.** Opening a sheet/dialog moves focus into it; closing returns focus to the trigger. Only the
top overlay is reachable (another reason for OVL-02).
