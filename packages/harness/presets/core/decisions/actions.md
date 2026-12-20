# Actions & CTAs

A screen should answer one question: *what do I do next?* Every action decision serves that.

---

## ACT-01 · One primary action per decision area
`severity: warn` · `status: proposed` · `source: preset:core@0` · `check: ux/multiple-primary` · `reviewer: ux`

**Rule.** A view (or a sheet, or a dialog) has exactly **one** `{{role.button}} type="Fill" state="Primary"`.
Secondary actions use `Outline`, tertiary use `Ghost` or `style="Underline"`.

**✅ Do**
```tsx
<{{role.actionBar}}>
  <{{role.button}} type="Outline" state="Primary">Save for later</{{role.button}}>
  <{{role.button}} type="Fill" state="Primary">Proceed to pay</{{role.button}}>
</{{role.actionBar}}>
```

**❌ Don't**
```tsx
<{{role.actionBar}}>
  <{{role.button}}>Save for later</{{role.button}}>   {/* default = Fill/Primary */}
  <{{role.button}}>Proceed to pay</{{role.button}}>   {/* two equal-weight coral buttons */}
</{{role.actionBar}}>
```

**Why.** Two primaries split attention 50/50. In a checkout that is a measurable conversion loss.

---

## ACT-02 · The primary action of a scrolling page is pinned
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: layout`

**Rule.** On a page whose body scrolls, the primary CTA lives in a sticky `{{role.actionBar}}` at the
bottom. It is never placed at the end of the scroll where the user has to discover it.

**Fails when** — the page is short and has no scroll: a pinned bar then floats awkwardly far from
the content. Place the button inline under the last field instead.

**✅ Do** — Cart: scrolling stack + `{{role.actionBar}}` with `billing` summary and "Proceed to pay".
**❌ Don't** — Cart: "Proceed to pay" after the bill details, 1,400px below the fold.

---

## ACT-03 · Labels say the outcome, not the mechanism
`severity: warn` · `status: proposed` · `source: preset:core@0` · `check: copy/vague-cta` · `reviewer: copy`

**Rule.** Start with a verb that names what happens next. 1–4 words, ≤ 32 characters.

| ✅ Do | ❌ Don't |
|---|---|
| Proceed to pay | Submit |
| Verify and continue | OK |
| Upload prescription | Click here |
| Add to cart | Yes |
| Book slot for 9 AM | Next |
| Apply coupon | Go |

**Fails when** — the label must change with state and you keep it static ("Add to cart" on an item
already in the cart → use `Stepper` which shows the quantity).

---

## ACT-04 · Never disable the primary CTA without saying why
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** A `state="Disabled"` primary button must be accompanied by visible text explaining what
is missing ("Select a time slot to continue"). Prefer keeping the CTA enabled and validating on tap,
moving focus to the first problem.

**✅ Do**
```tsx
<{{role.actionBar}} billing={<span>Select a time slot to continue</span>}>
  <{{role.button}} state="Disabled">Book test</{{role.button}}>
</{{role.actionBar}}>
```

**❌ Don't** — a grey "Continue" with no hint; users tap it repeatedly and assume the app is broken.

---

## ACT-05 · Destructive actions are never the visually primary path
`severity: error` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** In a destructive confirmation, the **safe** action gets `Fill`; the destructive one gets
`Outline` and a specific label ("Remove all", "Cancel order"). Never "Yes" / "No".

**✅ Do** `primaryLabel="Keep items" secondaryLabel="Remove all"`
**❌ Don't** `primaryLabel="Yes" secondaryLabel="No"` on "Are you sure?"

---

## ACT-06 · Show progress on the control that started it
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** When an action takes > 300ms, set `loading` on the **same** `{{role.button}}`. Don't swap the
whole page for a spinner, don't block the screen with a dialog.

**✅ Do** `<{{role.button}} loading={verifying}>Verify and continue</{{role.button}}>`
**❌ Don't** — full-screen spinner overlay for a 600ms OTP verification.

---

## ACT-07 · Use Stepper, not a button, once an item is in the cart
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** "Add" becomes a quantity control immediately after the first tap (`Stepper` with
`quantity ≥ 1`). The user should be able to undo the add from the same spot.

**❌ Don't** — "Add to cart" button that keeps saying "Add to cart" and opens a toast each tap.

---

## ACT-08 · Floating action buttons are for a single, persistent, screen-wide action
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** `FloatingActionButton` only when the screen's dominant action is the same everywhere in
its scroll (e.g. "Upload prescription" on the Pharmacy home). Never alongside a sticky `{{role.actionBar}}`
— the two compete for the thumb zone.

---

## ACT-09 · Tap targets are at least 44×44
`severity: error` · `status: proposed` · `source: preset:core@0` · `check: layout/tap-target` · `reviewer: layout`

**Rule.** Every interactive element has a hit area ≥ 44×44 CSS px, even when the visible glyph is
smaller (chevrons, close icons). Hand-composed rows must comply. Measured with `{{cmd.measure}}`.

**Known DS debt (GAP-16).** Not every DS control complies yet: `{{role.header}}` icon buttons are 40×40,
small `SuggestionChip`s are 28px tall, the `{{role.toast}}` close is 20×16. Compositions can't fix these
from outside — they are tracked in `guidelines/feedback/INBOX.md`, and the measurer reports them once
per run as "DS component" findings so they stay visible without drowning screen-level findings.

---

## ACT-10 · Use the DS control; a hand-rolled control needs a written reason
`severity: warn` · `status: proposed` · `source: preset:core@0` · `check: ux/raw-control` · `reviewer: code`

**Rule.** Buttons, inputs, checkboxes, radios and toggles come from `{{package}}`. A raw
`<button>`/`<input>` is allowed only for a composition primitive the DS doesn't cover (a tappable
list row, a reset wrapper that makes a non-interactive DS block tappable) and must say so inline:
`// ds-quality-ignore-next-line ux/raw-control: <reason>`. The reason becomes a component request
in the feedback inbox.

**❌ Don't** `<button className="my-cta" style={{ background: "#ff5443" }}>Pay</button>`
