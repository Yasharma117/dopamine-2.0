// GENERATED — copy of packages/quality/src/decisions.ts. Edit the original, then run: node scripts/sync-quality-vendor.mjs
// Parses guidelines/decisions/*.md — the machine-read rule format documented in that folder's README.
// Pure string → data so the registry generator, the learner, tests and the MCP all agree on one shape.
export type Decision = {
  id: string; // OVL-02
  area: string; // overlays
  title: string;
  severity: "error" | "warn" | "info" | "retired";
  check?: string; // packages/quality rule id that enforces it
  reviewer?: string; // council agent that owns it
  body: string; // markdown after the meta line, up to the next rule
};

export function parseDecisions(area: string, md: string): Decision[] {
  const out: Decision[] = [];
  const parts = md.split(/^## (?=[A-Z0-9]+-\d+ · )/m).slice(1);
  for (const part of parts) {
    const nl = part.indexOf("\n");
    const head = part.slice(0, nl).trim();
    const m = head.match(/^([A-Z0-9]+-\d+) · (.+)$/);
    if (!m) continue;
    // A rule's body ends at the next level-2 heading that isn't a rule ("## The overlay decision…").
    let rest = part.slice(nl + 1);
    const stop = rest.search(/^## /m);
    if (stop >= 0) rest = rest.slice(0, stop);
    const metaLine = rest.split("\n").find((l) => l.includes("`severity:")) ?? "";
    const meta = (k: string) => metaLine.match(new RegExp("`" + k + ":\\s*([^`]+)`"))?.[1].trim();
    const body = rest.replace(metaLine, "").replace(/\n-{3,}\s*$/, "").trim();
    out.push({ id: m[1], area, title: m[2].trim(), severity: (meta("severity") as Decision["severity"]) ?? "info", check: meta("check"), reviewer: meta("reviewer"), body });
  }
  return out;
}
