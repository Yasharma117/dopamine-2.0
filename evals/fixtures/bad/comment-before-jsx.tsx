// expect: ux/raw-control, a11y/clickable-div
// A comment ending in ")" right before JSX must not hide the elements after it.
export function Row({ onPick, name }: { onPick: () => void; name: string }) {
  return (
    // a tappable row (temporary)
    <div>
      {/* the card (clickable) */}
      <div onClick={onPick}>{name}</div>
      <button type="button" onClick={onPick}>Choose</button>
    </div>
  );
}
