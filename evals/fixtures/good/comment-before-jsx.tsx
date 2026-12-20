// expect: none
// Regression: a comment right before JSX used to hide the whole subtree from the checker.
export function Row({ onPick, name }: { onPick: () => void; name: string }) {
  return (
    // ds-quality-ignore-next-line ux/raw-control: list row primitive, no DS list row yet (GAP-05)
    <button type="button" onClick={onPick}>
      <span>{name}</span>
    </button>
  );
}

export const clamp = (a: number) => (a /* (trailing) */ <= 1 ? a : 0);
