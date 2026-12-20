// Agent-harness eval runner: scores agent-built screens against evals/briefs/briefs.json.
//   npm run ds:eval                 # every brief that has a screen at playground/src/screens/<id>.tsx
//   npm run ds:eval -- address-picker path/to/Screen.tsx
// Score per brief = rubric (must-use / must-not-use / forbidden patterns) + the deterministic checker.
import { readFileSync, existsSync, mkdirSync, appendFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { review } from "./review.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
type Brief = { id: string; brief: string; mustUse: string[]; mustNotUse: string[]; forbid: { pattern: string; decision: string; why: string }[]; expectDecisions: string[] };

const { briefs } = JSON.parse(readFileSync(join(ROOT, "evals/briefs/briefs.json"), "utf8")) as { briefs: Brief[] };
const registry = JSON.parse(readFileSync(join(ROOT, "packages/content/generated/registry.json"), "utf8"));
const tokenNames = [...readFileSync(join(ROOT, "packages/ui/src/generated/tokens.css"), "utf8").matchAll(/^\s*--([a-z0-9-]+)\s*:/gm)].map((m) => m[1]);

const [onlyId, onlyFile] = process.argv.slice(2);
const results: { id: string; score: number; misses: string[] }[] = [];

for (const b of briefs) {
  if (onlyId && b.id !== onlyId) continue;
  const file = onlyFile ? resolve(onlyFile) : join(ROOT, "playground/src/screens", `${b.id}.tsx`);
  if (!existsSync(file)) {
    console.log(`·  ${b.id.padEnd(16)} no screen yet → ${file.replace(ROOT + "/", "")}\n     brief: "${b.brief}"`);
    continue;
  }
  const src = readFileSync(file, "utf8");
  const misses: string[] = [];
  for (const c of b.mustUse) if (!new RegExp(`<${c}\\b`).test(src)) misses.push(`must use <${c}>`);
  for (const c of b.mustNotUse) if (new RegExp(`<${c}\\b`).test(src)) misses.push(`must not use <${c}>`);
  for (const f of b.forbid) if (new RegExp(f.pattern).test(src)) misses.push(`${f.decision}: ${f.why}`);
  const r = review(src, { registry, tokenNames, filename: file });
  const errors = r.findings.filter((x) => x.severity === "error");
  for (const e of errors) misses.push(`${e.decision} ${e.rule}: ${e.message}`);
  const rubricTotal = b.mustUse.length + b.mustNotUse.length + b.forbid.length;
  const rubricHit = rubricTotal - (misses.length - errors.length);
  const raw = Math.round(((rubricHit / Math.max(1, rubricTotal)) * 0.6 + (r.scores.overall / 100) * 0.4) * 100);
  // A screen that fails the gate can't look "mostly fine" on a dashboard.
  const score = errors.length ? Math.min(50, raw) : raw;
  results.push({ id: b.id, score, misses });
  console.log(`${misses.length ? "✖" : "✔"}  ${b.id.padEnd(16)} ${String(score).padStart(3)}/100  ${misses.length ? "\n     - " + misses.join("\n     - ") : ""}`);
}

if (results.length) {
  const avg = Math.round(results.reduce((n, r) => n + r.score, 0) / results.length);
  console.log(`\nHarness score: ${avg}/100 over ${results.length} brief(s)`);
  mkdirSync(join(ROOT, ".ds-quality"), { recursive: true });
  appendFileSync(join(ROOT, ".ds-quality/briefs.jsonl"), JSON.stringify({ at: new Date().toISOString(), avg, results }) + "\n");
}
