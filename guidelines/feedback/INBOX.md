# Feedback inbox

Everything the system learns starts here. Humans write here; agents write here (via `/ds-feedback`
and the quality gate's escalation step). Nothing here is a rule yet: `/ds-learn` promotes entries
into `guidelines/decisions/`, eval fixtures, checker rules or recipes, and records that in
[LEDGER.md](LEDGER.md).

## Raw notes
<!-- Designers: write here in any form, one bullet per thought. No IDs or format needed.
     "/ds-learn" turns each bullet into a structured entry below and clears it from here.
     e.g. - Coupon sheet should show the best coupon first, not alphabetical -->

---

## Entry format
```
### <ID> · <one-line problem statement>
**kind:** ds-gap | rule-change | new-rule | false-positive | judgement-call | recipe-gap · **status:** open | triaged | promoted | wontfix | fixed · **raised:** YYYY-MM-DD by <who/what>
**Evidence:** where it was seen (file:line, story id, measurement, reviewer finding).
**Workaround:** what screens do today (if any).
**Proposal:** the rule / fix / recipe change you'd make.
```
IDs: `GAP-NN` for design-system component gaps (they're cited in code comments, so never reuse),
`FB-NN` for everything else.

---

## Design-system gaps

### GAP-01 · PageHeader `Dropdown` always renders the subtitle chevron
**kind:** ds-gap · **status:** open · **raised:** 2026-12-17 by recipes/select-address
**Evidence:** `PageHeader usage="Cart"` shows a dropdown chevron even when the location isn't changeable (e.g. during checkout).
**Workaround:** none; recipes accept the chevron.
**Proposal:** `locationChangeable?: boolean` (default true) that hides the chevron and the button role.

### GAP-02 · InputField is uncontrolled — screens can't read or reset the value
**kind:** ds-gap · **status:** open · **raised:** 2026-12-17 by recipes/login-otp
**Evidence:** `defaultValue` only, no `value`/`onValueChange`. OTP digits come in through `digits` but typed input can't be observed.
**Workaround:** keep state in the screen, re-mount with `key` to reset (LoginOtp, SelectAddress).
**Proposal:** controlled API: `value` + `onValueChange(value)`; OTP: `onComplete(code)`.

### GAP-03 · CouponWidget and OrderStrip have no click target
**kind:** ds-gap · **status:** open · **raised:** 2026-12-17 by recipes/apply-coupon
**Evidence:** both render as static blocks; the coupon row is the entry to the coupon sheet.
**Workaround:** kit `Tappable` (a reset `<button>`, suppressed `ux/raw-control` with this ID).
**Proposal:** `onClick` + rendered as a button with an accessible name.

### GAP-04 · Stepper "ADD" has no item context for assistive tech
**kind:** ds-gap · **status:** open · **raised:** 2026-12-17 by recipes/search-to-cart
**Evidence:** five results → five identical "ADD" buttons in the accessibility tree.
**Workaround:** none possible from outside.
**Proposal:** `itemName` prop → `aria-label="Add Dolo 650 to cart"`, `"Increase Dolo 650 quantity"`.

### GAP-05 · No list-row / result-row component
**kind:** ds-gap · **status:** open · **raised:** 2026-12-17 by recipes/search-to-cart, select-address
**Evidence:** search results, address lists and settings rows are hand-built in every recipe.
**Workaround:** kit `ListRow` (suppressed `ux/raw-control` with this ID).
**Proposal:** `ListItem` with leading/trailing slots, title/meta, chevron, selected and disabled states.

### GAP-06 · No plain single-line text field
**kind:** ds-gap · **status:** open · **raised:** 2026-12-17 by recipes/select-address
**Evidence:** InputField variants are tuned for phone/OTP/coupon; an address line has no clean variant.
**Workaround:** closest InputField variant, `helperText=""`.
**Proposal:** `type="Text"` with label, helper, error and `inputMode`/`autoComplete` passthrough (FRM-07).

### GAP-07 · 6-digit OTP is 344px wide — wider than the 328px content box
**kind:** ds-gap · **status:** open · **raised:** 2026-12-17 by recipes/login-otp · confirmed by `ds:measure` (LAY-07)
**Evidence:** 6 × 44px cells + 5 × 16px gaps = 344px; at 360px it runs 16px into the right margin.
**Workaround:** wrapper with 8px negative margins and `data-ds-bleed="GAP-07 …"`.
**Proposal:** cells flex to fit (`gap: var(--space-8)` at 6 digits), never wider than the container.

### GAP-08 · SuggestionChip state names are inverted
**kind:** ds-gap · **status:** open · **raised:** 2026-12-17 by recipes/search-to-cart
**Evidence:** `state="Default"` renders dark-filled (looks selected); `state="Primary"` renders light.
**Workaround:** recipes use `state="Primary"` for unselected chips with a comment.
**Proposal:** rename to `selected: boolean`; keep the old names as deprecated aliases for one release.

### GAP-09 · Radio and Checkbox have no visible label
**kind:** ds-gap · **status:** open · **raised:** 2026-12-17 by recipes/select-address, book-lab-test
**Evidence:** `label` is only used as `aria-label`; the tap target is the 24px control (ACT-09, FRM-06).
**Workaround:** kit `Choice` — a `<label>` row that makes the whole row the target.
**Proposal:** visible `label` + optional `description`, whole row clickable.

### GAP-10 · Overlays don't sit above page content
**kind:** ds-gap · **status:** open · **raised:** 2026-12-17 by recipes/select-address
**Evidence:** Bottomsheet/Dialog are `position: absolute` with no z-index; InputField labels (`z-index: 2`) bleed through the scrim.
**Workaround:** kit `Phone` renders overlays in a `z-index: 10` layer.
**Proposal:** overlays render in a portal/top layer with an overlay z-index token.

### GAP-11 · Dialog image variants ship a grey placeholder; no 2-CTA variant without an image
**kind:** ds-gap · **status:** open · **raised:** 2026-12-17 by recipes/select-address (discard confirm)
**Evidence:** `#d9d9d9` box renders when no image is passed.
**Workaround:** use the 2-CTA image variant and accept the placeholder in prototypes.
**Proposal:** `variant="2cta"` without media; image optional on all variants.

### GAP-12 · Cart widgets render fixed sample content
**kind:** ds-gap · **status:** open · **raised:** 2026-12-17 by recipes/apply-coupon, select-address
**Evidence:** CouponWidget, OrderStrip and AmountWidget print hard-coded amounts/codes; recipes had to align their copy (1MGALL, ₹150) to the component.
**Workaround:** align screen copy to the fixed content; AmountWidget `Collapsed`.
**Proposal:** data props for every number and code shown.

### GAP-13 · Snackbar's default leading icon is a "?" glyph
**kind:** ds-gap · **status:** open · **raised:** 2026-12-17 by recipes/search-to-cart
**Evidence:** a success receipt shows a question mark unless `leadingIcon={false}`.
**Workaround:** `leadingIcon={false}` or pass the right icon.
**Proposal:** icon follows `type` (success ✓, error !, info i); no default glyph.

### GAP-14 · Bottomsheet and Dialog have no accessible name
**kind:** ds-gap · **status:** open · **raised:** 2026-12-17 by Storybook axe (`aria-dialog-name`)
**Evidence:** the component stories for Bottomsheet and Dialog fail axe.
**Workaround:** every recipe passes `aria-label={title}`.
**Proposal:** `aria-labelledby` the rendered title by default.

### GAP-15 · InputField label isn't associated with its input
**kind:** ds-gap · **status:** open · **raised:** 2026-12-17 by Storybook axe (`label`)
**Evidence:** label renders as a `<span>`; InputField's own stories fail axe `label`.
**Workaround:** stories that render InputField disable axe `label` with a GAP-15 comment.
**Proposal:** `<label htmlFor>` with a generated id.

### GAP-16 · Several DS controls have hit areas under 44×44
**kind:** ds-gap · **status:** open · **raised:** 2026-12-20 by `ds:measure` (ACT-09)
**Evidence:** PageHeader icon buttons 40×40 · SuggestionChip 28px tall · Snackbar close 20×16 and action 17px tall · InputField inline actions (Clear, APPLY, DETECT) 20px tall · Stepper ± 19×20 · Search back/clear 36×36 · Radio 24×24.
**Workaround:** none from outside; the measurer reports these once per run as "DS component" debt.
**Proposal:** extend hit areas with padding or `::before` insets without changing the visual size.

### GAP-17 · Components ship placeholder copy as defaults
**kind:** ds-gap · **status:** open · **raised:** 2026-12-17 by the checker (`copy/placeholder`)
**Evidence:** Stepper `helperText` = "Customise", PageHeader `heading`/`subtitle` = "Heading"/"subtitle", Dialog sample heading.
**Workaround:** the checker's DEFAULT_COPY_TRAPS table forces screens to set them.
**Proposal:** no copy defaults; required props or empty.

### GAP-18 · Stepper ships without its ADD / − / + glyphs
**kind:** ds-gap · **status:** open — **release blocker for consumers** · **raised:** 2026-12-20 by the playground (starter app) and the Search-to-cart recipe
**Evidence:** `Stepper` has no default `addIcon`/`decrementIcon`/`incrementIcon`; without them the buttons render empty. Its own stories pass six `/assets/dopamine/stepper-*.svg` icons, and those SVGs are *not* in the package's inline icon set (`generated/icon-data.ts`), so a consuming app can't render the glyphs unless it hosts the DS repo's `public/assets/dopamine/`. The install guide says no asset hosting is needed, which is untrue for Stepper.
**Workaround:** recipe kit `stepperIcons` (`packages/ui/src/recipes/kit.tsx`); the starter app passes the icons and tells you to copy the SVGs.
**Proposal:** add the stepper SVGs to `scripts/generate-icon-data.mjs` and default every icon prop inside `Stepper` (same pattern as `DsIcon`). Then delete the workaround.

## Rules and judgement calls

### FB-01 · Pre-existing component stories fail axe (18 of 109 Storybook tests)
**kind:** ds-gap · **status:** open · **raised:** 2026-12-17 by `vitest --project=storybook`
**Evidence:** Bottomsheet, Dialog (aria-dialog-name → GAP-14); InputField, PackOfMultiples, QuantitySelector (label → GAP-15); ProductLabel (aria-progressbar-name); SwipeIndicator, patterns/ProductDetail (scrollable-region-focusable); SuggestionChip (asset src assertion). All recipe and decision stories pass.
**Proposal:** fix at the component; do not disable rules in component stories.

### FB-02 · Is truncating the delivery address in the header acceptable?
**kind:** rule-change · **status:** open · **raised:** 2026-12-20 by `ds:measure` (CPY-08)
**Evidence:** "B-14, Saket, New Delhi" truncated by 12px in PageHeader `Cart` on every recipe. CPY-08 says truncation is a bug; production apps routinely truncate addresses here.
**Workaround:** recipes shortened to "Saket, New Delhi".
**Proposal:** CPY-08 exception: *data* (addresses, product names) may truncate in fixed-width chrome if the full value is one tap away; *authored copy* may not.

### FB-03 · ProductDetail pattern uses raw `paddingBottom: 72`
**kind:** judgement-call · **status:** open · **raised:** 2026-12-17 by `ds:check` (`tokens/raw-spacing`)
**Evidence:** `packages/ui/src/patterns/ProductDetail.tsx` — footer clearance equal to the sticky bar's height, not a spacing step.
**Proposal:** a `--layout-sticky-footer-height` token so clearance is derived, not typed.

### FB-04 · ~~Stepper's "Quantity" label truncates at 360px~~ (false positive)
**kind:** false-positive · **status:** fixed · **raised:** 2026-12-20 by `ds:measure` (CPY-08)
**Evidence:** the "Quantity" text is Stepper's screen-reader-only label (`.sr-only`, clipped on purpose). The measurer counted it as truncation.
**Resolution:** `measure.ts` now skips visually-hidden elements (≤1px boxes, `clip`, `clip-path`). Logged in LEDGER.

### FB-05 · axe `color-contrast` is disabled in 43 stories with no stated reason
**kind:** rule-change · **status:** open · **raised:** 2026-12-20 by `ds:learn` (suppression census)
**Evidence:** every component story and every recipe/decision story disables `color-contrast` in `parameters.a11y`. No comment says which token pairs fail.
**Workaround:** none: contrast is currently unchecked everywhere.
**Proposal:** turn it back on in one story per component, record which token pairs fail (likely tertiary text and the disabled state), and fix them in `packages/tokens`. Then remove the blanket disable. Until then, the a11y reviewer checks contrast by eye on screenshots.
