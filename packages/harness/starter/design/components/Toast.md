# Toast

A short, temporary receipt for an action the user just took.

## Use when
- Confirming an action: "Address saved".
- A recoverable error with one way out: "Couldn't save. Check your connection." with `action="Retry"`.

## Don't use when
- The error belongs to a field: show it on the field (FRM rules).
- The message must be read before continuing: use `Dialog`.
- More than one at a time.

## Variants and states
Every variant and state is in the story `Components/Toast`.

## Accessibility
- Accessible name: the message, announced through `role="status"` / `aria-live="polite"`.
- Keyboard / focus: the action is a real button, 44px tall; the toast never takes focus.

## Related decisions
- OVL-07, FDB-01
