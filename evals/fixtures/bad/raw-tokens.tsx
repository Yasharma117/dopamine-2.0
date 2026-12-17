// expect: tokens/raw-color, tokens/raw-color, tokens/off-grid-spacing, tokens/unknown-var, tokens/base-in-composition, tokens/raw-spacing
export function Banner() {
  return (
    <div style={{ background: "#ff5443", boxShadow: "0 2px 4px rgba(0,0,0,0.2)", padding: 15 }}>
      <p style={{ color: "var(--color-primary)", borderColor: "var(--base-color-cool-neutral-90)", marginTop: 16 }}>Save ₹292 today</p>
    </div>
  );
}
