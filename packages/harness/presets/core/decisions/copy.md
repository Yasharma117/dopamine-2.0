# Content & copy

Voice: **a calm, competent pharmacist.** Plain words, specific numbers, no hype, no blame.
Health makes people anxious; copy should lower the temperature.

---

## CPY-01 · Sentence case everywhere
`severity: warn` · `status: proposed` · `source: preset:core@0` · `check: copy/title-case` · `reviewer: copy`

**Rule.** Headings, buttons, labels and tabs use sentence case ("Apply coupon", not "Apply Coupon").
Proper nouns keep capitals (Care Plan, {{product}}). ALL CAPS only where the component defines it
(the {{role.textField}} text CTA, e.g. `ctaLabel="APPLY"`, and the `Tag` "NEW" badge).

---

## CPY-02 · Money has one format, everywhere
`severity: error` · `status: proposed` · `source: preset:core@0` · `check: copy/currency` · `reviewer: copy`

**Rule.** Write money as {{currencyExample}}. Never {{currencyWrong}}.

---

## CPY-03 · Numbers beat adjectives
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: copy`

**Rule.** Replace adjectives with the number they stand for: time, amount, count or percentage.

| ✅ Do | ❌ Don't |
|---|---|
| "Arrives by 9 PM today" | "Super-fast delivery" |
| "Save {{currencySymbol}}292 on this order" | "Huge savings!" |
| "Reports in 6 hours" | "Rapid reports" |

---

## CPY-04 · No filler, no exclamation marks, no "Oops"
`severity: warn` · `status: proposed` · `source: preset:core@0` · `check: copy/tone` · `reviewer: copy`

**Rule.** Drop "Please", "Kindly", "Successfully", "Oops", "Uh-oh", and exclamation marks in system
messages. "Address saved" beats "Your address has been saved successfully!"

---

## CPY-05 · No placeholder copy ships
`severity: error` · `status: proposed` · `source: preset:core@0` · `check: copy/placeholder` · `reviewer: copy`

**Rule.** "Lorem ipsum", "Heading", "{{role.button}}", "Label", "Option", "subtitle", "Title" are DS defaults
for the gallery. A screen that renders them is unfinished. Every component that defaults its copy
must receive real copy in a composition.

---

## CPY-06 · Medical terms: precise, then plain
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: copy`

**Rule.** Use the exact term once, with a plain-language gloss where users need it:
"Prescription (Rx) required", "Fasting required: 10–12 hours before the test". Never soften
safety information ("might be needed").

---

## CPY-07 · Time and dates are explicit
`severity: warn` · `status: proposed` · `source: preset:core@0` · `reviewer: copy`

**Rule.** "Today, 9–11 AM", "Tue, 17 Dec". Use 12-hour time with AM/PM. Avoid relative phrases
that age badly in screenshots ("in a while", "soon").

---

## CPY-08 · Buttons and titles are short; truncation is a bug, not a style
`severity: warn` · `status: proposed` · `source: preset:core@0` · `check: copy/cta-length` · `reviewer: copy`

**Rule.** {{role.button}} labels ≤ 32 characters, sheet titles ≤ 28, `{{role.toast}}` message ≤ 60. If it truncates
at {{width}}px, rewrite it.

---

## CPY-09 · Address people as "you", the product as nothing
`severity: info` · `status: proposed` · `source: preset:core@0` · `reviewer: copy`

**Rule.** "Your order", not "My order" (except in the profile menu where the user owns the label).
Avoid "we" in system messages unless it signals responsibility ("We couldn't reach the server").
