# Recipe: Login with OTP

`id: login-otp` · `story: recipes-login-with-otp--flow` · `source: packages/ui/src/recipes/LoginOtp.tsx`

**Job.** A logged-out user hits an action that needs identity (checkout, reports). Get them
verified with the fewest steps and drop them back exactly where they were.

**Entry.** Any gated action (Proceed to pay, View report). **Exit.** The originating screen, same
scroll position, the action they attempted now possible.

## Flow
```
[gated action] → Phone page ──Get OTP──▶ OTP page ──auto/verify──▶ origin (+ "Logged in" snackbar)
                     ▲ back                 │ wrong code → inline error (stay)
                     └──────────────────────┘ 5 wrong → lockout Dialog
```

## Steps
| Step | Surface | Components | Decisions |
|---|---|---|---|
| Enter number | page | `PageHeader usage="Dropdown"`, `InputField type="Field with CTA logo"`, `ActionBar`+`Button` | OVL-03, FRM-06, FRM-07, ACT-02 |
| Enter code | page | `InputField type="6 digit OTP"`, `Button style="Underline"` for resend | FRM-03, ACT-06 |
| Wrong code | same page | OTP `state="error"` + inline text | FRM-02, FDB-02, FDB-06 |
| Lockout | `Dialog variant="cta"` | — | OVL-06 (blocking), ACT-03 |
| Done | origin | `Snackbar type="Success"` | NAV-02, FDB-03 |

## State matrix
| State | Phone page | OTP page |
|---|---|---|
| Loading | `Button loading` on Get OTP | `Button loading` on Verify |
| Error (input) | `state="error"`, "Enter a 10-digit mobile number" | inline "That code didn't match…" |
| Error (network) | `Snackbar Error` + Retry, number kept | same, digits kept |
| Blocked | — | lockout `Dialog` |
| Success | → OTP page | → origin + snackbar |

## Copy deck
| Slot | Copy |
|---|---|
| Phone title | Enter your mobile number |
| Phone sub | We'll send a 6-digit code by SMS. |
| CTA 1 | Get OTP |
| OTP title / sub | Enter the code / Sent by SMS to +91 98765 43210 |
| Resend | Resend code in 0:24 → Resend code |
| CTA 2 | Verify and continue |
| Wrong code | That code didn't match. Check the SMS and try again. |
| Lockout | Too many attempts — For your security, wait 15 minutes before requesting a new code. |
| Success | Logged in as +91 98765 43210 |

## Anti-patterns agents produce for this flow
- ❌ The whole login inside a `Bottomsheet` (OVL-03): scrim tap loses the code; Android back exits.
- ❌ "Invalid OTP" in a red `Snackbar` (FDB-02, FDB-06): wrong place, blames the user.
- ❌ Resend available immediately (FRM-03): users trigger three codes and enter the stale one.
- ❌ After login, navigate to Home (NAV-02): the user loses the cart they were checking out.
- ❌ A `Dialog` "Login successful!" with OK (OVL-06, FDB-03).

## Component gaps (logged in guidelines/feedback/INBOX.md)
- **GAP-01** `PageHeader` has no plain "pushed page" header — `Dropdown` always renders a dropdown
  chevron after the subtitle. Here the chevron after the phone number reads as "change number",
  which works; on other pages it misleads.
- **GAP-02** `InputField` is uncontrolled (no `onValueChange`), and OTP cells don't auto-advance or
  auto-submit. The recipe remounts by `key` per state; production code should not.
