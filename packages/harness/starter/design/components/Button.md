# Button

Starts an action. The primary variant is the one action that moves the user's job forward.

## Use when
- The user commits to an outcome: "Save address", "Pay $42". Label it with that outcome.
- `secondary` for a real alternative on the same surface; `ghost` for "Not now" or "Cancel".

## Don't use when
- It navigates to another page with no side effect: use a link.
- A second `primary` on the same surface: demote one (ACT-01).
- It toggles a setting: use a switch, not a button that changes its own label.

## Variants and states
Every variant and state is in the story `Components/Button`. Props and allowed values: the registry.

## Accessibility
- Accessible name: the visible label. Icon-only buttons are not supported yet; don't fake them.
- Keyboard / focus: native `<button>`; Enter and Space activate. Height is 44px or more (ACT-09).

## Related decisions
- ACT-01, ACT-09, CPY-01
