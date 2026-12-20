# Dialog

Interrupts the user for a decision they must make before continuing.

## Use when
- A destructive or irreversible action needs confirmation: "Remove this address?"
- The heading is a question; the primary label names the consequence ("Remove address").

## Don't use when
- To say something succeeded: use `Toast` (OVL-06, OVL-07).
- For information the user can ignore: put it inline on the page.
- On page load, or on top of another overlay (OVL-08).

## Variants and states
Every variant and state is in the story `Components/Dialog`.

## Accessibility
- Accessible name: `heading`; role `alertdialog`.
- Keyboard / focus: focus starts on the safe action; Escape triggers `onSecondary`.

## Related decisions
- OVL-06, OVL-08, ACT-05, CPY-01
