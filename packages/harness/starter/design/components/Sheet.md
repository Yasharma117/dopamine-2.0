# Sheet

A bottom sheet for a short, contextual choice that keeps the page underneath in view.

## Use when
- The user picks one of a few options related to the page: an address, a delivery slot.
- Everything fits without scrolling (content ≤ 560px, the cap).

## Don't use when
- The task needs a keyboard beyond one field, search, or more than one step: use a page (OVL-01, OVL-03, OVL-04).
- From another sheet or a dialog: never stack overlays (OVL-02, OVL-08).
- To confirm a destructive action: use `Dialog`.

## Variants and states
Every variant and state is in the story `Components/Sheet`.

## Accessibility
- Accessible name: `title`, rendered as the heading and used as the dialog's label.
- Keyboard / focus: focus moves into the sheet on open and returns to the trigger on close; the scrim closes it.

## Related decisions
- OVL-01, OVL-02, OVL-03, OVL-04, OVL-10
