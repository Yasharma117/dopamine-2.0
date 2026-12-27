// expect: a11y/clickable-div, a11y/img-alt, a11y/icon-button-name, ux/raw-control
export function Row({ onOpen }: { onOpen: () => void }) {
  return (
    <div onClick={onOpen}>
      <img src="/assets/dolo.png" />
      <button type="button" onClick={onOpen}><svg width="16" height="16" /></button>
    </div>
  );
}
