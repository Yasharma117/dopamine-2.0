import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonProps = {
  /** primary = the one action that moves the job forward; one per surface. */
  variant?: ButtonVariant;
  size?: "medium" | "large";
  /** Name the outcome: "Pay $42", not "Continue". */
  children: ReactNode;
  fullWidth?: boolean;
} & Pick<ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "disabled" | "type">;

const look: Record<ButtonVariant, CSSProperties> = {
  primary: { background: "var(--color-action-primary)", color: "var(--color-text-on-action)", border: "none" },
  secondary: { background: "transparent", color: "var(--color-action-primary)", border: "1px solid var(--color-action-primary)" },
  ghost: { background: "transparent", color: "var(--color-action-primary)", border: "none" }
};

export function Button({ variant = "primary", size = "large", children, fullWidth, type = "button", ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={`acme-button acme-button--${variant}`}
      style={{ ...look[variant], minHeight: size === "large" ? 48 : 44, padding: "0 var(--space-16)", borderRadius: "var(--radius-8)", font: "600 var(--font-size-16) var(--font-family)", width: fullWidth ? "100%" : undefined, cursor: "pointer" }}
      {...rest}
    >
      {children}
    </button>
  );
}
