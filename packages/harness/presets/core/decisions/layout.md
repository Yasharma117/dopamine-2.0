# Layout, spacing & alignment

The grid is a {{width}}px phone: **16px page margin** (`--layout-grid-margin`), **8px gutter**
(`--layout-grid-gutter`), **4px rhythm** (`--space-*`). Everything else follows from those three.

---

## LAY-01 · Spacing comes from tokens on a 4px rhythm
`severity: error` · `status: proposed` · `source: preset:core@0` · `check: tokens/off-grid-spacing` · `reviewer: layout`

**Rule.** Padding, margin and gap use `var(--space-N)`. Raw numbers must be multiples of 4 and
should be tokens. `--space-2` and `--space-10` exist for optical fixes inside components only.

**✅ Do** `gap: "var(--space-16)", padding: "0 var(--layout-grid-margin)"`
**❌ Don't** `gap: 14, padding: "0 15px", marginTop: 7`

---

## LAY-02 · Page content aligns to the 16px margin
`severity: warn` · `status: proposed` · `source: preset:core@0` · `check: layout/edge-alignment` · `reviewer: layout`

**Rule.** Text and cards start at x = {{gutter}} and end at x = {{contentEnd}}. Full-bleed is allowed only for
section bands, carousels, images and DS components that are full-width by design (OrderStrip,
AmountWidget, SavingStrip, {{role.actionBar}}). Mixed left edges within one section (16, 20, 12) read as
sloppy even when users can't say why.

**❌ Don't** — a heading at x=16, the card below it at x=12, the button under that at x=20.

---

## LAY-03 · Sections are separated by bands, items by hairlines
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: layout`

**Rule.** Between **sections** (order, coupon, bill): an 8px band in
`--semantic-color-background-subtle`. Between **items** in a list: a 1px
`--semantic-color-divider-subtle` hairline, inset to the 16px margin. Never both at once, never
borders around every card in a list.

**❌ Don't** — a band between every cart item; a hairline between sections.

---

## LAY-04 · Vertical rhythm: 16 between blocks, 8 within a block, 4 for text pairs
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: layout`

**Rule.** Space encodes relationship: the closer two things are related, the less space between them.

| Relationship | Space |
|---|---|
| Title ↔ its subtitle / meta | `--space-4` |
| Elements inside a card or row | `--space-8` / `--space-12` |
| Card ↔ card, block ↔ block | `--space-16` |
| Section ↔ section | 8px band (LAY-03) or `--space-24` |

---

## LAY-05 · Prefer semantic tokens over base tokens in compositions
`severity: warn` · `status: proposed` · `source: preset:core@0` · `check: tokens/base-in-composition` · `reviewer: code`

**Rule.** Screens and patterns reference **semantic** tokens (`--semantic-color-background-subtle`),
not base palette steps (`--base-color-cool-neutral-95`). Base tokens are for components and themes.
That's how a future dark theme or rebrand reaches compositions without edits.

---

## LAY-06 · Sticky regions: header on top, action bar at the bottom, nothing else
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: layout`

**Rule.** At most one sticky header and one sticky footer. Content in between scrolls. A second
sticky strip (e.g. a pinned coupon reminder) steals ~10% of a 640px screen; make it inline.
Exception: `AddToCartPill state="sticky"` *replaces* the action bar on PDP once the inline pill
scrolls away.

---

## LAY-07 · No horizontal overflow at {{width}}px
`severity: error` · `status: proposed` · `source: preset:core@0` · `check: layout/horizontal-overflow` · `reviewer: layout`

**Rule.** At a {{width}}px viewport nothing scrolls horizontally except intentional carousels. Long
names truncate with an ellipsis or wrap to two lines — they never push the layout wider.
Content inside the {{gutter}}px margins must also stay inside them: a row that is wider than its container
and runs into the page margin fails even when nothing scrolls.

**Measured.** `{{cmd.measure}}` reports both clipping and margin spill. A deliberate, documented
bleed (e.g. a component the system has not fixed yet, logged as a GAP) opts out with
`data-ds-bleed="<reason>"` on the wrapper. An undocumented bleed is a finding.

❌ `<Stack inset><{{role.textField}} type="6 digit OTP" … /></Stack>`: 16px into the right margin.
✅ The DS fixes the OTP width; until then, wrap it with `data-ds-bleed` and an 8px negative margin on each side.

---

## LAY-08 · Design for {{width}}×640 first
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: layout`

**Rule.** Check every screen at {{width}}×640 (small phone). The primary CTA and the key fact (price,
slot, address) must be visible without scrolling on that size.

---

## LAY-09 · Never restyle DS components from outside
`severity: error` · `status: proposed` · `source: preset:core@0` · `check: ux/restyled-component` · `reviewer: code`

**Rule.** Don't pass `style={{…}}` to change a DS component's colour, radius, font or padding, and
don't target `.ds-*` classes from app CSS. Wrap it in a layout element for positioning instead.
(Note: `{{role.button}}`'s `style` prop is the DS *content construct* — `"Text Only"`, `"Icon + Text"` … —
not CSS.)

**✅ Do** `<div style={{ padding: "0 var(--space-16)" }}><CarePlanCard type="Added" /></div>`
**❌ Don't** `<CarePlanCard style={{ borderRadius: 4, background: "#fff7f0" }} />`
