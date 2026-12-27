// GENERATED — copy of packages/quality/src/review.ts. Edit the original, then run: node scripts/sync-quality-vendor.mjs
// Dopamine2.0 deterministic design-quality checks.
//
// Pure: (source, context) → findings. No fs, no network, no dependencies — the same engine runs in
// the CLI (`npm run ds:check`), the Claude Code PostToolUse hook, the test suite, and the MCP
// `review_code` tool (stdio + edge). Every finding cites the decision ID it enforces
// (guidelines/decisions/*.md), so a failure always points at the human-readable rule.

import { parseTsx, literalOptions, type JsxElement, type Attr } from "./jsx.js";

export type Severity = "error" | "warn" | "info";
export type Category = "api" | "tokens" | "copy" | "ux" | "a11y";

export type Finding = {
  rule: string; // e.g. "ux/nested-overlay"
  decision: string; // e.g. "OVL-02"
  category: Category;
  severity: Severity;
  message: string;
  line: number;
  fix?: string;
};

export type RegistryEntry = { name: string; props: { name: string; type: string; required?: boolean }[] };

export type ReviewContext = {
  registry: RegistryEntry[];
  /** CSS custom property names that exist (without the leading `--`). */
  tokenNames: string[];
  /** Non-component barrel exports that are legitimate to import. */
  extraExports?: string[];
  filename?: string;
};

export type Report = {
  file: string;
  findings: Finding[];
  scores: Record<Category | "overall", number>;
  pass: boolean;
  suppressed: number;
  /** Each honoured suppression and its stated reason — the learner mines these for DS gaps and wrong rules. */
  suppressions?: { rule: string; line: number; reason: string }[];
  skipped?: string;
};

// ── Rule catalogue: id → decision + category (single source for docs and the MCP) ─────────────
export const RULES: Record<string, { decision: string; category: Category; summary: string }> = {
  "api/unknown-component": { decision: "AGENTS", category: "api", summary: "Imported a component the DS doesn't export." },
  "api/unknown-prop": { decision: "AGENTS", category: "api", summary: "Prop isn't part of the component's contract." },
  "api/invalid-value": { decision: "AGENTS", category: "api", summary: "Literal isn't one of the prop's documented union values." },
  "api/missing-required": { decision: "AGENTS", category: "api", summary: "A required prop is missing." },
  "tokens/raw-color": { decision: "LAY-05", category: "tokens", summary: "Hard-coded colour instead of a semantic token." },
  "tokens/unknown-var": { decision: "LAY-01", category: "tokens", summary: "CSS variable that doesn't exist in tokens.css." },
  "tokens/off-grid-spacing": { decision: "LAY-01", category: "tokens", summary: "Spacing not on the 4px rhythm." },
  "tokens/raw-spacing": { decision: "LAY-01", category: "tokens", summary: "On-grid raw spacing that should be a --space token." },
  "tokens/base-in-composition": { decision: "LAY-05", category: "tokens", summary: "Base palette token used in a composition." },
  "ux/nested-overlay": { decision: "OVL-02", category: "ux", summary: "Sheet/dialog rendered inside or alongside another." },
  "ux/sheet-height": { decision: "OVL-10", category: "ux", summary: "Sheet pinned at or beyond its 600px cap." },
  "ux/multiple-primary": { decision: "ACT-01", category: "ux", summary: "More than one Fill/Primary button in a decision area." },
  "ux/snackbar-error-no-action": { decision: "OVL-07", category: "ux", summary: "Error snackbar without a recovery action." },
  "ux/dialog-acknowledge-only": { decision: "OVL-06", category: "ux", summary: "Dialog used to inform, with only an acknowledgement." },
  "ux/restyled-component": { decision: "LAY-09", category: "ux", summary: "DS component restyled through a style object." },
  "ux/raw-control": { decision: "ACT-10", category: "ux", summary: "Hand-rolled control where a DS control exists." },
  "copy/placeholder": { decision: "CPY-05", category: "copy", summary: "Placeholder or DS-default copy would ship." },
  "copy/vague-cta": { decision: "ACT-03", category: "copy", summary: "CTA names a mechanism, not an outcome." },
  "copy/cta-length": { decision: "CPY-08", category: "copy", summary: "Label/title/message too long for 360px." },
  "copy/currency": { decision: "CPY-02", category: "copy", summary: "Rupee amount not formatted as ₹1,299." },
  "copy/title-case": { decision: "CPY-01", category: "copy", summary: "Title Case or ALL CAPS instead of sentence case." },
  "copy/tone": { decision: "CPY-04", category: "copy", summary: "Filler, exclamation or 'Oops' in system copy." },
  "copy/blame": { decision: "FDB-06", category: "copy", summary: "Error copy blames the user instead of saying how to fix it." },
  "a11y/clickable-div": { decision: "A11Y-01", category: "a11y", summary: "Click handler on a non-interactive element." },
  "a11y/img-alt": { decision: "A11Y-02", category: "a11y", summary: "Image without alt text." },
  "a11y/icon-button-name": { decision: "A11Y-03", category: "a11y", summary: "Icon-only button without an accessible name." }
};

const DOM_PROPS = new Set(["key", "ref", "className", "id", "role", "tabIndex", "title", "hidden", "lang", "dir", "slot", "autoFocus", "disabled", "children"]);
const DEFAULT_EXTRA_EXPORTS = ["Icon", "CarePlanBadge", "PageHeaderStatusBar", "tokens", "BOTTOMSHEET_MIN_HEIGHT", "BOTTOMSHEET_MAX_HEIGHT"];
const PRIMITIVES = new Set(["string", "number", "boolean", "ReactNode", "null", "undefined"]);
const OVERLAYS = new Set(["Bottomsheet", "Dialog"]);
const isBarrel = (s: string) => s === "@dopamine2.0/ui" || /(^|\/)index(\.js|\.ts)?$/.test(s) || s === "..";

/** Union members of a prop type, or null when it isn't a closed literal union. */
export function unionValues(type: string): string[] | null {
  if (/=>|\[\]|\{|<|ReactNode/.test(type)) return null;
  if (type.includes('"')) return [...type.matchAll(/"([^"]*)"/g)].map((m) => m[1]);
  if (!type.includes("|")) return null;
  const parts = type.split("|").map((s) => s.trim());
  if (parts.some((p) => p === "…" || p.endsWith("…"))) return null; // manifest abbreviations
  return parts.every((p) => PRIMITIVES.has(p) || /^\d+$/.test(p)) ? null : parts;
}

const attr = (el: JsxElement, name: string): Attr | undefined => el.attrs.find((a) => a.name === name);
const hasSpread = (el: JsxElement) => el.attrs.some((a) => a.value.kind === "spread");
const strVal = (a?: Attr): string | undefined => (a?.value.kind === "string" ? a.value.value : a?.value.kind === "expr" ? literalOptions(a.value.text)?.[0] : undefined);
const numVal = (a?: Attr): number | undefined => (a?.value.kind === "expr" && /^\d+$/.test(a.value.text) ? Number(a.value.text) : undefined);

// Copy that DS components render when a prop is omitted — gallery placeholders that must not ship.
// [component, prop, applies?(el)] — `applies` narrows to variants where the default is visible.
const DEFAULT_COPY_TRAPS: [string, string, (el: JsxElement) => boolean][] = [
  ["Dialog", "heading", () => true],
  ["Dialog", "description", () => true],
  ["Dialog", "primaryLabel", () => true],
  ["Dialog", "secondaryLabel", (el) => (strVal(attr(el, "variant")) ?? "image-2cta") === "image-2cta"],
  ["PageHeader", "heading", (el) => ["Dropdown", "HIH", "FamilyHub"].includes(strVal(attr(el, "usage")) ?? "Floating")],
  ["PageHeader", "subtitle", (el) => ["Dropdown", "HIH", "FamilyHub"].includes(strVal(attr(el, "usage")) ?? "Floating")],
  ["InputField", "label", (el) => !/OTP/.test(strVal(attr(el, "type")) ?? "")],
  ["InputField", "helperText", (el) => !/OTP/.test(strVal(attr(el, "type")) ?? "")],
  ["InputField", "value", (el) => !/OTP/.test(strVal(attr(el, "type")) ?? "")],
  ["Radio", "label", () => true],
  ["SearchBar", "placeholder", (el) => (strVal(attr(el, "state")) ?? "Default") === "Default"],
  ["SearchBar", "value", (el) => strVal(attr(el, "state")) === "typing"],
  ["Stepper", "helperText", () => true]
];
const PLACEHOLDER_STRINGS = new Set(["heading", "button", "label", "option", "subtitle", "title", "text here", "text goes here", "description", "placeholder"]);

const VAGUE_CTA = new Set(["submit", "ok", "okay", "yes", "no", "click here", "here", "go", "next", "proceed", "tap here", "press here", "click"]);
const SMALL_WORDS = new Set(["a", "an", "and", "as", "at", "by", "for", "in", "of", "on", "or", "the", "to", "via", "with", "from"]);
const PROPER = /\b(Care Plan|Tata 1mg|1mg|OTP|Rx|MRP|PDF|JPG|PNG|AM|PM|UPI|ID|I|COD|GST|DS|Dopamine)\b/g;
const CTA_PROPS = new Set(["primaryLabel", "secondaryLabel", "action", "ctaLabel", "addLabel"]);
const COPY_PROPS = new Set([...CTA_PROPS, "message", "heading", "title", "subtitle", "description", "helperText", "label", "placeholder", "hint"]);
const SPACING_PROP = /\b(padding|margin|gap|rowGap|columnGap)(Top|Bottom|Left|Right|Inline|Block|InlineStart|InlineEnd|BlockStart|BlockEnd)?\s*:\s*("[^"]*"|'[^']*'|-?\d+(?:\.\d+)?)/g;

type Copy = { text: string; kind: "cta" | "title" | "message" | "helper" | "text"; line: number; component: string; prop?: string };

export function review(source: string, ctx: ReviewContext): Report {
  const file = ctx.filename ?? "<snippet>";
  const findings: Finding[] = [];
  const add = (rule: string, severity: Severity, line: number, message: string, fix?: string) => {
    const r = RULES[rule];
    findings.push({ rule, decision: r.decision, category: r.category, severity, message, line, fix });
  };

  if (/ds-quality-ignore-file/.test(source.slice(0, 400))) {
    return { file, findings: [], scores: score([]), pass: true, suppressed: 0, skipped: "ds-quality-ignore-file" };
  }

  const parsed = parseTsx(source);
  const registry = new Map(ctx.registry.map((e) => [e.name, e]));
  const tokens = new Set(ctx.tokenNames);
  const extra = new Set(ctx.extraExports ?? DEFAULT_EXTRA_EXPORTS);

  // Local name → DS component name, for imports from the barrel.
  const ds = new Map<string, string>();
  for (const [local, { imported, source: from }] of parsed.imports) {
    if (!isBarrel(from)) continue;
    if (registry.has(imported)) ds.set(local, imported);
    else if (!extra.has(imported) && /^[A-Z]/.test(imported)) {
      const line = source.slice(0, source.indexOf(imported)).split("\n").length;
      add("api/unknown-component", "error", line, `\`${imported}\` is not exported by @dopamine2.0/ui.`, "Use `list_components` / `search_components` to find the right component.");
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

      // Restyling a DS component (Button's `style` is its content construct, a string union).
      const style = attr(el, "style");
      if (style?.value.kind === "expr" && style.value.text.startsWith("{")) {
        add("ux/restyled-component", "error", style.line, `<${dsName} style={{…}}> restyles a DS component.`, "Wrap it in a layout element for spacing; pick a variant/state for appearance.");
      }

      // Default-copy traps
      if (!hasSpread(el)) {
        for (const [comp, prop, applies] of DEFAULT_COPY_TRAPS) {
          if (comp !== dsName || attr(el, prop) || !applies(el)) continue;
          if (prop === "label" && comp === "Radio" && el.text.length) continue;
          add("copy/placeholder", "error", el.line, `<${dsName}> without \`${prop}\` renders its gallery placeholder copy.`, prop === "helperText" ? 'Pass `helperText=""` to render none.' : `Pass real \`${prop}\` copy.`);
        }
      }

      // Copy collection
      for (const a of el.attrs) {
        if (!COPY_PROPS.has(a.name)) continue;
        const vals = a.value.kind === "string" ? [a.value.value] : a.value.kind === "expr" ? (literalOptions(a.value.text) ?? []) : [];
        const kind: Copy["kind"] = CTA_PROPS.has(a.name) ? "cta" : a.name === "message" ? "message" : a.name === "helperText" ? "helper" : ["heading", "title"].includes(a.name) ? "title" : "text";
        for (const v of vals) if (v.trim()) copies.push({ text: v, kind, line: a.line, component: dsName!, prop: a.name });
      }
    }

    const children = [...el.text, ...el.childStrings].filter((t) => t.trim());
    const childKind: Copy["kind"] = dsName === "Button" ? "cta" : "text";
    for (const t of children) copies.push({ text: t, kind: childKind, line: el.line, component: dsName ?? el.name });

    // ── UX composition ────────────────────────────────────────────────────────────────────
    if (dsName && OVERLAYS.has(dsName)) {
      const outer = ancestors(el).find((a) => OVERLAYS.has(ds.get(a.name) ?? ""));
      if (outer) add("ux/nested-overlay", "error", el.line, `<${dsName}> is rendered inside <${ds.get(outer.name)}> (line ${outer.line}).`, "Replace the sheet's content (with backButton) or close it and push a page.");
      else if (!el.viaExpr && el.parent !== null) {
        const sib = els.find((o) => o !== el && o.parent === el.parent && !o.viaExpr && OVERLAYS.has(ds.get(o.name) ?? "") && o.start < el.start);
        if (sib) add("ux/nested-overlay", "error", el.line, `<${dsName}> is rendered alongside <${ds.get(sib.name)}> (line ${sib.line}) — two overlays at once.`, "Show one overlay at a time (OVL-08).");
      }
    }
    if (dsName === "Bottomsheet") {
      const h = numVal(attr(el, "height"));
      if (h !== undefined && h > 600) add("ux/sheet-height", "warn", el.line, `Bottomsheet height=${h} is clamped to 600.`, "Content this tall belongs on a page (OVL-01).");
      else if (h === 600) add("ux/sheet-height", "info", el.line, "Bottomsheet pinned at its 600px cap.", "If the content needs the full cap, check OVL-01 — it may belong on a page.");
    }
    if (dsName === "Snackbar" && strVal(attr(el, "type")) === "Error" && !attr(el, "action") && !hasSpread(el)) {
      add("ux/snackbar-error-no-action", "warn", el.line, "Error snackbar has no action — the user can't recover from it.", 'Add `action="Retry"`, or move a field error inline (FDB-02).');
    }
    if (dsName === "Dialog") {
      const variant = strVal(attr(el, "variant")) ?? "image-2cta";
      const label = (strVal(attr(el, "primaryLabel")) ?? "").toLowerCase();
      const heading = (strVal(attr(el, "heading")) ?? "").toLowerCase();
      if ((variant !== "image-2cta" && /^(ok|okay|got it|done|close|great)$/.test(label)) || /success|added|saved|applied/.test(heading)) {
        add("ux/dialog-acknowledge-only", "warn", el.line, "Dialog only informs — it blocks the user to say something happened.", "Use a Snackbar (OVL-07) or inline status.");
      }
    }
    if (!dsName && /^(button|input|select|textarea)$/.test(el.name)) {
      const type = strVal(attr(el, "type"));
      if (el.name !== "input" || !["hidden", "file"].includes(type ?? "")) {
        add("ux/raw-control", "warn", el.line, `Raw <${el.name}> in a composition.`, "Use the DS control (Button, InputField, Checkbox, Radio, Toggle…) or justify with `// ds-quality-ignore-next-line ux/raw-control: <reason>`.");
      }
    }

    // ── Accessibility ─────────────────────────────────────────────────────────────────────
    if (!dsName && /^(div|span|li|p|img|section|article|td|tr)$/.test(el.name) && attr(el, "onClick") && !attr(el, "role")) {
      add("a11y/clickable-div", "error", el.line, `<${el.name} onClick> has no role, focus or keyboard activation.`, "Use a Button / native <button>, or the kit `Tappable` wrapper.");
    }
    if (el.name === "img" && !attr(el, "alt") && !hasSpread(el)) add("a11y/img-alt", "error", el.line, "<img> without alt.", 'Describe it, or `alt=""` if decorative.');
    if (el.name === "button" && !attr(el, "aria-label") && !attr(el, "aria-labelledby") && !attr(el, "title") && !children.length) {
      const kids = els.filter((k) => k.parent === el.id);
      if (kids.length && kids.every((k) => /^(svg|img|Icon|DsIcon)$/.test(k.name))) add("a11y/icon-button-name", "error", el.line, "Icon-only <button> has no accessible name.", 'Add aria-label naming the object: "Remove Dolo 650 from cart".');
    }
  }

  // Multiple primaries per decision area (nearest overlay ancestor, else the JSX root).
  const areas = new Map<number, JsxElement[]>();
  for (const el of els) {
    if (ds.get(el.name) !== "Button") continue;
    const t = attr(el, "type");
    const s = attr(el, "state");
    const tv = t ? strVal(t) : "Fill";
    const sv = s ? strVal(s) : "Primary";
    if (tv !== "Fill" || sv !== "Primary" || (s && s.value.kind === "expr" && !literalOptions(s.value.text))) continue;
    const anc = ancestors(el);
    if (anc.some((a) => a.viaExpr) && el.viaExpr) continue; // conditional branch — can't know co-presence
    const area = anc.find((a) => OVERLAYS.has(ds.get(a.name) ?? "")) ?? anc[anc.length - 1] ?? el;
    areas.set(area.id, [...(areas.get(area.id) ?? []), el]);
  }
  for (const [, btns] of areas) {
    if (btns.length > 1) add("ux/multiple-primary", "warn", btns[1].line, `${btns.length} Fill/Primary buttons in one decision area (lines ${btns.map((b) => b.line).join(", ")}).`, 'Keep one Fill; step the rest down to type="Outline" or "Ghost".');
  }

  // ── Copy ────────────────────────────────────────────────────────────────────────────────
  for (const c of copies) {
    const t = c.text.trim();
    const low = t.toLowerCase().replace(/[.!?…]+$/, "");
    if (/lorem ipsum/i.test(t) || PLACEHOLDER_STRINGS.has(low)) add("copy/placeholder", "error", c.line, `Placeholder copy "${t}" on <${c.component}>.`);
    if (c.kind === "cta" && VAGUE_CTA.has(low)) add("copy/vague-cta", "warn", c.line, `CTA "${t}" names a mechanism, not an outcome.`, 'Verb + object: "Proceed to pay", "Verify and continue".');
    const limit = c.kind === "cta" ? 32 : c.kind === "message" ? 60 : c.component === "Bottomsheet" && c.prop === "title" ? 28 : 0;
    if (limit && t.length > limit) add("copy/cta-length", "warn", c.line, `"${t}" is ${t.length} chars (limit ${limit} for ${c.kind}).`, "Rewrite shorter — truncation at 360px is a bug.");
    if (/\bRs\.?\s?\d|\bINR\s?\d|₹\s+\d|\d\s?\/-/.test(t)) add("copy/currency", "error", c.line, `"${t}" — rupees are written ₹1,299.`, "₹, no space, Indian digit grouping.");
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
  const lines = source.split("\n");
  lines.forEach((ln, idx) => {
    const line = idx + 1;
    if (/^\s*(\/\/|\*|import\b)/.test(ln)) return;
    for (const m of ln.matchAll(/(["'`(\s:,])(#[0-9a-fA-F]{3,8})\b/g)) add("tokens/raw-color", "error", line, `Raw colour ${m[2]}.`, "Use a semantic token, e.g. var(--semantic-color-background-subtle).");
    for (const m of ln.matchAll(/\brgba?\(\s*\d/g)) add("tokens/raw-color", "error", line, `Raw colour ${m[0]}…).`, "Use a semantic token.");
    for (const m of ln.matchAll(/var\(--([a-z0-9-]+)/g)) {
      const name = m[1];
      if (name.endsWith("-")) continue; // dynamic, e.g. var(--space-${gap})
      if (tokens.size && !tokens.has(name)) add("tokens/unknown-var", "error", line, `--${name} is not a Dopamine2.0 token.`, "Check `get_tokens`; never invent token names.");
      else if (name.startsWith("base-")) add("tokens/base-in-composition", "warn", line, `--${name} is a base palette token.`, "Compositions use semantic tokens (LAY-05).");
    }
    for (const m of ln.matchAll(SPACING_PROP)) {
      const raw = m[3].replace(/^["']|["']$/g, "");
      // Only CSS-length-shaped values: a data field that happens to be called `gap` is not spacing.
      if (!/^(\s*(-?\d+(\.\d+)?(px)?|var\([^)]*\)|calc\(.*\)|auto|0)\s*)+$/.test(raw)) continue;
      // Tokens and calc() are on-system by construction; read only the bare numbers around them.
      const bare = raw.replace(/var\([^)]*\)/g, " ").replace(/calc\([^)]*\)/g, " ");
      for (const x of bare.matchAll(/(-?\d+(?:\.\d+)?)(px)?/g)) {
        const n = Number(x[1]);
        if (n === 0) continue;
        const prop = `${m[1]}${m[2] ?? ""}`;
        if (Math.abs(n) % 4 !== 0) add("tokens/off-grid-spacing", "error", line, `${prop}: ${n} is off the 4px rhythm.`, "Use var(--space-N) on the 4px scale.");
        else if (tokens.has(`space-${Math.abs(n)}`)) add("tokens/raw-spacing", "warn", line, `${prop}: ${n} should be var(--space-${Math.abs(n)}).`);
        else add("tokens/raw-spacing", "warn", line, `${prop}: ${n} has no --space token (scale tops out at --space-40).`, "Compose from tokens, e.g. calc(var(--space-40) + var(--space-32)), or question the value.");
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
  // De-duplicate identical findings on the same line.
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

/** Markdown rendering of reports — used by the CLI, the hook and the MCP. */
export function formatReports(reports: Report[], opts: { verbose?: boolean } = {}): string {
  const icon = { error: "✖", warn: "▲", info: "·" } as const;
  const out: string[] = [];
  for (const r of reports) {
    if (r.skipped && !opts.verbose) continue;
    const head = `${r.pass ? "PASS" : "FAIL"} ${r.file}  — score ${r.scores.overall} (api ${r.scores.api} · tokens ${r.scores.tokens} · copy ${r.scores.copy} · ux ${r.scores.ux} · a11y ${r.scores.a11y})${r.suppressed ? ` · ${r.suppressed} suppressed` : ""}${r.skipped ? ` · skipped (${r.skipped})` : ""}`;
    out.push(head);
    for (const f of r.findings) {
      if (f.severity === "info" && !opts.verbose) continue;
      out.push(`  ${icon[f.severity]} L${f.line} ${f.rule} [${f.decision}] ${f.message}${f.fix ? `\n      → ${f.fix}` : ""}`);
    }
  }
  return out.join("\n");
}
