export type ToastProps = {
  /** State the fact: "Address saved". */
  message: string;
  tone?: "info" | "success" | "error";
  /** Errors need a way out: "Retry". */
  action?: string;
  onAction?: () => void;
};

export function Toast({ message, tone = "info", action, onAction }: ToastProps) {
  return (
    <div className="acme-toast" role="status" aria-live="polite" style={{ display: "flex", alignItems: "center", gap: "var(--space-12)", padding: "var(--space-12) var(--space-16)", borderRadius: "var(--radius-8)", background: "var(--base-grey-900)", color: "var(--base-white)", font: "var(--font-size-14) var(--font-family)" }}>
      <span style={{ flex: 1 }} data-tone={tone}>{message}</span>
      {action && (
        <button type="button" onClick={onAction} style={{ background: "none", border: "none", color: "inherit", fontWeight: 600, minHeight: 44, cursor: "pointer" }}>
          {action}
        </button>
      )}
    </div>
  );
}
