// ds-harness — make a design system something AI agents can design with, and keep it that way.
//
//   init                     set up a repo (config, content, preset rules, agent files, hook, CI)
//   check [paths] [--changed|--hook|--json|--verbose|--rules]   deterministic design checks
//   measure <story ids>|--url <url>                              rendered checks (Playwright)
//   doctor [--ci|--json|--verbose]                              maturity + coverage + drift
//   add component|pattern|recipe|decision|gap|feedback|fixture  grow through the governed doors
//   sync [--check]           regenerate agent instructions from config + content
//   upgrade [--apply]        new preset rules / templates from a newer framework version
//   context [--json]         what an agent needs to know about this design system, in one page
//   registry                 extract component props from TypeScript
//   learn [--json]           evidence report for the feedback loop
//   eval [brief] [file]      score agent-built screens against briefs
//   eval --fixtures          prove every check still catches its bad fixture and passes its good one
//   plugin [outDir]          build the Claude Code plugin
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { execSync } from "node:child_process";
import { loadProfile, findRoot, type Profile } from "../config.js";
import { review, formatReports, rulesFor, type Report } from "../engine/review.js";
import { checkProfile, registry, tokenNames, inScope, walk, extractRegistry, decisions, recipes, componentNames, inbox, read } from "../project.js";
import { sync, buildPlugin, VERSION, PKG, PRESETS, vars, renderTemplateFile, CREDIT } from "../generate.js";
import { doctor } from "./doctor.js";
import { add } from "./add.js";
import { init } from "./init.js";
import { learn } from "./learn.js";
import { measure } from "./measure.js";
import { parseDecisions } from "../engine/content.js";
import { readdirSync } from "node:fs";

// ── check ──────────────────────────────────────────────────────────────────────────────────
export function runCheck(p: Profile, files: string[]): Report[] {
  const ctx = { registry: registry(p), tokenNames: tokenNames(p), profile: checkProfile(p) };
  return files.map((f) => review(readFileSync(f, "utf8"), { ...ctx, filename: relative(p.root, f) }));
}

function record(p: Profile, reports: Report[], mode: string) {
  const out = join(p.root, p.paths.out);
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "latest.json"), JSON.stringify(reports, null, 2));
  const rules: Record<string, number> = {};
  const suppressed: Record<string, number> = {};
  for (const r of reports) {
    for (const f of r.findings) if (f.severity !== "info") rules[f.rule] = (rules[f.rule] ?? 0) + 1;
    for (const s of r.suppressions ?? []) suppressed[s.rule] = (suppressed[s.rule] ?? 0) + 1;
  }
  const failingFiles = reports.filter((r) => !r.pass).map((r) => r.file);
  appendFileSync(join(out, "history.jsonl"), JSON.stringify({ at: new Date().toISOString(), mode, files: reports.length, failing: failingFiles.length, failingFiles, rules, suppressed }) + "\n");
}

async function check(argv: string[]): Promise<number> {
  const flags = new Set(argv.filter((a) => a.startsWith("--")));
  if (flags.has("--hook")) {
    // Claude Code PostToolUse: { tool_input: { file_path } } on stdin. Not a harness project → no-op
    // (for the plugin, which is installed globally). A crash → exit 2 with the error: fail closed.
    let file = "";
    try {
      file = JSON.parse(readFileSync(0, "utf8"))?.tool_input?.file_path ?? "";
    } catch {
      return 0;
    }
    if (!file || !existsSync(file)) return 0;
    if (!findRoot(resolve(file, ".."))) return 0;
    try {
      const p = await loadProfile(resolve(file, ".."));
      if (!inScope(p, resolve(file))) return 0;
      const reports = runCheck(p, [resolve(file)]);
      record(p, reports, "hook");
      if (!reports[0].pass) {
        process.stderr.write(`${p.name} design-quality gate — ${reports[0].file} has blocking findings. Fix them (each cites a rule in ${p.paths.content}/decisions):\n\n${formatReports(reports)}\n`);
        return 2;
      }
      if (reports[0].findings.some((f) => f.severity === "warn")) process.stdout.write(formatReports(reports) + "\n");
      return 0;
    } catch (e) {
      process.stderr.write(`ds-harness check --hook crashed: ${(e as Error).stack ?? e}\nThe design-quality gate did not run on this edit. Report this; don't assume the file passed.\n`);
      return 2;
    }
  }
  const p = await loadProfile();
  if (flags.has("--rules")) {
    const cat = rulesFor(p);
    for (const [id, r] of Object.entries(cat)) console.log(`${id.padEnd(30)} ${r.decision.padEnd(8)} ${r.category.padEnd(7)} ${r.summary}`);
    return 0;
  }
  let paths = argv.filter((a) => !a.startsWith("--"));
  if (flags.has("--changed")) paths = execSync("git diff --name-only HEAD; git ls-files --others --exclude-standard", { cwd: p.root, encoding: "utf8" }).split("\n").filter(Boolean);
  const files = (paths.length ? paths : p.paths.compositions).flatMap((x) => walk(resolve(p.root, x), (f) => /\.(tsx|jsx)$/.test(f)));
  const scoped = paths.length && !flags.has("--changed") ? files : files.filter((f) => inScope(p, f));
  const reports = runCheck(p, scoped);
  record(p, reports, flags.has("--changed") ? "changed" : "cli");
  if (flags.has("--json")) process.stdout.write(JSON.stringify(reports, null, 2) + "\n");
  else {
    const errors = reports.reduce((n, r) => n + r.findings.filter((f) => f.severity === "error").length, 0);
    const warns = reports.reduce((n, r) => n + r.findings.filter((f) => f.severity === "warn").length, 0);
    process.stdout.write(`${formatReports(reports, { verbose: flags.has("--verbose") })}\n\n${reports.length} files · ${errors} errors · ${warns} warnings · ${reports.filter((r) => !r.pass).length} failing\n`);
  }
  return reports.every((r) => r.pass) ? 0 : 1;
}

// ── context ────────────────────────────────────────────────────────────────────────────────
function context(p: Profile, argv: string[]): number {
  const ds = decisions(p);
  const rs = recipes(p);
  const items = inbox(p).filter((i) => !/promoted|wontfix|fixed|done/.test(i.status));
  const v = vars(p);
  const data = {
    name: p.name, product: p.product, package: p.package, platform: p.platform,
    roles: Object.fromEntries(Object.entries(v).filter(([k]) => k.startsWith("role.")).map(([k, x]) => [k.slice(5), x])),
    paths: { content: p.paths.content, components: p.paths.components, registry: v.registry, componentDocs: p.paths.componentDoc, screens: p.paths.screens, kit: p.paths.kit, evals: p.paths.evals, out: p.paths.out },
    commands: p.commands,
    components: componentNames(p),
    decisions: ds.filter((d) => d.status !== "retired").map((d) => ({ id: d.id, title: d.title, severity: d.severity, status: d.status, check: d.check })),
    recipes: rs.map((r) => ({ slug: r.slug, title: r.title, file: r.file })),
    openInbox: items.map((i) => `${i.id} · ${i.title}`),
    knowledge: p.knowledge,
    render: p.render
  };
  if (argv.includes("--json")) {
    process.stdout.write(JSON.stringify(data, null, 2) + "\n");
    return 0;
  }
  const byArea = new Map<string, typeof ds>();
  for (const d of ds.filter((x) => x.status !== "retired")) byArea.set(d.area, [...(byArea.get(d.area) ?? []), d]);
  const out = [
    `# ${p.name} — design-system context`,
    `Package \`${p.package}\` · product ${p.product ?? p.name} · ${p.platform} · target width ${p.render.widths.join("/")}px`,
    `Set up with ${CREDIT}.`,
    "",
    "## Roles",
    ...Object.entries(data.roles).map(([k, x]) => `- ${k}: \`${x}\``),
    "",
    "## Paths",
    ...Object.entries(data.paths).filter(([, x]) => x).map(([k, x]) => `- ${k}: \`${x}\``),
    "",
    "## Commands",
    ...Object.entries(p.commands).map(([k, x]) => `- ${k}: \`${x}\``),
    "",
    `## Components (${data.components.length})`,
    data.components.join(", ") || "none found",
    "",
    `## Decisions (${ds.length})`,
    ...[...byArea].flatMap(([a, xs]) => [`**${a}** — ${xs.map((d) => `${d.id}${d.status === "proposed" ? "ᵖ" : ""} ${d.title}`).join(" · ")}`]),
    "ᵖ = proposed, not yet adopted",
    "",
    `## Recipes (${rs.length})`,
    ...rs.map((r) => `- \`${r.slug}\` — ${r.title} (${r.file})`),
    "",
    `## Open inbox (${items.length})`,
    ...items.slice(0, 30).map((i) => `- ${i.id} · ${i.title}`),
    "",
    "## House knowledge",
    ...Object.entries(p.knowledge).flatMap(([k, xs]) => (xs ?? []).map((x) => `- [${k}] ${x}`))
  ];
  process.stdout.write(out.join("\n") + "\n");
  return 0;
}

// ── upgrade ────────────────────────────────────────────────────────────────────────────────
function upgrade(p: Profile, argv: string[]): number {
  const have = new Map(decisions(p).map((d) => [d.id, d]));
  const v = vars(p);
  const fresh: { area: string; id: string; title: string; block: string }[] = [];
  for (const name of p.presets ?? []) {
    const dir = join(PRESETS, name, "decisions");
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir)) {
      const area = f.replace(/\.md$/, "");
      const md = renderTemplateFile(join(dir, f), v);
      for (const d of parseDecisions(area, md)) {
        if (have.has(d.id)) continue;
        const start = md.indexOf(`## ${d.id} · `);
        const end = md.slice(start + 4).search(/^## /m);
        fresh.push({ area, id: d.id, title: d.title, block: "\n" + md.slice(start, end >= 0 ? start + 4 + end : undefined).trimEnd() + "\n" });
      }
    }
  }
  console.log(`ds-harness ${VERSION}: ${fresh.length} preset rule(s) you don't have yet.`);
  for (const f of fresh) console.log(`  ${f.id.padEnd(8)} ${f.area.padEnd(14)} ${f.title}`);
  if (fresh.length && argv.includes("--apply")) {
    for (const f of fresh) appendFileSync(join(p.root, p.paths.content, "decisions", `${f.area}.md`), f.block);
    console.log(`Added as \`proposed\`. Adopt or retire each one.`);
  } else if (fresh.length) console.log("Run `upgrade --apply` to add them as `proposed`.");
  const s = sync(p);
  const changed = s.filter((r) => r.status === "written");
  console.log(`Agent files: ${changed.length ? changed.map((r) => r.path).join(", ") + " regenerated" : "up to date"}.`);
  return 0;
}

// ── eval ───────────────────────────────────────────────────────────────────────────────────
/** Each fixture's first line says what the checker must find: `// expect: rule, rule` (bad) or
 *  `// expect: none` (good). A fixture that stops matching is a regression in the checker. */
export function evalFixtures(p: Profile): { file: string; expected: string[]; found: string[]; ok: boolean }[] {
  const files = walk(join(p.root, p.paths.evals, "fixtures"), (f) => /\.(tsx|jsx)$/.test(f));
  const reports = runCheck(p, files);
  return files.map((f, i) => {
    const expected = (read(f).split("\n")[0].match(/expect:\s*(.*)/)?.[1] ?? "none").split(/[,\s]+/).filter((r) => r && r !== "none");
    const found = [...new Set(reports[i].findings.filter((x) => x.severity !== "info").map((x) => x.rule))];
    const ok = expected.length ? expected.every((r) => found.includes(r)) : reports[i].findings.every((x) => x.severity === "info");
    return { file: relative(p.root, f), expected, found, ok };
  });
}

function evalBriefs(p: Profile, argv: string[]): number {
  if (argv.includes("--fixtures")) {
    const res = evalFixtures(p);
    for (const r of res) console.log(`${r.ok ? "✔" : "✖"}  ${r.file}${r.ok ? "" : `\n     expected ${r.expected.join(", ") || "no findings"} · found ${r.found.join(", ") || "nothing"}`}`);
    const bad = res.filter((r) => !r.ok).length;
    console.log(`\n${res.length} fixture(s) · ${bad} failing`);
    return bad ? 1 : 0;
  }
  const file = join(p.root, p.paths.evals, "briefs/briefs.json");
  if (!existsSync(file)) {
    console.log(`No briefs at ${relative(p.root, file)}. A brief: { id, brief, mustUse[], mustNotUse[], forbid[{pattern, decision, why}] }.`);
    return 0;
  }
  type Brief = { id: string; brief: string; mustUse: string[]; mustNotUse: string[]; forbid: { pattern: string; decision: string; why: string }[] };
  const { briefs } = JSON.parse(read(file)) as { briefs: Brief[] };
  const [onlyId, onlyFile] = argv;
  const results: { id: string; score: number; misses: string[] }[] = [];
  for (const b of briefs) {
    if (onlyId && b.id !== onlyId) continue;
    const screen = onlyFile ? resolve(onlyFile) : join(p.root, p.paths.screens, `${b.id}.tsx`);
    if (!existsSync(screen)) {
      console.log(`·  ${b.id.padEnd(16)} no screen yet → ${relative(p.root, screen)}\n     brief: "${b.brief}"`);
      continue;
    }
    const src = read(screen);
    const misses: string[] = [];
    for (const c of b.mustUse) if (!new RegExp(`<${c}\\b`).test(src)) misses.push(`must use <${c}>`);
    for (const c of b.mustNotUse) if (new RegExp(`<${c}\\b`).test(src)) misses.push(`must not use <${c}>`);
    for (const f of b.forbid) if (new RegExp(f.pattern).test(src)) misses.push(`${f.decision}: ${f.why}`);
    const r = runCheck(p, [screen])[0];
    const errors = r.findings.filter((x) => x.severity === "error");
    for (const e of errors) misses.push(`${e.decision} ${e.rule}: ${e.message}`);
    const total = b.mustUse.length + b.mustNotUse.length + b.forbid.length;
    const hit = total - (misses.length - errors.length);
    const raw = Math.round(((hit / Math.max(1, total)) * 0.6 + (r.scores.overall / 100) * 0.4) * 100);
    const score = errors.length ? Math.min(50, raw) : raw;
    results.push({ id: b.id, score, misses });
    console.log(`${misses.length ? "✖" : "✔"}  ${b.id.padEnd(16)} ${String(score).padStart(3)}/100  ${misses.length ? "\n     - " + misses.join("\n     - ") : ""}`);
  }
  if (results.length) {
    const avg = Math.round(results.reduce((n, r) => n + r.score, 0) / results.length);
    console.log(`\nHarness score: ${avg}/100 over ${results.length} brief(s)`);
    mkdirSync(join(p.root, p.paths.out), { recursive: true });
    appendFileSync(join(p.root, p.paths.out, "briefs.jsonl"), JSON.stringify({ at: new Date().toISOString(), avg, results }) + "\n");
  }
  return 0;
}

// ── dispatch ───────────────────────────────────────────────────────────────────────────────
const HELP = readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((l) => /^\/\/ {3}\w/.test(l)).map((l) => l.slice(3)).join("\n");

export async function main(argv: string[]): Promise<number> {
  const [cmd, ...rest] = argv;
  switch (cmd) {
    case "init":
      return init(process.cwd(), rest);
    case "check":
      return check(rest);
    case "plugin": {
      const out = resolve(rest[0] ?? join(PKG, "plugin"));
      const files = buildPlugin(out);
      console.log(`Claude Code plugin → ${relative(process.cwd(), out) || "."} (${files.length} files)`);
      return 0;
    }
    case "version":
    case "--version":
      console.log(`${VERSION} · ${CREDIT}`);
      return 0;
    case undefined:
    case "help":
    case "--help":
      console.log(`ds-harness ${VERSION} · created by ${CREDIT.replace(/^ds-harness by /, "")} · MIT\n\n${HELP}`);
      return 0;
  }
  const p = await loadProfile();
  switch (cmd) {
    case "doctor":
      return doctor(p, rest);
    case "add":
      return add(p, rest);
    case "sync": {
      const res = sync(p, { check: rest.includes("--check") });
      for (const r of res) if (r.status !== "unchanged") console.log(`  ${{ written: "+", drift: "✖", "skipped-owned": "·" }[r.status]} ${r.path}${r.status === "skipped-owned" ? " (owned by you — not regenerated)" : r.status === "drift" ? " is out of date" : ""}`);
      const drift = res.filter((r) => r.status === "drift");
      if (rest.includes("--check")) console.log(drift.length ? `\n${drift.length} file(s) out of date — run sync.` : "Agent files are in sync.");
      return drift.length ? 1 : 0;
    }
    case "upgrade":
      return upgrade(p, rest);
    case "context":
      return context(p, rest);
    case "registry": {
      const r = await extractRegistry(p);
      console.log(`registry: ${r.length} components → ${p.paths.out}/registry.json${p.paths.registry ? ` (note: harness.config points at ${p.paths.registry}, which takes precedence)` : ""}`);
      return 0;
    }
    case "learn":
      return learn(p, rest);
    case "measure":
      return measure(p, rest);
    case "eval":
      return evalBriefs(p, rest);
    default:
      console.error(`Unknown command "${cmd}".\n\n${HELP}`);
      return 64;
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("cli/main.ts")) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (e) => {
      console.error(e instanceof Error ? e.message : e);
      process.exit(1);
    }
  );
}
