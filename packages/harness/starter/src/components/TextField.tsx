import { useId } from "react";

export type TextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "tel" | "email" | "number";
  /** Say how to fix it: "Enter a 6-digit PIN code". */
  error?: string;
  helperText?: string;
  autoComplete?: string;
};

export function TextField({ label, value, onChange, type = "text", error, helperText, autoComplete }: TextFieldProps) {
  const id = useId();
  const hint = `${id}-hint`;
  return (
    <div className="acme-field" style={{ display: "grid", gap: "var(--space-4)", font: "var(--font-size-14) var(--font-family)" }}>
      <label htmlFor={id}>{label}</label>
      <input id={id} type={type} value={value} autoComplete={autoComplete} aria-invalid={!!error} aria-describedby={error || helperText ? hint : undefined} onChange={(e) => onChange(e.target.value)} style={{ minHeight: 48, padding: "0 var(--space-12)", borderRadius: "var(--radius-8)", border: "1px solid var(--color-text-secondary)", font: "var(--font-size-16) var(--font-family)" }} />
      {(error || helperText) && <span id={hint} style={{ color: error ? "var(--color-text-error)" : "var(--color-text-secondary)" }}>{error ?? helperText}</span>}
    </div>
  );
}
