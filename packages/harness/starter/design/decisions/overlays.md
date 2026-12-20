# Overlays & surfaces

Where a piece of UI lives is the first design decision, and the one agents get wrong most often.
Choose the **lightest surface that can hold the task without losing the user's place**.

| Surface | Holds | Interrupts? | Keyboard-safe | Max depth |
|---|---|---|---|---|
| Inline (in the page) | status, validation, small reveals | no | yes | — |
| `Toast` | outcome of an action the user just took | no | yes | 1 at a time |
| `Tooltip` | one-time coachmark for a single control | no | yes | 1 at a time |
| `Sheet` | a short, contextual choice or confirmation tied to the current page | soft | **no** | 1 |
| `Dialog` | a blocking decision the user cannot skip | hard | n/a | 1 |
| Full page (`PageHeader usage="Dropdown"`) | a task with its own scroll, search, keyboard, or > 1 step | replaces | yes | stack |

Decision order: **inline → snackbar → sheet → page → dialog**. Move right only when the left
option fails one of the "Fails when" tests below.

---

## OVL-01 · A bottom sheet is for a short, contextual choice
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** Use `Sheet` when the user picks from **≤ 6 options** or confirms **one** thing that
belongs to the page beneath (pick a saved address, choose a pack size, upload source).
The page underneath must stay meaningful — the user should be able to dismiss and carry on.

**Use when**
- The choice is reversible and scoped to the current screen.
- All options fit without the sheet scrolling (content ≤ 560px, the sheet's cap).
- There is at most one primary action inside.

**Fails when** → use a full page instead
- The list scrolls, needs search, or can grow unbounded (coupons, all addresses, all patients).
- The task needs the keyboard for more than a single field (see OVL-04).
- The task has more than one step (see OVL-03).
- The user needs to compare against content on the page underneath.

**✅ Do**
```tsx
<Sheet title="Deliver to" subtitle="Choose a saved address" onClose={close}>
  {addresses.slice(0, 4).map((a) => (
    <Radio key={a.id} label={a.label} checked={a.id === selected} onClick={() => select(a.id)} />
  ))}
  <Button type="Ghost" style="Icon + Text">Add new address</Button>
</Sheet>
```

**❌ Don't**
```tsx
// 23 coupons, a search field and terms per row inside a sheet → scrolls, fights the keyboard
<Sheet title="Apply coupon" height={560}>
  <TextField label="Enter coupon code" />
  {allCoupons.map((c) => <CouponRow key={c.code} {...c} />)}
</Sheet>
```

**Why.** A sheet is a *glance* surface. Once it scrolls, the user loses the edges that tell them
they are still "on" the page beneath — it becomes a page with a broken back gesture.

---

## OVL-02 · Never stack a sheet on a sheet
`severity: error` · `status: proposed` · `source: preset:core@0` · `check: ux/nested-overlay` · `reviewer: ux`

**Rule.** Only one `Sheet` (or `Dialog`) may be open at a time. If a sheet action needs more
UI, **replace** the sheet's content (with `backButton`) or **promote** to a full page.

**✅ Do** — replace content in place, with a back step
```tsx
<Sheet
  title={step === "list" ? "Deliver to" : "Add address"}
  backButton={step === "form"}
  onBack={() => setStep("list")}
  onClose={close}
>
  {step === "list" ? <AddressList /> : <AddressShortForm />}
</Sheet>
```

**✅ Also do** — close the sheet, then navigate to a full page
```tsx
onAddNew={() => { closeSheet(); navigate("/address/new"); }}
```

**❌ Don't**
```tsx
<Sheet title="Deliver to">
  <AddressList />
  {adding && <Sheet title="Add address"><AddressForm /></Sheet>}
</Sheet>
```

**Why.** Two scrims, two close buttons, two swipe-to-dismiss targets: users dismiss the wrong one
and lose their input. Android back closes only the top sheet, leaving an orphan behind.

---

## OVL-03 · Multi-step tasks belong on pages, not in sheets
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** If a task has **3+ steps**, or any step can fail and need its own recovery screen,
build it as a page flow (each step a page with `PageHeader usage="Dropdown"` and back). A sheet may
hold at most one *replace* step (OVL-02) — a two-step micro-flow.

**Fails when (the sheet version)**
- Progress is lost when the user taps the scrim by accident.
- Deep links / notifications cannot land on step 3.
- Analytics can't distinguish abandonment from accidental dismissal.

**✅ Do** — Login: phone page → OTP page → back to origin.
**❌ Don't** — Login: sheet → phone → OTP → name → email, all inside one sheet.

---

## OVL-04 · Sheets and keyboards don't mix beyond one field
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** A sheet may contain **one** short text input (e.g. a pincode or a coupon code) placed at
the top of the sheet. Two or more inputs → full page.

**Fails when** — on a 360×640 device the keyboard takes ~280px; a 560px sheet with a form leaves the
focused field hidden behind the keyboard or pushes the header off-screen.

**✅ Do** — pincode check in a sheet: one `TextField` + "Check" CTA.
**❌ Don't** — the full address form (house no., street, landmark, pincode, city, name, phone) in a sheet.

---

## OVL-05 · A full page is for tasks with their own scroll, search or keyboard
`severity: info` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** Use a full page when the task is a destination in itself: lists that scroll, search,
forms, comparisons, anything users might want to come back to.

**Fails when** → use a sheet or inline instead
- The page has **one** choice and **one** button — a full page for "Pick pack size: 10 / 30 / 90"
  costs a navigation and a back for a two-second decision.
- The user must see the context they came from to decide (e.g. pick a delivery slot while looking
  at the cart total) — use a sheet that leaves the context visible.
- It's a confirmation of a destructive action — use a `Dialog` (OVL-06).

**✅ Do** — "Apply coupon" page: search field, scrolling list of coupons, terms per coupon.
**❌ Don't** — "Choose language" page with three radio buttons and a "Save" button.

---

## OVL-06 · A dialog is for blocking decisions only
`severity: warn` · `status: proposed` · `source: preset:core@0` · `check: ux/dialog-acknowledge-only` · `reviewer: ux`

**Rule.** `Dialog` interrupts. Use it only when the user **must** decide before continuing and the
decision has consequences: remove all items, cancel an order, leave with unsaved prescription
upload, session expired.

**Fails when**
- It only informs ("Coupon applied!", "Item added") → `Toast`.
- The single button is an acknowledgement ("OK", "Got it") → inline message or `Toast`.
- It appears on page load without a user action (marketing popups) → `EventBanner` / `Sticky` inline.
- The primary action is the destructive one *and* styled as the safe one (see ACT-05).

**✅ Do**
```tsx
<Dialog
  variant="image-2cta"
  heading="Remove all 4 items?"
  description="Your cart will be emptied. Coupons applied to it will be released."
  primaryLabel="Keep items"
  secondaryLabel="Remove all"
/>
```

**❌ Don't**
```tsx
<Dialog variant="cta" heading="Success!" description="Item added to cart" primaryLabel="OK" />
```

---

## OVL-07 · Toast is the receipt for an action the user just took
`severity: warn` · `status: proposed` · `source: preset:core@0` · `check: ux/snackbar-error-no-action` · `reviewer: ux`

**Rule.** `Toast` confirms an outcome **the user caused** ("Added to cart", "Coupon applied",
"Address saved"), optionally with **one** follow-up action ("View cart", "Undo").

**Fails when**
- The error needs the user to fix something in a field → inline `helperText` on that field (FRM-02).
- The message must be read later or contains critical info (dosage, Rx rejection) → inline card.
- It carries two actions → you need a sheet or dialog.
- An `Error` snackbar has no action → the user has no way to recover; add `action="Retry"`.

**✅ Do**
```tsx
<Toast type="Success" message="Added to cart" action="View cart" onAction={openCart} />
<Toast type="Error" message="Couldn't reach the server" action="Retry" onAction={retry} />
```

**❌ Don't**
```tsx
<Toast type="Error" message="Invalid OTP" />          {/* belongs inline on the OTP field */}
<Toast type="Default" message="Your prescription was rejected by the pharmacist" />
```

---

## OVL-08 · One overlay at a time, and never on page load
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** A screen may show at most one of {`Dialog`, `Sheet`, `Tooltip`} at any moment. Do
not open overlays on page load; the user must ask for them. Exception: a blocking state the user
cannot proceed without (session expired, app update required).

**❌ Don't** — Homepage opens a "Download our app" dialog, a Care Plan sheet and a "New!" tooltip
on first paint.

---

## OVL-09 · Tooltips are coachmarks, not content
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: copy`

**Rule.** Use `Tooltip` to point once at a new or changed control ("New: reorder in one tap").
It must be dismissible (`closeIcon`) and never hold information required to finish the task.

**Fails when** — It explains a price breakdown, a dosage, or an error. Those are inline content.

---

## OVL-10 · Sheet height follows content; pin it only for stable layouts
`severity: warn` · `status: proposed` · `source: preset:core@0` · `check: ux/sheet-height` · `reviewer: layout`

**Rule.** Omit `height` so the sheet sizes to its content (128–560px). Set `height` only when the
content changes while the sheet is open (e.g. loading → list) and the jump would be jarring.
Never set `height > 560` — it is clamped, and needing it means the content belongs on a page (OVL-01).

**✅ Do** `<Sheet title="Upload prescription">…</Sheet>`
**❌ Don't** `<Sheet height={780}>…</Sheet>`

---

## OVL-11 · Dismissal must never destroy work
`severity: error` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** If a sheet or page holds user input (a typed address, a selected file), dismissing it via
scrim, swipe or back must either **preserve** the input for next open or **confirm** with a
`Dialog` ("Discard this address?"). Never silently drop it.

**✅ Do** — keep the draft address in state; reopen the sheet with it filled.
**❌ Don't** — tap outside → sheet closes → 6 typed fields lost.
