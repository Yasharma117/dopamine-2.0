// CLI for the deterministic quality checks.
//
//   npm run ds:check                      # default targets (patterns, recipes, decisions, screens, examples)
//   npm run ds:check -- path/to/Screen.tsx another/dir
//   npm run ds:check -- --changed         # files changed vs HEAD (git)
//   npm run ds:check -- --json            # machine-readable
//   tsx packages/quality/src/cli.ts --hook   # Claude Code PostToolUse hook (reads the hook JSON on stdin)
//
// Exit codes: 0 pass · 1 errors found · 2 (hook mode only) errors → fed back to the agent.
// Every run appends a line to .ds-quality/history.jsonl — the feedback loop mines it for rules that
// keep failing (see guidelines/feedback/README.md).
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, readdirSync, appendFileSync } from "node:fs";
import { join, relative, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";
import { review, formatReports, type Report } from "./review.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const DEFAULT_TARGETS = ["packages/ui/src/patterns", "packages/ui/src/recipes", "packages/ui/src/decisions", "playground/src/screens", "examples"];
const OUT = join(ROOT, ".ds-quality");

function context() {
  const registry = JSON.parse(readFileSync(join(ROOT, "packages/content/generated/registry.json"), "utf8"));
  const css = readFileSync(join(ROOT, "packages/ui/src/generated/tokens.css"), "utf8");
  const tokenNames = [...css.matchAll(/^\s*--([a-z0-9-]+)\s*:/gm)].map((m) => m[1]);
  return { registry, tokenNames };
}

function collect(p: string, out: string[]) {
  const abs = resolve(ROOT, p);
  if (!existsSync(abs)) return;
  if (statSync(abs).isDirectory()) {
    for (const f of readdirSync(abs)) if (f !== "node_modules" && !f.startsWith(".")) collect(join(abs, f), out);
  } else if (/\.(tsx|jsx)$/.test(abs)) out.push(abs);
}

/** Only compositions are in scope: component internals are governed by specs + Token Police. */
const inScope = (abs: string) => {
  const rel = relative(ROOT, abs);
  if (rel.startsWith("packages/ui/src/") && !/^packages\/ui\/src\/(patterns|recipes|decisions)\//.test(rel)) return false;
  return /\.(tsx|jsx)$/.test(rel) && !rel.includes("node_modules");
};

export function run(files: string[]): Report[] {
  const ctx = context();
  return files.map((f) => review(readFileSync(f, "utf8"), { ...ctx, filename: relative(ROOT, f) }));
}

function record(reports: Report[], mode: string) {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "latest.json"), JSON.stringify(reports, null, 2));
  const counts: Record<string, number> = {};
  for (const r of reports) for (const f of r.findings) if (f.severity !== "info") counts[f.rule] = (counts[f.rule] ?? 0) + 1;
  const suppressed: Record<string, number> = {};
  for (const r of reports) for (const s of r.suppressions ?? []) suppressed[s.rule] = (suppressed[s.rule] ?? 0) + 1;
  const failingFiles = reports.filter((r) => !r.pass).map((r) => r.file);
  appendFileSync(join(OUT, "history.jsonl"), JSON.stringify({ at: new Date().toISOString(), mode, files: reports.length, failing: failingFiles.length, failingFiles, rules: counts, suppressed }) + "\n");
}

async function main() {
  const args = process.argv.slice(2);
  const flags = new Set(args.filter((a) => a.startsWith("--")));
  let paths = args.filter((a) => !a.startsWith("--"));

  if (flags.has("--hook")) {
    // Claude Code PostToolUse: { tool_name, tool_input: { file_path, … }, … } on stdin.
    const input = readFileSync(0, "utf8");
    let file = "";
    try {
      file = JSON.parse(input)?.tool_input?.file_path ?? "";
    } catch {
      return;
    }
    if (!file || !inScope(resolve(ROOT, file)) || !existsSync(file)) return;
    const reports = run([resolve(ROOT, file)]);
    record(reports, "hook");
    const r = reports[0];
    if (!r.pass) {
      process.stderr.write(
        `Dopamine2.0 quality gate — ${r.file} has blocking findings. Fix them (each cites a rule in guidelines/decisions):\n\n${formatReports(reports)}\n`
      );
      process.exit(2);
    }
    if (r.findings.some((f) => f.severity === "warn")) process.stdout.write(formatReports(reports) + "\n");
    return;
  }

  if (flags.has("--changed")) {
    const out = execSync("git diff --name-only HEAD; git ls-files --others --exclude-standard", { cwd: ROOT, encoding: "utf8" });
    paths = out.split("\n").filter(Boolean);
  }
  const files: string[] = [];
  for (const p of paths.length ? paths : DEFAULT_TARGETS) collect(p, files);
  const scoped = paths.length && !flags.has("--changed") ? files : files.filter(inScope);
  const reports = run(scoped);
  record(reports, flags.has("--changed") ? "changed" : "cli");

  if (flags.has("--json")) process.stdout.write(JSON.stringify(reports, null, 2) + "\n");
  else {
    const body = formatReports(reports, { verbose: flags.has("--verbose") });
    const errors = reports.reduce((n, r) => n + r.findings.filter((f) => f.severity === "error").length, 0);
    const warns = reports.reduce((n, r) => n + r.findings.filter((f) => f.severity === "warn").length, 0);
    process.stdout.write(`${body}\n\n${reports.length} files · ${errors} errors · ${warns} warnings · ${reports.filter((r) => !r.pass).length} failing\n`);
  }
  process.exit(reports.every((r) => r.pass) ? 0 : 1);
}

main();
