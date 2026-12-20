import { Button } from "./Button";

export type DialogProps = {
  open: boolean;
  /** A question the user must answer: "Remove this address?" */
  heading: string;
  description: string;
  /** The consequence, named: "Remove address". */
  primaryLabel: string;
  secondaryLabel: string;
  onPrimary: () => void;
  onSecondary: () => void;
  tone?: "default" | "destructive";
};

export function Dialog({ open, heading, description, primaryLabel, secondaryLabel, onPrimary, onSecondary }: DialogProps) {
  if (!open) return null;
  return (
    <div className="acme-dialog" style={{ position: "fixed", inset: 0, zIndex: 200, display: "grid", placeItems: "center", background: "var(--color-scrim)" }}>
      <div role="alertdialog" aria-modal="true" aria-label={heading} style={{ width: "min(320px, 90vw)", background: "var(--color-surface)", borderRadius: "var(--radius-16)", padding: "var(--space-24)" }}>
        <h2 style={{ margin: 0, font: "600 var(--font-size-20) var(--font-family)" }}>{heading}</h2>
        <p style={{ color: "var(--color-text-secondary)", font: "var(--font-size-14) var(--font-family)" }}>{description}</p>
        <div style={{ display: "flex", gap: "var(--space-8)", justifyContent: "flex-end" }}>
          <Button variant="ghost" onClick={onSecondary}>{secondaryLabel}</Button>
          <Button variant="primary" onClick={onPrimary}>{primaryLabel}</Button>
        </div>
      </div>
    </div>
  );
}
