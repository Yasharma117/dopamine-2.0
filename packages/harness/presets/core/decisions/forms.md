# Forms, input & selection

---

## FRM-01 · Ask for the minimum, in the order people think
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** Every field must justify itself. Address: pincode first (it auto-fills city/state and
tells us serviceability), then house/flat, then street/area, then landmark (optional).

**❌ Don't** — ask for city and state when the pincode already determines them.

---

## FRM-02 · Validate on blur or submit, show errors on the field
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** Use `{{role.textField}} state="error"` + a specific `helperText` on the offending field. Don't
validate on every keystroke (it shouts at people mid-typing), don't collect errors in a banner.

**✅ Do**
```tsx
<{{role.textField}} label="Pincode" state="error" helperText="Enter a 6-digit pincode" value="1100" />
```

**❌ Don't**
```tsx
<{{role.toast}} type="Error" message="Please fill all fields correctly" />
```

---

## FRM-03 · OTP: one field, auto-submit, visible resend timer
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** Use `{{role.textField}} type="6 digit OTP"` (or 4). Submit automatically once all cells are filled.
Show the number the code was sent to with an "Edit" affordance, and a resend countdown
("Resend in 0:24") that becomes an action when it expires.

**Fails when** — the user can't see where the code went, or resend is available instantly (users
spam it and receive three codes, then enter the wrong one).

---

## FRM-04 · {{role.radio}} for one-of-few, {{role.checkbox}} for any-of, {{role.toggle}} for instant settings
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** Choose the control by the shape of the choice, not by how it looks.

| Need | Use | Not |
|---|---|---|
| Exactly one of 2–6 visible options | `{{role.radio}}` | dropdown, chips |
| Any number of independent options | `{{role.checkbox}}` | {{role.toggle}} |
| A setting that takes effect immediately | `{{role.toggle}}` | {{role.checkbox}} + Save |
| Filtering a list, choices are short labels | `SuggestionChip` (`state="selected"`) | {{role.radio}} |
| Switching between views of the same content | `HorizontalTabs` | chips |
| One of many (> 6) or searchable | full page list with {{role.radio}} | sheet with 20 radios |

**❌ Don't** — a `{{role.toggle}}` for "Use Care Plan savings on this order" that only applies after
tapping "Proceed" (toggles imply instant effect); use a `{{role.checkbox}}`.

---

## FRM-05 · Pre-select the safe, most common option
`severity: info` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** If 80% of users choose the same option (default address, "Self" as patient), pre-select it.
Never pre-select an option that costs money or opts the user into something (Care Plan, tips).

---

## FRM-06 · Labels stay visible; placeholders are examples, not labels
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: copy`

**Rule.** Every `{{role.textField}}` has a `label`. `placeholder` shows an example ("e.g. 110016"), never
the instruction. Placeholders disappear when typing and fail low-vision users.

---

## FRM-07 · Use the right keyboard
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: a11y`

**Rule.** Phone, pincode and OTP fields use `inputMode="numeric"`; email uses `type="email"`.
DS OTP cells already do this; hand-composed inputs must too.

---

## FRM-08 · Don't make people re-enter what we know
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: ux`

**Rule.** Pre-fill name/phone from the account, the pincode from the selected location, and the
patient from the last booking. Let them edit; don't make them type.
