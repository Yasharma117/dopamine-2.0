// The content model: the four kinds of knowledge a design system accumulates, as plain markdown a
// designer can edit, with just enough structure for machines to read.
//
//   decisions/<area>.md   rules — `## OVL-02 · Title` + a meta line of `key: value` code spans
//   recipes/<slug>.md     end-to-end workflows with fixed sections
//   components/<Name>.md  usage docs per component (props come from code, not from here)
//   feedback/INBOX.md     lessons waiting for a human to promote them
//
// Pure string → data, so the CLI, tests, an MCP server or a docs site all read one shape.

export type DecisionStatus = "proposed" | "active" | "deprecated" | "retired";

export type Decision = {
  id: string; // OVL-02
  area: string; // overlays
  title: string;
  severity: "error" | "warn" | "info" | "retired";
  /** Lifecycle: preset rules arrive `proposed` until the team adopts them. Default `active`. */
  status: DecisionStatus;
  check?: string; // checker rule id that enforces it
  reviewer?: string; // reviewer agent that owns it
  owner?: string;
  since?: string;
  reviewBy?: string; // YYYY-MM-DD
  source?: string; // where it came from: "preset:core@1", "FB-04", "research 2026-03"
  body: string;
};

const metaOf = (line: string, k: string) => line.match(new RegExp("`" + k + ":\\s*([^`]+)`"))?.[1].trim();

export function parseDecisions(area: string, md: string): Decision[] {
  const out: Decision[] = [];
  const parts = md.split(/^## (?=[A-Z0-9]+-\d+ · )/m).slice(1);
  for (const part of parts) {
    const nl = part.indexOf("\n");
    const head = part.slice(0, nl).trim();
    const m = head.match(/^([A-Z0-9]+-\d+) · (.+)$/);
    if (!m) continue;
    let rest = part.slice(nl + 1);
    const stop = rest.search(/^## /m);
    if (stop >= 0) rest = rest.slice(0, stop);
    const metaLine = rest.split("\n").find((l) => l.includes("`severity:")) ?? "";
    const meta = (k: string) => metaOf(metaLine, k);
    const body = rest.replace(metaLine, "").replace(/\n-{3,}\s*$/, "").trim();
    const severity = (meta("severity") as Decision["severity"]) ?? "info";
    out.push({
      id: m[1],
      area,
      title: m[2].trim(),
      severity,
      status: (meta("status") as DecisionStatus) ?? (severity === "retired" ? "retired" : "active"),
      check: meta("check"),
      reviewer: meta("reviewer"),
      owner: meta("owner"),
      since: meta("since"),
      reviewBy: meta("review-by"),
      source: meta("source"),
      body
    });
  }
  return out;
}

/** Area prefix used by a decisions file (`OVL` for overlays.md), from its first rule. */
export const areaPrefix = (md: string) => md.match(/^## ([A-Z0-9]+)-\d+ · /m)?.[1];

export function nextDecisionId(prefix: string, existing: Decision[]): string {
  const n = Math.max(0, ...existing.filter((d) => d.id.startsWith(prefix + "-")).map((d) => Number(d.id.split("-").pop())));
  return `${prefix}-${String(n + 1).padStart(2, "0")}`;
}

// ── Recipes ────────────────────────────────────────────────────────────────────────────────
/** Sections every recipe must have — the doctor reports the missing ones. */
export const RECIPE_SECTIONS = ["Job", "Steps", "State matrix", "Copy deck", "Anti-patterns"] as const;

export type Recipe = { slug: string; title: string; sections: string[]; missing: string[]; decisions: string[]; components: string[] };

export function parseRecipe(slug: string, md: string, componentNames: string[] = []): Recipe {
  const title = md.match(/^# (.+)$/m)?.[1].trim() ?? slug;
  const sections = [...md.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
  // A section is a `## Heading` or a lead-in paragraph (`**Job.** …`).
  const has = (s: string) => sections.some((x) => x.toLowerCase().startsWith(s.toLowerCase())) || new RegExp(`^\\*\\*${s}[.:]\\*\\*`, "mi").test(md);
  const missing = RECIPE_SECTIONS.filter((s) => !has(s));
  const decisions = [...new Set([...md.matchAll(/\b([A-Z][A-Z0-9]{1,4}-\d{2})\b/g)].map((m) => m[1]))].filter((id) => !/^(GAP|FB)-/.test(id));
  const components = componentNames.filter((n) => new RegExp(`\\b${n}\\b`).test(md));
  return { slug, title, sections, missing, decisions, components };
}

// ── Feedback inbox ─────────────────────────────────────────────────────────────────────────
export type InboxItem = { id: string; title: string; status: string; section: string };

export function parseInbox(md: string): InboxItem[] {
  const out: InboxItem[] = [];
  let section = "";
  for (const block of md.split(/^(?=##+ )/m)) {
    const h2 = block.match(/^## (.+)$/m);
    if (h2 && !/^### /.test(block)) section = h2[1].trim();
    const h3 = block.match(/^### ((?:GAP|FB)-\d+)\s*[·—:-]\s*(.+)$/m);
    if (!h3) continue;
    const status = block.match(/\*\*status:?\*\*:?\s*([a-z-]+)/i)?.[1].toLowerCase() ?? block.match(/`status:\s*([^`]+)`/)?.[1].trim() ?? "open";
    out.push({ id: h3[1], title: h3[2].trim(), status, section });
  }
  return out;
}

export const nextInboxId = (prefix: "GAP" | "FB", items: InboxItem[]) =>
  `${prefix}-${String(Math.max(0, ...items.filter((i) => i.id.startsWith(prefix)).map((i) => Number(i.id.split("-")[1]))) + 1).padStart(2, "0")}`;

// ── Components ─────────────────────────────────────────────────────────────────────────────
export const COMPONENT_SECTIONS = ["Use when", "Don't use when", "Accessibility"] as const;

export const slugOf = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Z])([A-Z][a-z])/g, "$1-$2").toLowerCase();

/** Equivalent ways teams write each judgement section (heading or bold lead-in). */
const SECTION_FORMS: Record<(typeof COMPONENT_SECTIONS)[number], RegExp> = {
  "Use when": /^(#{2,3} (use when|when to use|usage)\b|\*\*(do|use when|when to use)\*\*)/im,
  "Don't use when": /^(#{2,3} (don'?t use when|do not use when|when not to use|avoid)\b|\*\*(don'?t|do not|avoid|don'?t use when)\*\*)/im,
  Accessibility: /^#{2,3} (accessibility|a11y)\b/im
};

/** Sections a component doc lacks. A section that holds only the scaffold's placeholders (lines
 *  with "…") counts as missing: `add component` must not be able to fake coverage. */
export function docMissing(md: string): string[] {
  const text = md.replace(/[’]/g, "'");
  return COMPONENT_SECTIONS.filter((s) => {
    const m = SECTION_FORMS[s].exec(text);
    if (!m) return true;
    const rest = text.slice(m.index + m[0].length);
    const firstLine = rest.split("\n")[0];
    const stop = m[0].startsWith("#") ? /^#{1,3} /m : /^(?:#{1,3} |\*\*[^*\n]+\*\*\s*$)/m;
    const body = [firstLine, ...rest.split("\n").slice(1).join("\n").split(stop)[0].split("\n")];
    return !body.some((l) => !l.includes("…") && /[A-Za-z]{3,}/.test(l.replace(/^[#*\s]*(use when|don'?t use when|accessibility|do|don'?t)\b[*:.\s]*/i, "")));
  });
}

/** Public component names exported by a barrel file (`export { A, B } from "./A"`). */
export function barrelExports(src: string): string[] {
  const out = new Set<string>();
  for (const m of src.matchAll(/export\s*\{([^}]*)\}\s*from/g)) {
    if (/^\s*export\s+type/.test(m[0])) continue;
    for (const part of m[1].split(",")) {
      const name = part.trim().split(/\s+as\s+/).pop()!.trim();
      if (/^[A-Z][A-Za-z0-9]*$/.test(name)) out.add(name);
    }
  }
  for (const m of src.matchAll(/export\s+(?:const|function)\s+([A-Z][A-Za-z0-9]*)/g)) out.add(m[1]);
  return [...out];
}
