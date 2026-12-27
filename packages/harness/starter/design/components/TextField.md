# TextField

A labelled single-line input with its own hint and error.

## Use when
- The user types a short value: a name, a phone number, a PIN code.
- Pick the `type` that brings up the right keyboard (`tel` for numbers people don't do maths on).

## Don't use when
- The user chooses from a known list: use a select or radio group.
- Several lines of text are expected.

## Variants and states
Every variant and state is in the story `Components/TextField`.

## Accessibility
- Accessible name: `label`, always visible; placeholders never replace it.
- Errors: `error` sets `aria-invalid` and is linked with `aria-describedby`, next to its cause. Say how to fix it.

## Related decisions
- FRM-01, FRM-02, CPY-03
