import type { ReactNode } from "react";

export type SheetProps = {
  open: boolean;
  /** Short and specific; it is also the sheet's accessible name. */
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Content height in px. Capped at 560: anything taller belongs on a page. */
  height?: number;
};

export const SHEET_MAX_HEIGHT = 560;

export function Sheet({ open, title, onClose, children, height }: SheetProps) {
  if (!open) return null;
  return (
    <div className="acme-sheet" style={{ position: "fixed", inset: 0, zIndex: 100 }}>
      <div className="acme-sheet__scrim" onClick={onClose} aria-hidden="true" style={{ position: "absolute", inset: 0, background: "var(--color-scrim)" }} />
      <div role="dialog" aria-modal="true" aria-label={title} style={{ position: "absolute", left: 0, right: 0, bottom: 0, maxHeight: Math.min(height ?? SHEET_MAX_HEIGHT, SHEET_MAX_HEIGHT), overflow: "auto", background: "var(--color-surface)", borderRadius: "var(--radius-16) var(--radius-16) 0 0", padding: "var(--space-24) var(--space-16)" }}>
        <h2 style={{ margin: "0 0 var(--space-16)", font: "600 var(--font-size-20) var(--font-family)" }}>{title}</h2>
        {children}
      </div>
    </div>
  );
}
