// The learning half of the feedback loop: turns evidence into a triage report for /ds-learn.
//
//   ds-harness learn            # markdown report → stdout + <out>/learn-report.md
//   ds-harness learn --json
//
// Evidence it reads (all local, nothing leaves the machine):
//   1. <content>/feedback/INBOX.md                human + agent notes, by status
//   2. suppressions in source                   every `ds-quality-ignore-next-line`, `data-ds-bleed`,
//                                               and disabled axe rule — each is a DS gap or a wrong rule
//   3. <out>/history.jsonl                      which rules keep firing (agents keep making that mistake)
//   4. <content>/decisions/*.md × RULES × evals coverage: rules with no check, checks with no fixture
//
// It recommends; it never edits rules. Promotion is a human decision made through the ds-learn skill.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import type { Decision } from "../engine/content.js";
import { rulesFor } from "../engine/review.js";
import type { Profile } from "../config.js";
import { decisions as loadDecisions } from "../project.js";

const read = (p: string) => (existsSync(p) ? readFileSync(p, "utf8") : "");

// ── 1. Inbox ───────────────────────────────────────────────────────────────────────────────
type InboxItem = { id: string; title: string; status: string; kind: string; refs: string[]; raised: string };
function parseInbox(md: string): { items: InboxItem[]; rawNotes: string[] } {
  const items: InboxItem[] = [];
  for (const block of md.split(/^### /m).slice(1)) {
    const [head, ...rest] = block.split("\n");
    const m = head.match(/^([A-Z]+-\d+)\s*·\s*(.+)$/);
    if (!m) continue;
    const body = rest.join("\n");
    const field = (k: string) => body.match(new RegExp(`\\*\\*${k}:\\*\\*\\s*([^\\n·]+)`, "i"))?.[1].trim() ?? "";
    items.push({ id: m[1], title: m[2].trim(), status: field("status") || "new", kind: field("kind") || "note", raised: field("raised"), refs: [...new Set(body.match(/\b(?:[A-Z0-9]{2,5}-\d{2}|GAP-\d+)\b/g) ?? [])] });
  }
  const raw = md.split(/^## Raw notes/m)[1]?.split(/^## /m)[0] ?? "";
  const rawNotes = raw.split("\n").filter((l) => /^\s*[-*]\s+\S/.test(l)).map((l) => l.replace(/^\s*[-*]\s+/, ""));
  return { items, rawNotes };
}

// ── 2. Suppressions in source ──────────────────────────────────────────────────────────────
type Suppression = { file: string; line: number; kind: "rule" | "bleed" | "axe" | "file"; rule: string; reason: string; gaps: string[] };
function walk(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|mdx)$/.test(name)) out.push(p);
  }
  return out;
}
function suppressions(p: Profile, ROOT: string): Suppression[] {
  const out: Suppression[] = [];
  const files = [...new Set([p.paths.components, ...p.paths.compositions, join(p.paths.evals, "fixtures/good")])].flatMap((d) => walk(join(ROOT, d)));
  for (const f of files) {
    const rel = relative(ROOT, f);
    const lines = readFileSync(f, "utf8").split("\n");
    lines.forEach((l, i) => {
      const gaps = l.match(/GAP-\d+/g) ?? [];
      let m;
      if ((m = l.match(/ds-quality-ignore-next-line\s+([a-z0-9/,\s-]+?)(?::\s*(.*?))?(?:\*\/|$)/))) out.push({ file: rel, line: i + 1, kind: "rule", rule: m[1].trim(), reason: (m[2] ?? "").trim(), gaps });
      else if ((m = l.match(/ds-quality-ignore-file:?\s*(.*)/)) && i < 5) out.push({ file: rel, line: i + 1, kind: "file", rule: "*", reason: m[1].replace(/\*\/\s*$/, "").trim(), gaps });
      if ((m = l.match(/data-ds-bleed="([^"]*)"/))) out.push({ file: rel, line: i + 1, kind: "bleed", rule: "layout/horizontal-overflow", reason: m[1], gaps });
      if ((m = l.match(/\{\s*id:\s*"([a-z-]+)",\s*enabled:\s*false\s*\}/))) {
        const ctx = lines.slice(Math.max(0, i - 3), i).join(" ");
        out.push({ file: rel, line: i + 1, kind: "axe", rule: `axe/${m[1]}`, reason: (ctx.match(/\/\/\s*(.*)$/)?.[1] ?? "").trim(), gaps: [...gaps, ...(ctx.match(/GAP-\d+/g) ?? [])] });
      }
    });
  }
  return out;
}

// ── 3. History ─────────────────────────────────────────────────────────────────────────────
type Run = { at: string; mode: string; failing: number; rules: Record<string, number>; suppressed?: Record<string, number> };
function history(file: string): { runs: number; hookRuns: number; hookFailRate: number; byRule: { rule: string; runs: number; total: number }[] } {
  const runs: Run[] = read(file).split("\n").filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const byRule = new Map<string, { runs: number; total: number }>();
  for (const r of runs) for (const [rule, n] of Object.entries(r.rules ?? {})) {
    const e = byRule.get(rule) ?? { runs: 0, total: 0 };
    e.runs++; e.total += n; byRule.set(rule, e);
  }
  const hook = runs.filter((r) => r.mode === "hook");
  return {
    runs: runs.length,
    hookRuns: hook.length,
    hookFailRate: hook.length ? Math.round((100 * hook.filter((r) => r.failing > 0).length) / hook.length) : 0,
    byRule: [...byRule].map(([rule, e]) => ({ rule, ...e })).sort((a, b) => b.runs - a.runs)
  };
}

// ── 4. Coverage ────────────────────────────────────────────────────────────────────────────
function coverage(decisions: Decision[], ROOT: string, evals: string, RULES: Record<string, { decision: string }>) {
  const fixtureRules = new Set<string>();
  for (const kind of ["bad", "good"]) for (const f of walk(join(ROOT, evals, "fixtures", kind))) {
    const exp = readFileSync(f, "utf8").split("\n")[0].match(/expect:\s*(.*)/)?.[1] ?? "";
    exp.split(/[,\s]+/).filter((r) => r && r !== "none").forEach((r) => fixtureRules.add(r));
  }
  const live = decisions.filter((d) => d.severity !== "retired");
  return {
    decisions: live.length,
    automated: live.filter((d) => d.check).length,
    errorRulesWithoutCheck: live.filter((d) => d.severity === "error" && !d.check).map((d) => `${d.id} · ${d.title}`),
    staticRulesWithoutFixture: Object.keys(RULES).filter((r) => !fixtureRules.has(r)),
    checksCitedButMissing: live.filter((d) => d.check && !RULES[d.check] && !d.check.startsWith("layout/")).map((d) => `${d.id} → ${d.check}`)
  };
}

// ── Report ─────────────────────────────────────────────────────────────────────────────────
export function learn(p: Profile, argv: string[]): number {
const ROOT = p.root;
const json = argv.includes("--json");
const RULES = rulesFor(p);
const decisions = loadDecisions(p);
const inboxFile = join(ROOT, p.paths.content, "feedback/INBOX.md");
const inbox = parseInbox(read(inboxFile));
const sup = suppressions(p, ROOT);
const hist = history(join(ROOT, p.paths.out, "history.jsonl"));
const cov = coverage(decisions, ROOT, p.paths.evals, RULES);

// Recommendations — deliberately few and concrete.
const recs: string[] = [];
const open = inbox.items.filter((i) => !/promoted|wontfix|done|fixed/i.test(i.status));
if (inbox.rawNotes.length) recs.push(`Rewrite ${inbox.rawNotes.length} raw note(s) at the top of INBOX.md into structured entries (kind, refs, evidence).`);
const gapLoad = new Map<string, number>();
for (const s of sup) for (const g of s.gaps) gapLoad.set(g, (gapLoad.get(g) ?? 0) + 1);
for (const [g, n] of [...gapLoad].sort((a, b) => b[1] - a[1])) if (n >= 2) recs.push(`${g} is worked around in ${n} places — a DS fix pays for itself. Raise it with the component owner.`);
const unexplained = sup.filter((s) => !s.reason || (s.kind !== "file" && !s.gaps.length && s.reason.length < 12));
if (unexplained.length) recs.push(`${unexplained.length} suppression(s) have no real reason or GAP id: ${unexplained.slice(0, 4).map((s) => `${s.file}:${s.line}`).join(", ")}. Justify or remove.`);
for (const r of hist.byRule.filter((r) => r.runs >= 3).slice(0, 5)) recs.push(`\`${r.rule}\` (${RULES[r.rule]?.decision ?? "?"}) fired in ${r.runs} runs — agents keep making this mistake. Add it to AGENTS.md "Rules" and to the nearest recipe's "Anti-patterns agents produce".`);
if (cov.errorRulesWithoutCheck.length) recs.push(`${cov.errorRulesWithoutCheck.length} error-severity decision(s) rely on reviewer judgement only (e.g. ${cov.errorRulesWithoutCheck.slice(0, 3).map((d) => d.split(" · ")[0]).join(", ")}). Automate the ones that are mechanically decidable.`);
for (const r of cov.staticRulesWithoutFixture) recs.push(`Checker rule \`${r}\` has no eval fixture — add ${p.paths.evals}/fixtures/bad/<case>.tsx so a regression is caught.`);
for (const c of cov.checksCitedButMissing) recs.push(`Decision cites a check that doesn't exist: ${c}.`);

const report = {
  generated: new Date().toISOString(),
  inbox: { total: inbox.items.length, open: open.length, byStatus: count(inbox.items.map((i) => i.status)), byKind: count(inbox.items.map((i) => i.kind)), rawNotes: inbox.rawNotes },
  suppressions: { total: sup.length, byRule: count(sup.map((s) => s.rule)), byGap: Object.fromEntries(gapLoad), unexplained },
  history: hist,
  coverage: cov,
  recommendations: recs
};

function count(xs: string[]) {
  const m: Record<string, number> = {};
  for (const x of xs) m[x] = (m[x] ?? 0) + 1;
  return m;
}

const md = [
  `# DS learning report — ${report.generated.slice(0, 10)}`,
  ``,
  `## Recommendations`,
  ...(recs.length ? recs.map((r, i) => `${i + 1}. ${r}`) : ["Nothing to act on."]),
  ``,
  `## Inbox — ${report.inbox.open} open of ${report.inbox.total}`,
  `By status: ${Object.entries(report.inbox.byStatus).map(([k, v]) => `${k} ${v}`).join(" · ") || "—"}  `,
  `By kind: ${Object.entries(report.inbox.byKind).map(([k, v]) => `${k} ${v}`).join(" · ") || "—"}`,
  ...(inbox.rawNotes.length ? [``, `Raw notes waiting to be structured:`, ...inbox.rawNotes.map((n) => `- ${n}`)] : []),
  ``,
  `## Suppressions in source — ${sup.length}`,
  `| Rule | Count |`, `|---|---|`,
  ...Object.entries(report.suppressions.byRule).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| \`${k}\` | ${v} |`),
  ``,
  `Workarounds per DS gap: ${[...gapLoad].sort((a, b) => b[1] - a[1]).map(([g, n]) => `${g}×${n}`).join(" · ") || "—"}`,
  ``,
  `## Checker history — ${hist.runs} runs (${hist.hookRuns} from the edit hook, ${hist.hookFailRate}% blocked)`,
  `| Rule | Decision | Runs it fired in | Findings |`, `|---|---|---|---|`,
  ...hist.byRule.slice(0, 15).map((r) => `| \`${r.rule}\` | ${RULES[r.rule]?.decision ?? "—"} | ${r.runs} | ${r.total} |`),
  ``,
  `## Coverage`,
  `- ${cov.automated} of ${cov.decisions} decisions have an automated check; the rest are owned by reviewer agents.`,
  `- Error-severity decisions with no check: ${cov.errorRulesWithoutCheck.length ? cov.errorRulesWithoutCheck.join("; ") : "none"}`,
  `- Checker rules with no eval fixture: ${cov.staticRulesWithoutFixture.length ? cov.staticRulesWithoutFixture.map((r) => `\`${r}\``).join(", ") : "none"}`,
  ``
].join("\n");

mkdirSync(join(ROOT, p.paths.out), { recursive: true });
writeFileSync(join(ROOT, p.paths.out, "learn-report.md"), md);
process.stdout.write(json ? JSON.stringify(report, null, 2) + "\n" : md);
return 0;
}
