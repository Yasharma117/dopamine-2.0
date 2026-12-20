// Deterministic design-quality checks for any React design system.
//
// Pure: (source, context) → findings. No fs, no network, no dependencies, so the same engine can run
// in a CLI, an agent hook, a test, a browser playground or an edge function. Nothing here names a
// specific design system: component roles, token prefixes, copy limits and the rule → decision map
// all come from the profile (harness.config.mjs). Every finding cites the decision ID it enforces,
// so a failure always points at a human-readable rule.
import { parseTsx, literalOptions, type JsxElement, type Attr } from "./jsx.js";
import type { Profile, Severity, DefaultCopyTrap } from "../config.js";

export type { Severity };
export type Category = "api" | "tokens" | "copy" | "ux" | "a11y";

export type Finding = { rule: string; decision: string; category: Category; severity: Severity; message: string; line: number; fix?: string };
export type RegistryEntry = { name: string; props: { name: string; type: string; required?: boolean }[] };

/** The slice of the profile the checker needs. Plain data, so it can be serialised to an edge worker. */
export type CheckProfile = Pick<Profile, "name" | "package" | "roles" | "extraExports" | "defaultCopy" | "tokens" | "copy" | "rules">;

export type ReviewContext = {
  registry: RegistryEntry[];
  /** CSS custom property names that exist (without the leading `--`). */
  tokenNames: string[];
  profile: CheckProfile;
  filename?: string;
};

export type Report = {
  file: string;
  findings: Finding[];
  scores: Record<Category | "overall", number>;
  pass: boolean;
  suppressed: number;
  /** Each honoured suppression and its stated reason: the learner mines these for DS gaps and wrong rules. */
  suppressions?: { rule: string; line: number; reason: string }[];
  skipped?: string;
};

// ── Rule catalogue: id → default decision (the core preset's IDs) + category ─────────────────
export const RULES: Record<string, { decision: string; category: Category; summary: string }> = {
  "api/unknown-component": { decision: "AGENTS", category: "api", summary: "Imported a component the DS doesn't export." },
  "api/unknown-prop": { decision: "AGENTS", category: "api", summary: "Prop isn't part of the component's contract." },
  "api/invalid-value": { decision: "AGENTS", category: "api", summary: "Literal isn't one of the prop's documented union values." },
  "api/missing-required": { decision: "AGENTS", category: "api", summary: "A required prop is missing." },
  "tokens/raw-color": { decision: "LAY-05", category: "tokens", summary: "Hard-coded colour instead of a semantic token." },
  "tokens/unknown-var": { decision: "LAY-01", category: "tokens", summary: "CSS variable that doesn't exist in the token set." },
  "tokens/off-grid-spacing": { decision: "LAY-01", category: "tokens", summary: "Spacing off the spacing rhythm." },
  "tokens/raw-spacing": { decision: "LAY-01", category: "tokens", summary: "On-grid raw spacing that should be a spacing token." },
  "tokens/base-in-composition": { decision: "LAY-05", category: "tokens", summary: "Base palette token used in a composition." },
  "ux/nested-overlay": { decision: "OVL-02", category: "ux", summary: "Sheet/dialog rendered inside or alongside another." },
  "ux/sheet-height": { decision: "OVL-10", category: "ux", summary: "Sheet pinned at or beyond its height cap." },
  "ux/multiple-primary": { decision: "ACT-01", category: "ux", summary: "More than one primary button in a decision area." },
  "ux/snackbar-error-no-action": { decision: "OVL-07", category: "ux", summary: "Error toast without a recovery action." },
  "ux/dialog-acknowledge-only": { decision: "OVL-06", category: "ux", summary: "Dialog used to inform, with only an acknowledgement." },
  "ux/restyled-component": { decision: "LAY-09", category: "ux", summary: "DS component restyled through a style object." },
  "ux/raw-control": { decision: "ACT-10", category: "ux", summary: "Hand-rolled control where a DS control exists." },
  "copy/placeholder": { decision: "CPY-05", category: "copy", summary: "Placeholder or DS-default copy would ship." },
  "copy/vague-cta": { decision: "ACT-03", category: "copy", summary: "CTA names a mechanism, not an outcome." },
  "copy/cta-length": { decision: "CPY-08", category: "copy", summary: "Label/title/message too long for the target width." },
  "copy/currency": { decision: "CPY-02", category: "copy", summary: "Amount not formatted the house way." },
  "copy/title-case": { decision: "CPY-01", category: "copy", summary: "Title Case or ALL CAPS instead of sentence case." },
  "copy/tone": { decision: "CPY-04", category: "copy", summary: "Filler, exclamation or 'Oops' in system copy." },
  "copy/blame": { decision: "FDB-06", category: "copy", summary: "Error copy blames the user instead of saying how to fix it." },
  "a11y/clickable-div": { decision: "A11Y-01", category: "a11y", summary: "Click handler on a non-interactive element." },
  "a11y/img-alt": { decision: "A11Y-02", category: "a11y", summary: "Image without alt text." },
  "a11y/icon-button-name": { decision: "A11Y-03", category: "a11y", summary: "Icon-only button without an accessible name." }
};

/** The catalogue as this profile sees it: overrides applied, rules turned off removed. */
export function rulesFor(profile: Pick<CheckProfile, "rules">) {
  const out: Record<string, { decision: string; category: Category; summary: string; level?: Severity }> = {};
  for (const [id, r] of Object.entries(RULES)) {
    const o = profile.rules?.[id];
    const level = typeof o === "string" ? o : o?.level;
    if (level === "off") continue;
    out[id] = { ...r, decision: (typeof o === "object" && o.decision) || r.decision, level: level as Severity | undefined };
  }
  return out;
}

const DOM_PROPS = new Set(["key", "ref", "className", "id", "role", "tabIndex", "title", "hidden", "lang", "dir", "slot", "autoFocus", "disabled", "children"]);
const PRIMITIVES = new Set(["string", "number", "boolean", "ReactNode", "null", "undefined"]);
const PLACEHOLDER_STRINGS = new Set(["heading", "button", "label", "option", "subtitle", "title", "text here", "text goes here", "description", "placeholder"]);
const VAGUE_CTA = new Set(["submit", "ok", "okay", "yes", "no", "click here", "here", "go", "next", "proceed", "tap here", "press here", "click"]);
const SMALL_WORDS = new Set(["a", "an", "and", "as", "at", "by", "for", "in", "of", "on", "or", "the", "to", "via", "with", "from"]);
const BASE_PROPER = ["OTP", "PDF", "JPG", "PNG", "AM", "PM", "ID", "I", "OK", "DS"];
const SPACING_PROP = /\b(padding|margin|gap|rowGap|columnGap)(Top|Bottom|Left|Right|Inline|Block|InlineStart|InlineEnd|BlockStart|BlockEnd)?\s*:\s*("[^"]*"|'[^']*'|-?\d+(?:\.\d+)?)/g;
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Union members of a prop type, or null when it isn't a closed literal union. */
export function unionValues(type: string): string[] | null {
  if (/=>|\[\]|\{|<|ReactNode/.test(type)) return null;
  if (type.includes('"')) return [...type.matchAll(/"([^"]*)"/g)].map((m) => m[1]);
  if (!type.includes("|")) return null;
  const parts = type.split("|").map((s) => s.trim());
  if (parts.some((p) => p === "…" || p.endsWith("…"))) return null;
  return parts.every((p) => PRIMITIVES.has(p) || /^\d+$/.test(p)) ? null : parts;
}

const attr = (el: JsxElement, name: string): Attr | undefined => el.attrs.find((a) => a.name === name);
const hasSpread = (el: JsxElement) => el.attrs.some((a) => a.value.kind === "spread");
const strVal = (a?: Attr): string | undefined => (a?.value.kind === "string" ? a.value.value : a?.value.kind === "expr" ? literalOptions(a.value.text)?.[0] : undefined);
const numVal = (a?: Attr): number | undefined => (a?.value.kind === "expr" && /^\d+$/.test(a.value.text) ? Number(a.value.text) : undefined);

const trapApplies = (t: DefaultCopyTrap, el: JsxElement) => {
  if (t.when && !t.when.in.includes(strVal(attr(el, t.when.prop)) ?? t.when.default ?? "\u0000")) return false;
  if (t.unless && new RegExp(t.unless.matches).test(strVal(attr(el, t.unless.prop)) ?? "")) return false;
  return true;
};

type Copy = { text: string; kind: "cta" | "title" | "message" | "helper" | "text"; line: number; component: string; prop?: string };

export function review(source: string, ctx: ReviewContext): Report {
  const P = ctx.profile;
  const file = ctx.filename ?? "<snippet>";
  const catalogue = rulesFor(P);
  const findings: Finding[] = [];
  const add = (rule: string, severity: Severity, line: number, message: string, fix?: string) => {
    const r = catalogue[rule];
    if (!r) return; // turned off in harness.config
    findings.push({ rule, decision: r.decision, category: r.category, severity: r.level ?? severity, message, line, fix });
  };

  if (/ds-quality-ignore-file/.test(source.slice(0, 400))) {
    return { file, findings: [], scores: score([]), pass: true, suppressed: 0, skipped: "ds-quality-ignore-file" };
  }

  const roles = P.roles ?? {};
  const button = roles.button;
  const sheet = roles.sheet;
  const dialog = roles.dialog;
  const toast = roles.toast;
  const overlays = new Set([sheet?.component, dialog?.component, ...(roles.overlays ?? [])].filter(Boolean) as string[]);
  const controls = roles.controls?.length ? roles.controls.join(", ") : "the DS control";
  const ctaProps = new Set(P.copy?.ctaProps ?? []);
  const copyProps = new Set([...ctaProps, ...(P.copy?.copyProps ?? [])]);
  const limits = P.copy?.limits ?? {};
  const proper = [...new Set([...BASE_PROPER, ...(P.copy?.properNouns ?? [])])].sort((a, b) => b.length - a.length);
  const PROPER = new RegExp(`\\b(${proper.map(escapeRe).join("|")})\\b`, "g");
  const currency = P.copy?.currency;
  const currencyWrong = currency ? new RegExp(currency.wrong.join("|")) : null;
  const T = P.tokens ?? { spacingPrefix: "space", grid: 4, basePrefix: "base-", colorExample: "a semantic colour token" };
  const isBarrel = (s: string) => s === P.package || /(^|\/)index(\.js|\.ts)?$/.test(s) || s === "..";

  const parsed = parseTsx(source);
  const registry = new Map(ctx.registry.map((e) => [e.name, e]));
  const tokens = new Set(ctx.tokenNames);
  const extra = new Set(P.extraExports ?? []);
  const spaceRe = new RegExp(`^${escapeRe(T.spacingPrefix)}-(\\d+)$`);
  const maxSpace = Math.max(0, ...ctx.tokenNames.map((n) => Number(n.match(spaceRe)?.[1] ?? 0)));

  // Local name → DS component name, for imports from the barrel.
  const ds = new Map<string, string>();
  for (const [local, { imported, source: from }] of parsed.imports) {
    if (!isBarrel(from)) continue;
    if (registry.has(imported)) ds.set(local, imported);
    else if (!extra.has(imported) && /^[A-Z]/.test(imported)) {
      const line = source.slice(0, source.indexOf(imported)).split("\n").length;
      add("api/unknown-component", "error", line, `\`${imported}\` is not exported by ${P.package}.`, "List the components (registry / list_components) and pick the right one.");
    }
  }

  const els = parsed.elements;
  const ancestors = (el: JsxElement) => {
    const out: JsxElement[] = [];
    for (let p = el.parent; p !== null; p = els[p].parent) out.push(els[p]);
    return out;
  };
  const copies: Copy[] = [];

  for (const el of els) {
    const dsName = ds.get(el.name);
    const entry = dsName ? registry.get(dsName) : undefined;

    // ── API contract ──────────────────────────────────────────────────────────────────────
    if (entry) {
      const props = new Map(entry.props.map((p) => [p.name, p]));
      for (const a of el.attrs) {
        if (a.value.kind === "spread") continue;
        const p = props.get(a.name);
        if (!p) {
          const domish = DOM_PROPS.has(a.name) || /^(aria|data)-/.test(a.name) || /^on[A-Z]/.test(a.name) || a.name === "style";
          if (!domish) add("api/unknown-prop", "error", a.line, `<${dsName}> has no prop \`${a.name}\`.`, `Valid props: ${[...props.keys()].join(", ")}.`);
          continue;
        }
        const allowed = unionValues(p.type);
        if (!allowed) continue;
        const values = a.value.kind === "string" ? [a.value.value] : a.value.kind === "expr" ? literalOptions(a.value.text) : null;
        for (const v of values ?? []) {
          if (!allowed.includes(v)) add("api/invalid-value", "error", a.line, `<${dsName} ${a.name}="${v}"> — not a valid value.`, `One of: ${allowed.map((x) => `"${x}"`).join(" | ")}.`);
        }
      }
      if (!hasSpread(el)) {
        for (const p of entry.props) if (p.required && !attr(el, p.name) && !(p.name === "children" && (el.text.length || !el.selfClosing))) add("api/missing-required", "error", el.line, `<${dsName}> is missing required prop \`${p.name}\`.`);
      }

      const style = attr(el, "style");
      if (style?.value.kind === "expr" && style.value.text.startsWith("{")) {
        add("ux/restyled-component", "error", style.line, `<${dsName} style={{…}}> restyles a DS component.`, "Wrap it in a layout element for spacing; pick a variant/state for appearance.");
      }

      if (!hasSpread(el)) {
        for (const t of P.defaultCopy ?? []) {
          if (t.component !== dsName || attr(el, t.prop) || !trapApplies(t, el)) continue;
          if (t.childrenCount && el.text.length) continue;
          add("copy/placeholder", "error", el.line, `<${dsName}> without \`${t.prop}\` renders its gallery placeholder copy.`, t.fix ?? (t.prop === "helperText" ? 'Pass `helperText=""` to render none.' : `Pass real \`${t.prop}\` copy.`));
        }
      }

      for (const a of el.attrs) {
        if (!copyProps.has(a.name)) continue;
        const vals = a.value.kind === "string" ? [a.value.value] : a.value.kind === "expr" ? (literalOptions(a.value.text) ?? []) : [];
        const kind: Copy["kind"] = ctaProps.has(a.name) ? "cta" : a.name === "message" ? "message" : a.name === "helperText" ? "helper" : ["heading", "title"].includes(a.name) ? "title" : "text";
        for (const v of vals) if (v.trim()) copies.push({ text: v, kind, line: a.line, component: dsName!, prop: a.name });
      }
    }

    const children = [...el.text, ...el.childStrings].filter((t) => t.trim());
    const childKind: Copy["kind"] = button && dsName === button.component ? "cta" : "text";
    for (const t of children) copies.push({ text: t, kind: childKind, line: el.line, component: dsName ?? el.name });

    // ── UX composition ────────────────────────────────────────────────────────────────────
    if (dsName && overlays.has(dsName)) {
      const outer = ancestors(el).find((a) => overlays.has(ds.get(a.name) ?? ""));
      if (outer) add("ux/nested-overlay", "error", el.line, `<${dsName}> is rendered inside <${ds.get(outer.name)}> (line ${outer.line}).`, "Replace the sheet's content (with a back action) or close it and push a page.");
      else if (!el.viaExpr && el.parent !== null) {
        const sib = els.find((o) => o !== el && o.parent === el.parent && !o.viaExpr && overlays.has(ds.get(o.name) ?? "") && o.start < el.start);
        if (sib) add("ux/nested-overlay", "error", el.line, `<${dsName}> is rendered alongside <${ds.get(sib.name)}> (line ${sib.line}) — two overlays at once.`, "Show one overlay at a time (OVL-08).");
      }
    }
    if (sheet && dsName === sheet.component && sheet.maxHeight) {
      const h = numVal(attr(el, sheet.heightProp ?? "height"));
      if (h !== undefined && h > sheet.maxHeight) add("ux/sheet-height", "warn", el.line, `${dsName} height=${h} is clamped to ${sheet.maxHeight}.`, "Content this tall belongs on a page (OVL-01).");
      else if (h === sheet.maxHeight) add("ux/sheet-height", "info", el.line, `${dsName} pinned at its ${sheet.maxHeight}px cap.`, "If the content needs the full cap, check OVL-01 — it may belong on a page.");
    }
    if (toast && dsName === toast.component && strVal(attr(el, toast.typeProp ?? "type")) === (toast.errorValue ?? "Error") && !attr(el, toast.actionProp ?? "action") && !hasSpread(el)) {
      add("ux/snackbar-error-no-action", "warn", el.line, `Error ${dsName} has no action — the user can't recover from it.`, `Add \`${toast.actionProp ?? "action"}="Retry"\`, or move a field error inline (FDB-02).`);
    }
    if (dialog && dsName === dialog.component) {
      const variant = dialog.variantProp ? (strVal(attr(el, dialog.variantProp)) ?? dialog.twoActionVariant) : undefined;
      const label = (strVal(attr(el, dialog.primaryLabelProp ?? "primaryLabel")) ?? "").toLowerCase();
      const heading = (strVal(attr(el, dialog.headingProp ?? "heading")) ?? "").toLowerCase();
      const singleAction = !dialog.twoActionVariant || variant !== dialog.twoActionVariant;
      if ((singleAction && /^(ok|okay|got it|done|close|great)$/.test(label)) || /success|added|saved|applied/.test(heading)) {
        add("ux/dialog-acknowledge-only", "warn", el.line, "Dialog only informs — it blocks the user to say something happened.", `Use ${toast ? `a ${toast.component}` : "a toast"} (OVL-07) or inline status.`);
      }
    }
    if (!dsName && /^(button|input|select|textarea)$/.test(el.name)) {
      const type = strVal(attr(el, "type"));
      if (el.name !== "input" || !["hidden", "file"].includes(type ?? "")) {
        add("ux/raw-control", "warn", el.line, `Raw <${el.name}> in a composition.`, `Use ${controls} or justify with \`// ds-quality-ignore-next-line ux/raw-control: <reason>\`.`);
      }
    }

    // ── Accessibility ─────────────────────────────────────────────────────────────────────
    if (!dsName && /^(div|span|li|p|img|section|article|td|tr)$/.test(el.name) && attr(el, "onClick") && !attr(el, "role")) {
      add("a11y/clickable-div", "error", el.line, `<${el.name} onClick> has no role, focus or keyboard activation.`, `Use ${button ? `a ${button.component}` : "a button"} / native <button>.`);
    }
    if (el.name === "img" && !attr(el, "alt") && !hasSpread(el)) add("a11y/img-alt", "error", el.line, "<img> without alt.", 'Describe it, or `alt=""` if decorative.');
    if (el.name === "button" && !attr(el, "aria-label") && !attr(el, "aria-labelledby") && !attr(el, "title") && !children.length) {
      const kids = els.filter((k) => k.parent === el.id);
      if (kids.length && kids.every((k) => /^(svg|img|Icon|DsIcon)$/.test(k.name))) add("a11y/icon-button-name", "error", el.line, "Icon-only <button> has no accessible name.", `Add aria-label naming the object: "${P.copy?.exampleItem ?? "Remove item from cart"}".`);
    }
  }

  // Multiple primaries per decision area (nearest overlay ancestor, else the JSX root). Needs the
  // config to say what a primary button looks like (roles.button.primary); without it, skip.
  if (button && Object.keys(button.primary ?? {}).length) {
    const primary = Object.entries(button.primary ?? {});
    const areas = new Map<number, JsxElement[]>();
    for (const el of els) {
      if (ds.get(el.name) !== button.component) continue;
      // Absent props take the component default; the primary spec describes the default look.
      const isPrimary = primary.every(([prop, value]) => {
        const a = attr(el, prop);
        if (!a) return true;
        if (a.value.kind === "expr" && !literalOptions(a.value.text)) return false; // dynamic: can't know
        return strVal(a) === value;
      });
      if (!isPrimary) continue;
      const anc = ancestors(el);
      if (anc.some((a) => a.viaExpr) && el.viaExpr) continue; // conditional branch — can't know co-presence
      const area = anc.find((a) => overlays.has(ds.get(a.name) ?? "")) ?? anc[anc.length - 1] ?? el;
      areas.set(area.id, [...(areas.get(area.id) ?? []), el]);
    }
    const look = primary.map(([k, v]) => `${k}="${v}"`).join(" ") || "primary";
    for (const [, btns] of areas) {
      if (btns.length > 1) add("ux/multiple-primary", "warn", btns[1].line, `${btns.length} primary (${look}) buttons in one decision area (lines ${btns.map((b) => b.line).join(", ")}).`, "Keep one primary; step the rest down to a secondary style.");
    }
  }

  // ── Copy ────────────────────────────────────────────────────────────────────────────────
  for (const c of copies) {
    const t = c.text.trim();
    const low = t.toLowerCase().replace(/[.!?…]+$/, "");
    if (/lorem ipsum/i.test(t) || PLACEHOLDER_STRINGS.has(low)) add("copy/placeholder", "error", c.line, `Placeholder copy "${t}" on <${c.component}>.`);
    if (c.kind === "cta" && VAGUE_CTA.has(low)) add("copy/vague-cta", "warn", c.line, `CTA "${t}" names a mechanism, not an outcome.`, 'Verb + object: "Proceed to pay", "Verify and continue".');
    const limit = c.kind === "cta" ? limits.cta : c.kind === "message" ? limits.message : sheet && c.component === sheet.component && c.prop === (sheet.titleProp ?? "title") ? limits.sheetTitle : 0;
    if (limit && t.length > limit) add("copy/cta-length", "warn", c.line, `"${t}" is ${t.length} chars (limit ${limit} for ${c.kind}).`, "Rewrite shorter — truncation at the target width is a bug.");
    if (currency && currencyWrong!.test(t)) add("copy/currency", "error", c.line, `"${t}" — amounts are written ${currency.example}.`, `Use ${currency.symbol}, no space, house digit grouping.`);
    if (c.kind === "cta" || c.kind === "title") {
      const words = t.replace(PROPER, "").split(/\s+/).filter((w) => /^[A-Za-z]/.test(w));
      const capped = words.slice(1).filter((w) => !SMALL_WORDS.has(w.toLowerCase()) && /^[A-Z][a-z]/.test(w));
      if (words.length >= 3 && capped.length >= 2) add("copy/title-case", "warn", c.line, `"${t}" is Title Case.`, "Sentence case: capitalise only the first word and proper nouns.");
      if (c.prop !== "ctaLabel" && words.length >= 2 && words.every((w) => w.length > 1 && w === w.toUpperCase())) add("copy/title-case", "warn", c.line, `"${t}" is ALL CAPS.`, "Sentence case.");
    }
    if (/\b(oops|uh-oh|kindly|successfully)\b/i.test(t) || (/!/.test(t) && c.kind !== "text")) add("copy/tone", "warn", c.line, `"${t}" — filler or exclamation in system copy.`, 'State the fact: "Address saved".');
    if (/\b(invalid|wrong|illegal|incorrect)\b/i.test(t) || /you (entered|failed|did not)/i.test(t)) add("copy/blame", "warn", c.line, `"${t}" blames the user.`, 'Say how to fix it: "Enter a 6-digit pincode".');
  }

  // ── Tokens (source-level) ───────────────────────────────────────────────────────────────
  const sp = T.spacingPrefix;
  source.split("\n").forEach((ln, idx) => {
    const line = idx + 1;
    if (/^\s*(\/\/|\*|import\b)/.test(ln)) return;
    for (const m of ln.matchAll(/(["'`(\s:,])(#[0-9a-fA-F]{3,8})\b/g)) add("tokens/raw-color", "error", line, `Raw colour ${m[2]}.`, `Use a semantic token, e.g. ${T.colorExample}.`);
    for (const m of ln.matchAll(/\brgba?\(\s*\d/g)) add("tokens/raw-color", "error", line, `Raw colour ${m[0]}…).`, "Use a semantic token.");
    for (const m of ln.matchAll(/var\(--([a-z0-9-]+)/g)) {
      const name = m[1];
      if (name.endsWith("-")) continue; // dynamic, e.g. var(--space-${gap})
      if (tokens.size && !tokens.has(name)) add("tokens/unknown-var", "error", line, `--${name} is not a ${P.name} token.`, "Look the token up; never invent token names.");
      else if (T.basePrefix && name.startsWith(T.basePrefix)) add("tokens/base-in-composition", "warn", line, `--${name} is a base palette token.`, "Compositions use semantic tokens (LAY-05).");
    }
    if (!T.grid) return;
    for (const m of ln.matchAll(SPACING_PROP)) {
      const raw = m[3].replace(/^["']|["']$/g, "");
      if (!/^(\s*(-?\d+(\.\d+)?(px)?|var\([^)]*\)|calc\(.*\)|auto|0)\s*)+$/.test(raw)) continue;
      const bare = raw.replace(/var\([^)]*\)/g, " ").replace(/calc\([^)]*\)/g, " ");
      for (const x of bare.matchAll(/(-?\d+(?:\.\d+)?)(px)?/g)) {
        const n = Number(x[1]);
        if (n === 0) continue;
        const prop = `${m[1]}${m[2] ?? ""}`;
        if (Math.abs(n) % T.grid !== 0) add("tokens/off-grid-spacing", "error", line, `${prop}: ${n} is off the ${T.grid}px rhythm.`, `Use var(--${sp}-N) on the ${T.grid}px scale.`);
        else if (tokens.has(`${sp}-${Math.abs(n)}`)) add("tokens/raw-spacing", "warn", line, `${prop}: ${n} should be var(--${sp}-${Math.abs(n)}).`);
        else add("tokens/raw-spacing", "warn", line, `${prop}: ${n} has no --${sp} token${maxSpace ? ` (scale tops out at --${sp}-${maxSpace})` : ""}.`, `Compose from tokens, e.g. calc(var(--${sp}-${maxSpace || "N"}) + …), or question the value.`);
      }
    }
  });

  // ── Suppressions: `ds-quality-ignore-next-line <rule>[, <rule>]: <reason>` ───────────────
  let suppressed = 0;
  const ignores = parsed.comments
    .map((c) => ({ line: c.line + (c.text.split("\n").length - 1) + 1, m: c.text.match(/ds-quality-ignore-next-line\s+([a-z0-9/,\s-]+?)(?::|\*\/|$)/), reason: (c.text.split(/ds-quality-ignore-next-line[^:]*:/)[1] ?? "").replace(/\*\/\s*$/, "").trim() }))
    .filter((x) => x.m);
  const suppressions: { rule: string; line: number; reason: string }[] = [];
  const kept = findings.filter((f) => {
    const ig = ignores.find((ig) => (ig.line === f.line || ig.line + 1 === f.line) && ig.m![1].split(/[,\s]+/).some((r) => r && (r === f.rule || f.rule.startsWith(r.replace(/\*$/, "")))));
    if (ig) {
      suppressed++;
      suppressions.push({ rule: f.rule, line: f.line, reason: ig.reason });
    }
    return !ig;
  });

  if (parsed.error) kept.push({ rule: "parse", decision: "—", category: "api", severity: "info", message: `Partial parse: ${parsed.error}. JSX checks after this point were skipped.`, line: 0 });
  kept.sort((a, b) => a.line - b.line || a.rule.localeCompare(b.rule));
  const seen = new Set<string>();
  const unique = kept.filter((f) => {
    const k = `${f.line}|${f.rule}|${f.message}`;
    return seen.has(k) ? false : (seen.add(k), true);
  });
  return { file, findings: unique, scores: score(unique), pass: !unique.some((f) => f.severity === "error"), suppressed, suppressions };
}

function score(findings: Finding[]): Report["scores"] {
  const cats: Category[] = ["api", "tokens", "copy", "ux", "a11y"];
  const out = {} as Report["scores"];
  for (const c of cats) {
    const fs = findings.filter((f) => f.category === c);
    out[c] = Math.max(0, 100 - 20 * fs.filter((f) => f.severity === "error").length - 5 * fs.filter((f) => f.severity === "warn").length);
  }
  out.overall = Math.round(cats.reduce((n, c) => n + out[c], 0) / cats.length);
  return out;
}

export function formatReports(reports: Report[], opts: { verbose?: boolean } = {}): string {
  const icon = { error: "✖", warn: "▲", info: "·" } as const;
  const out: string[] = [];
  for (const r of reports) {
    if (r.skipped && !opts.verbose) continue;
    out.push(`${r.pass ? "PASS" : "FAIL"} ${r.file}  — score ${r.scores.overall} (api ${r.scores.api} · tokens ${r.scores.tokens} · copy ${r.scores.copy} · ux ${r.scores.ux} · a11y ${r.scores.a11y})${r.suppressed ? ` · ${r.suppressed} suppressed` : ""}${r.skipped ? ` · skipped (${r.skipped})` : ""}`);
    for (const f of r.findings) {
      if (f.severity === "info" && !opts.verbose) continue;
      out.push(`  ${icon[f.severity]} L${f.line} ${f.rule} [${f.decision}] ${f.message}${f.fix ? `\n      → ${f.fix}` : ""}`);
    }
  }
  return out.join("\n");
}
