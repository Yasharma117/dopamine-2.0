import type { CSSProperties, ReactNode } from "react";
import { Icon } from "../Icon.js";

/**
 * Recipe kit — the thin layout layer recipes compose DS components with.
 *
 * Everything here is *layout and type only* (frame, stack, text, bands, rows). Anything a DS
 * component already does (buttons, inputs, sheets, headers) comes from `@dopamine2.0/ui`, never
 * from here. Every value is a token, so the quality checker (`npm run ds:check`) holds recipes to
 * the same bar it holds generated screens to.
 */

/** A 360×780 phone: sticky header, scrolling body, sticky footer, and an overlay layer. */
export function Phone({
  header,
  footer,
  overlay,
  children,
  label,
  background = "var(--semantic-color-background-primary)"
}: {
  header?: ReactNode;
  footer?: ReactNode;
  overlay?: ReactNode;
  children?: ReactNode;
  /** Accessible name for the frame, e.g. "Login — enter phone number". */
  label?: string;
  background?: string;
}) {
  const shell: CSSProperties = {
    background,
    border: "1px solid var(--semantic-color-stroke-subtle)",
    borderRadius: "var(--radius-16)",
    boxSizing: "border-box",
    display: "flex",
    flex: "0 0 auto",
    flexDirection: "column",
    height: 780,
    overflow: "hidden",
    position: "relative",
    width: 360
  };
  return (
    // role="group", not a landmark: storyboards render many phones and landmarks must be unique.
    <div style={shell} role="group" aria-label={label}>
      {header ? <div style={{ flex: "0 0 auto", background: "var(--semantic-color-background-primary)" }}>{header}</div> : null}
      {/* tabIndex: a scrolling region must be keyboard-reachable (axe scrollable-region-focusable). */}
      <div tabIndex={0} aria-label="Screen content" role="group" style={{ display: "flex", flex: "1 1 auto", flexDirection: "column", minHeight: 0, outline: "none", overflowY: "auto" }}>{children}</div>
      {footer ? <div style={{ flex: "0 0 auto" }}>{footer}</div> : null}
      {overlay ? (
        // Overlay layer above every in-page stacking context (GAP-10: InputField labels use z-index 2,
        // DS overlays set none). pointer-events pass through except on the overlay's own boxes.
        <div style={{ inset: 0, pointerEvents: "none", position: "absolute", zIndex: 10 }}>
          <div style={{ display: "contents", pointerEvents: "auto" }}>{overlay}</div>
        </div>
      ) : null}
    </div>
  );
}

type Gap = 0 | 4 | 8 | 12 | 16 | 24 | 32;

/** Vertical stack on the 4px rhythm (LAY-04). */
export function Stack({ gap = 16, inset = false, top = 0, children, style }: { gap?: Gap; inset?: boolean; top?: Gap; children?: ReactNode; style?: CSSProperties }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: `var(--space-${gap})`,
        padding: `${top ? `var(--space-${top})` : 0} ${inset ? "var(--layout-grid-margin)" : 0} 0`,
        ...style
      }}
    >
      {children}
    </div>
  );
}

/** Horizontal row with a gap; `between` pushes the last child to the trailing edge. */
export function Row({ gap = 8, between = false, children, style }: { gap?: Gap; between?: boolean; children?: ReactNode; style?: CSSProperties }) {
  return <div style={{ alignItems: "center", display: "flex", gap: `var(--space-${gap})`, justifyContent: between ? "space-between" : "flex-start", ...style }}>{children}</div>;
}

type TextVariant = "title" | "heading" | "body" | "bodyStrong" | "meta";
type Tone = "primary" | "secondary" | "tertiary" | "error" | "success" | "cta";

const TEXT: Record<TextVariant, CSSProperties> = {
  title: { fontSize: "var(--font-size-heading-18)", lineHeight: "var(--font-line-height-24)", fontWeight: "var(--font-weight-extrabold)" as CSSProperties["fontWeight"] },
  heading: { fontSize: "var(--font-size-body-16)", lineHeight: "var(--font-line-height-24)", fontWeight: "var(--font-weight-bold)" as CSSProperties["fontWeight"] },
  body: { fontSize: "var(--font-size-body-14)", lineHeight: "var(--font-line-height-20)", fontWeight: "var(--font-weight-regular)" as CSSProperties["fontWeight"] },
  bodyStrong: { fontSize: "var(--font-size-body-14)", lineHeight: "var(--font-line-height-20)", fontWeight: "var(--font-weight-bold)" as CSSProperties["fontWeight"] },
  meta: { fontSize: "var(--font-size-body-12)", lineHeight: "var(--font-line-height-16)", fontWeight: "var(--font-weight-medium)" as CSSProperties["fontWeight"] }
};
const TONE: Record<Tone, string> = {
  primary: "var(--semantic-color-content-primary)",
  secondary: "var(--semantic-color-content-secondary)",
  tertiary: "var(--semantic-color-content-tertiary)",
  error: "var(--semantic-color-states-error)",
  success: "var(--semantic-color-states-success)",
  cta: "var(--semantic-color-content-cta)"
};

/** Token-backed text. Use DS components for anything interactive. */
export function Text({
  variant = "body",
  tone = "primary",
  as: Tag = "p",
  children,
  role,
  style
}: {
  variant?: TextVariant;
  tone?: Tone;
  as?: "p" | "h1" | "h2" | "h3" | "span" | "strong";
  children?: ReactNode;
  role?: string;
  style?: CSSProperties;
}) {
  return (
    <Tag role={role} style={{ color: TONE[tone], fontFamily: "var(--font-family-body), system-ui, sans-serif", margin: 0, ...TEXT[variant], ...style }}>
      {children}
    </Tag>
  );
}

/** 8px section band (LAY-03). */
export const Band = () => <div aria-hidden="true" style={{ background: "var(--semantic-color-background-subtle)", flex: "0 0 auto", height: "var(--space-8)" }} />;

/** 1px item hairline, inset to the page margin (LAY-03). */
export const Hairline = ({ inset = true }: { inset?: boolean }) => (
  <div aria-hidden="true" style={{ background: "var(--semantic-color-divider-subtle)", flex: "0 0 auto", height: 1, margin: inset ? "0 var(--layout-grid-margin)" : 0 }} />
);

/**
 * A tappable list row (search suggestion, upload source, coupon). Native <button> so it is
 * keyboard- and screen-reader-operable (A11Y-01); 56px min height clears the 44px target (ACT-09).
 */
export function ListRow({
  title,
  meta,
  leading,
  trailing,
  onClick,
  disabled,
  label
}: {
  title: ReactNode;
  meta?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  /** Accessible name when the visible title alone is ambiguous. */
  label?: string;
}) {
  return (
    // ds-quality-ignore-next-line ux/raw-control: list row primitive — no DS list-row component yet (GAP-05)
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      style={{
        alignItems: "center",
        background: "transparent",
        border: 0,
        cursor: disabled ? "default" : "pointer",
        display: "flex",
        gap: "var(--space-12)",
        minHeight: 56,
        opacity: disabled ? 0.5 : 1,
        padding: "var(--space-12) var(--layout-grid-margin)",
        textAlign: "left",
        width: "100%"
      }}
    >
      {leading}
      <span style={{ display: "flex", flex: "1 1 auto", flexDirection: "column", gap: "var(--space-4)", minWidth: 0 }}>
        <Text as="span" variant="bodyStrong">{title}</Text>
        {meta ? <Text as="span" variant="meta" tone="tertiary">{meta}</Text> : null}
      </span>
      {trailing}
    </button>
  );
}

/** Loading placeholder that occupies the same box as the content it replaces (FDB-04). */
export function Skeleton({ height = 56, width = "100%" }: { height?: number; width?: number | string }) {
  return (
    <div
      aria-hidden="true"
      style={{ background: "var(--semantic-color-background-subtle)", borderRadius: "var(--radius-8)", height, width }}
    />
  );
}

/** Empty / error state: what, why, one action (FDB-05). */
export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <Stack gap={8} inset top={32} style={{ alignItems: "center", textAlign: "center" }}>
      <Text variant="heading">{title}</Text>
      {body ? <Text tone="secondary">{body}</Text> : null}
      {action ? <div style={{ paddingTop: "var(--space-8)" }}>{action}</div> : null}
    </Stack>
  );
}

/** Pins a Snackbar above the footer inside a Phone overlay layer. */
export function SnackbarSlot({ children, bottom = 88 }: { children: ReactNode; bottom?: number }) {
  return (
    <div role="status" style={{ bottom, left: "var(--layout-grid-margin)", position: "absolute", right: "var(--layout-grid-margin)" }}>
      {children}
    </div>
  );
}

/** Lays a recipe's steps out side by side with captions — the storyboard designers review. */
export function Storyboard({ frames }: { frames: { id: string; caption: string; node: ReactNode }[] }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-32)", alignItems: "flex-start" }}>
      {frames.map((f, i) => (
        <figure key={f.id} style={{ display: "flex", flexDirection: "column", gap: "var(--space-8)", margin: 0 }}>
          <figcaption>
            <Text variant="meta" tone="tertiary">{`${i + 1} · ${f.caption}`}</Text>
          </figcaption>
          {f.node}
        </figure>
      ))}
    </div>
  );
}

/**
 * Makes a non-interactive DS block (e.g. CouponWidget, OrderStrip) tappable without a clickable
 * div (A11Y-01): a reset native <button> that adds no visual styling of its own.
 * Exists because those components expose no click target yet — see GAP-03 in guidelines/recipes.
 */
export function Tappable({ label, onClick, children }: { label: string; onClick?: () => void; children: ReactNode }) {
  return (
    // ds-quality-ignore-next-line ux/raw-control: reset wrapper — CouponWidget/OrderStrip expose no click target (GAP-03)
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      style={{ background: "transparent", border: 0, cursor: "pointer", display: "block", font: "inherit", padding: 0, textAlign: "inherit", width: "100%" }}
    >
      {children}
    </button>
  );
}

/**
 * A selection row: DS Radio/Checkbox + visible text, the whole row tappable via a native <label>
 * (a <button> is labelable, so a click anywhere on the row activates the control).
 * Exists because Radio/Checkbox render no visible label — see GAP-09.
 */
export function Choice({ control, title, meta }: { control: ReactNode; title: ReactNode; meta?: ReactNode }) {
  return (
    <label style={{ alignItems: "flex-start", cursor: "pointer", display: "flex", gap: "var(--space-12)", minHeight: 44, padding: "var(--space-8) 0" }}>
      <span style={{ flex: "0 0 auto", paddingTop: "var(--space-2)" }}>{control}</span>
      <span style={{ display: "flex", flex: "1 1 auto", flexDirection: "column", gap: "var(--space-4)", minWidth: 0 }}>
        <Text as="span" variant="bodyStrong">{title}</Text>
        {meta ? <Text as="span" variant="meta" tone="tertiary">{meta}</Text> : null}
      </span>
    </label>
  );
}

/**
 * GAP-18: Stepper ships no default glyphs — ADD, −, + render empty unless every icon is passed, and
 * the glyphs aren't in the package's inline icon set. Until the DS fixes it, compositions pass these.
 * They load from /assets/dopamine (served by Storybook and the playground; a consuming app must host
 * public/assets/dopamine or wait for the fix).
 */
export const stepperIcons = {
  addIcon: <Icon className="ds-stepper__add-icon" src="/assets/dopamine/stepper-add.svg" />,
  disabledAddIcon: <Icon className="ds-stepper__add-icon" src="/assets/dopamine/stepper-add-disabled.svg" />,
  decrementIcon: <Icon className="ds-stepper__decrement-icon" src="/assets/dopamine/stepper-decrement.svg" />,
  incrementIcon: <Icon className="ds-stepper__increment-icon" src="/assets/dopamine/stepper-increment.svg" />
};
