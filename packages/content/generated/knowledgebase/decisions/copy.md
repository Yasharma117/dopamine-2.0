# Content & copy

Voice: **a calm, competent pharmacist.** Plain words, specific numbers, no hype, no blame.
Health makes people anxious; copy should lower the temperature.

---

## CPY-01 · Sentence case everywhere
`severity: warn` · `check: copy/title-case` · `reviewer: copy`

**Rule.** Headings, buttons, labels and tabs use sentence case ("Apply coupon", not "Apply Coupon").
Proper nouns keep capitals (Care Plan, Tata 1mg). ALL CAPS only where the component defines it
(the InputField text CTA, e.g. `ctaLabel="APPLY"`, and the `Tag` "NEW" badge).

---

## CPY-02 · Rupees: ₹, no space, Indian grouping
`severity: error` · `check: copy/currency` · `reviewer: copy`

**Rule.** `₹1,299` · `₹12,49,000` · `₹49.50` (paise only when non-zero). Never `Rs.`, `Rs`, `INR`,
`₹ 1299`, or `1299/-`.

---

## CPY-03 · Numbers beat adjectives
`severity: warn` · `reviewer: copy`

**Rule.** Replace adjectives with the number they stand for: time, amount, count or percentage.

| ✅ Do | ❌ Don't |
|---|---|
| "Arrives by 9 PM today" | "Super-fast delivery" |
| "Save ₹292 on this order" | "Huge savings!" |
| "Reports in 6 hours" | "Rapid reports" |

---

## CPY-04 · No filler, no exclamation marks, no "Oops"
`severity: warn` · `check: copy/tone` · `reviewer: copy`

**Rule.** Drop "Please", "Kindly", "Successfully", "Oops", "Uh-oh", and exclamation marks in system
messages. "Address saved" beats "Your address has been saved successfully!"

---

## CPY-05 · No placeholder copy ships
`severity: error` · `check: copy/placeholder` · `reviewer: copy`

**Rule.** "Lorem ipsum", "Heading", "Button", "Label", "Option", "subtitle", "Title" are DS defaults
for the gallery. A screen that renders them is unfinished. Every component that defaults its copy
must receive real copy in a composition.

---

## CPY-06 · Medical terms: precise, then plain
`severity: warn` · `reviewer: copy`

**Rule.** Use the exact term once, with a plain-language gloss where users need it:
"Prescription (Rx) required", "Fasting required: 10–12 hours before the test". Never soften
safety information ("might be needed").

---

## CPY-07 · Time and dates are explicit
`severity: warn` · `reviewer: copy`

**Rule.** "Today, 9–11 AM", "Tue, 17 Dec". Use 12-hour time with AM/PM. Avoid relative phrases
that age badly in screenshots ("in a while", "soon").

---

## CPY-08 · Buttons and titles are short; truncation is a bug, not a style
`severity: warn` · `check: copy/cta-length` · `reviewer: copy`

**Rule.** Button labels ≤ 32 characters, sheet titles ≤ 28, `Snackbar` message ≤ 60. If it truncates
at 360px, rewrite it.

---

## CPY-09 · Address people as "you", the product as nothing
`severity: info` · `reviewer: copy`

**Rule.** "Your order", not "My order" (except in the profile menu where the user owns the label).
Avoid "we" in system messages unless it signals responsibility ("We couldn't reach the server").
