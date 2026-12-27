// ds-harness: the framework that makes a design system agent-ready. These tests hold it to three
// promises: (1) generalising the checker lost nothing for Dopamine (parity with packages/quality,
// which the MCP still vendors); (2) a team can adopt it from zero (init → content, agent files,
// hook, CI, all in sync); (3) its gates can't be faked (fixtures are run, placeholders don't count,
// the hook fails closed). Run: npm run test:quality
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { loadProfile, roleName } from "../packages/harness/src/config.ts";
import { checkProfile, decisions, inScope, registry, tokenNames, walk } from "../packages/harness/src/project.ts";
import { review as harnessReview } from "../packages/harness/src/engine/review.ts";
import { docMissing, parseRecipe, RECIPE_SECTIONS } from "../packages/harness/src/engine/content.ts";
import { GENERATED_MARK, PRESETS, sync } from "../packages/harness/src/generate.ts";
import { diagnose } from "../packages/harness/src/cli/doctor.ts";
import { evalFixtures } from "../packages/harness/src/cli/main.ts";
import { init } from "../packages/harness/src/cli/init.ts";
import { review as qualityReview } from "../packages/quality/src/review.js";

const ROOT = new URL("../", import.meta.url).pathname;
const BIN = join(ROOT, "packages/harness/bin/ds-harness.mjs");
const STARTER = join(ROOT, "packages/harness/starter");
const tmp = (name: string) => mkdtempSync(join(tmpdir(), `ds-harness-${name}-`));
const quiet = async <T,>(fn: () => Promise<T> | T): Promise<T> => {
  const log = console.log;
  console.log = () => {};
  try {
    return await fn();
  } finally {
    console.log = log;
  }
};
const copyStarter = () => {
  const dir = tmp("starter");
  cpSync(STARTER, dir, { recursive: true, filter: (f) => !f.includes("node_modules") });
  return dir;
};

// ── 1. Dopamine, adopter #1 ────────────────────────────────────────────────────────────────
test("parity: the harness engine with Dopamine's config finds exactly what packages/quality finds", async () => {
  const p = await loadProfile(ROOT);
  const ctx = { registry: registry(p), tokenNames: tokenNames(p) };
  const files = [
    ...p.paths.compositions.flatMap((d) => walk(join(p.root, d), (f) => inScope(p, f))),
    ...walk(join(ROOT, "evals/fixtures"), (f) => f.endsWith(".tsx")),
    ...walk(join(ROOT, "templates/react-app/src"), (f) => f.endsWith(".tsx"))
  ];
  assert.ok(files.length >= 25, `expected a real corpus, got ${files.length} files`);
  const sig = (fs: { line: number; rule: string; severity: string; decision: string }[]) => fs.map((x) => `L${x.line} ${x.rule} ${x.severity} ${x.decision}`).join("\n");
  let findings = 0;
  for (const f of files) {
    const src = readFileSync(f, "utf8");
    const before = qualityReview(src, ctx).findings;
    findings += before.length;
    assert.equal(sig(harnessReview(src, { ...ctx, profile: checkProfile(p) }).findings), sig(before), f);
  }
  assert.ok(findings > 20, "the corpus should exercise the checker");
});

test("Dopamine: agent files are in sync with config + content", async () => {
  const p = await loadProfile(ROOT);
  const drift = sync(p, { check: true }).filter((r) => r.status === "drift");
  assert.deepEqual(drift, [], "run `npm run ds:sync`");
});

test("Dopamine: doctor has no hard failures and every eval fixture still holds", async () => {
  const p = await loadProfile(ROOT);
  const d = diagnose(p);
  assert.deepEqual(d.hardFail.map((c) => c.label), []);
  assert.ok(d.reached >= 2, `maturity ${d.reached}`);
  const bad = evalFixtures(p).filter((r) => !r.ok);
  assert.deepEqual(bad, []);
});

// ── 2. The starter template ────────────────────────────────────────────────────────────────
test("starter: in sync, gate passes, fixtures hold, doctor reaches level 1 with no hard failures", async () => {
  const p = await loadProfile(copyStarter());
  assert.deepEqual(sync(p, { check: true }).filter((r) => r.status === "drift"), []);
  const d = diagnose(p);
  assert.deepEqual(d.hardFail.map((c) => c.label), []);
  assert.ok(d.reached >= 1);
  assert.equal(d.decisions.proposed, d.decisions.total, "preset rules arrive proposed; adopting them is a human step");
  assert.deepEqual(evalFixtures(p).filter((r) => !r.ok), []);
  assert.equal(roleName(p, "sheet"), "Sheet");
});

test("starter: the hook blocks a bad edit (exit 2), passes a good one, ignores files out of scope", () => {
  const dir = copyStarter();
  const hook = (file: string) => spawnSync(process.execPath, [BIN, "check", "--hook"], { cwd: dir, input: JSON.stringify({ tool_input: { file_path: file } }), encoding: "utf8" });
  const bad = join(dir, "src/screens/Bad.tsx");
  writeFileSync(bad, `import { Button, Sheet } from "@acme/ui";\nexport const Bad = () => (<Sheet open title="Pick" onClose={() => {}}><Sheet open title="Again" onClose={() => {}}><Button variant="primary">Submit</Button></Sheet></Sheet>);\n`);
  const r = hook(bad);
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /ux\/nested-overlay/);
  assert.equal(hook(join(dir, "src/screens/SaveAddress.tsx")).status, 0);
  assert.equal(hook(join(dir, "package.json")).status, 0);
  const outside = tmp("outside");
  writeFileSync(join(outside, "x.tsx"), "export const X = () => <div style={{ color: '#f00' }} />;\n");
  assert.equal(hook(join(outside, "x.tsx")).status, 0, "not a harness project: no-op");
});

// ── 3. Adoption from zero ──────────────────────────────────────────────────────────────────
test("init: an existing React DS becomes agent-ready in one command", async () => {
  const dir = tmp("init");
  mkdirSync(join(dir, "src/ui"), { recursive: true });
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "@zeta/ds", devDependencies: { "@storybook/react-vite": "^10" } }));
  writeFileSync(join(dir, "src/ui/Button.tsx"), `export type ButtonProps = { kind?: "solid" | "outline"; children: string };\nexport function Button({ children }: ButtonProps) { return <button>{children}</button>; }\n`);
  writeFileSync(join(dir, "src/ui/Modal.tsx"), `export type ModalProps = { open: boolean; heading: string };\nexport function Modal({ heading }: ModalProps) { return <div role="dialog">{heading}</div>; }\n`);
  writeFileSync(join(dir, "src/ui/index.ts"), `export { Button } from "./Button";\nexport { Modal } from "./Modal";\n`);
  writeFileSync(join(dir, "src/ui/tokens.css"), `:root {\n${Array.from({ length: 12 }, (_, i) => `  --space-${i * 4}: ${i * 4}px;`).join("\n")}\n  --color-text: #111;\n}\n`);

  const code = await quiet(() => init(dir, ["--yes", "--name", "Zeta", "--content", "design"]));
  assert.equal(code, 0);
  const p = await loadProfile(dir);
  assert.equal(p.package, "@zeta/ds");
  assert.equal(p.paths.components, "src/ui");
  assert.equal(roleName(p, "button"), "Button");
  assert.equal(roleName(p, "dialog"), "Modal");

  const ds = decisions(p);
  const preset = JSON.parse(readFileSync(join(PRESETS, "core/preset.json"), "utf8")) as { areas: { rules: number }[] };
  assert.equal(ds.length, preset.areas.reduce((n, a) => n + a.rules, 0));
  assert.ok(ds.every((d) => d.status === "proposed"));

  for (const f of ["AGENTS.md", "CLAUDE.md", ".claude/settings.json", ".claude/agents/ds-ux-reviewer.md", ".claude/skills/ds-quality-gate/SKILL.md", ".cursor/rules/design-system.mdc", ".github/workflows/design-quality.yml", "design/feedback/INBOX.md"]) {
    assert.ok(existsSync(join(dir, f)), `${f} not written`);
  }
  const everything = walk(dir, (f) => /\.(md|mdc|json|yml)$/.test(f) && !f.includes("node_modules")).map((f) => [f, readFileSync(f, "utf8")] as const);
  for (const [f, text] of everything) assert.doesNotMatch(text, /\{\{[\w.]+\}\}/, `unrendered placeholder in ${f}`);
  const rendered = everything.filter(([f]) => f.includes("/design/decisions/")).map(([, t]) => t).join("\n");
  assert.match(rendered, /<Modal\b/, "role placeholders render as the adopter's component names");
  assert.doesNotMatch(rendered, /Dopamine|Tata 1mg|₹|Bottomsheet|Snackbar/, "the preset must not leak adopter #1");

  const settings = JSON.parse(readFileSync(join(dir, ".claude/settings.json"), "utf8"));
  assert.match(JSON.stringify(settings), /check --hook/);
  assert.match(JSON.stringify(settings), /exit 2/, "the hook fails closed");

  assert.equal(await quiet(() => init(dir, ["--yes"])), 1, "init refuses to overwrite without --force");
  assert.deepEqual(sync(p, { check: true }).filter((r) => r.status === "drift"), []);
});

test("sync: owns its blocks and generated files, never yours", async () => {
  const p = await loadProfile(copyStarter());
  const agents = join(p.root, "AGENTS.md");
  writeFileSync(agents, `# Our house notes\n\nKeep this.\n\n${readFileSync(agents, "utf8")}`);
  const skill = join(p.root, ".claude/skills/ds-feedback/SKILL.md");
  writeFileSync(skill, readFileSync(skill, "utf8").replaceAll(GENERATED_MARK, "ejected") + "\nOur own step.\n");
  await quiet(() => sync(p));
  assert.match(readFileSync(agents, "utf8"), /Keep this\./, "text outside the managed block survives");
  assert.match(readFileSync(skill, "utf8"), /Our own step\./, "an ejected file (mark removed) is left alone");
  assert.ok(sync(p, { check: true }).some((r) => r.path.endsWith("ds-feedback/SKILL.md") && r.status === "skipped-owned"));
});

// ── 4. Gates that can't be faked ───────────────────────────────────────────────────────────
test("a doc scaffold full of placeholders does not count as documented", () => {
  const scaffold = readFileSync(join(ROOT, "packages/harness/templates/content/components/_component.md"), "utf8");
  assert.deepEqual(docMissing(scaffold), ["Use when", "Don't use when", "Accessibility"]);
  assert.deepEqual(docMissing(readFileSync(join(STARTER, "design/components/Sheet.md"), "utf8")), []);
  assert.deepEqual(docMissing(readFileSync(join(ROOT, "packages/content/generated/knowledgebase/components/button.md"), "utf8")), [], "Dopamine's Usage/**Do**/**Don't** form");
});

test("a fixture that stops matching fails eval --fixtures", async () => {
  const dir = copyStarter();
  writeFileSync(join(dir, "evals/fixtures/bad/stale.tsx"), `// expect: ux/nested-overlay\nimport { Button } from "@acme/ui";\nexport const S = () => <Button variant="primary">Save address</Button>;\n`);
  const r = spawnSync(process.execPath, [BIN, "eval", "--fixtures"], { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /stale\.tsx\n\s+expected ux\/nested-overlay/);
});

test("recipes: the template has every section doctor requires, and the starter recipe is complete", () => {
  const tpl = parseRecipe("x", readFileSync(join(ROOT, "packages/harness/templates/content/recipes/_recipe.md"), "utf8"));
  assert.deepEqual(tpl.missing, []);
  const starter = parseRecipe("save-address", readFileSync(join(STARTER, "design/recipes/save-address.md"), "utf8"));
  assert.deepEqual(starter.missing, []);
  assert.equal(RECIPE_SECTIONS.length, 5);
});

test("the Claude Code plugin is built from the templates and its hook is a no-op outside adopters", () => {
  const plugin = join(ROOT, "packages/harness/plugin");
  const out = tmp("plugin");
  const r = spawnSync(process.execPath, [BIN, "plugin", out], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const list = (d: string) => walk(d, () => true).map((f) => f.slice(d.length)).sort();
  assert.deepEqual(list(out), list(plugin), "packages/harness/plugin is stale: run `npm run ds -- plugin packages/harness/plugin`");
  for (const f of list(out)) assert.equal(readFileSync(join(out, f), "utf8"), readFileSync(join(plugin, f), "utf8"), `${f} is stale`);
  const cmd = JSON.parse(readFileSync(join(out, "hooks/hooks.json"), "utf8")).hooks.PostToolUse[0].hooks[0].command as string;
  const empty = tmp("not-an-adopter");
  const h = spawnSync("bash", ["-c", cmd], { env: { ...process.env, CLAUDE_PROJECT_DIR: empty }, input: "{}", encoding: "utf8" });
  assert.equal(h.status, 0);
  const market = JSON.parse(readFileSync(join(ROOT, ".claude-plugin/marketplace.json"), "utf8"));
  assert.equal(market.plugins[0].source, "./packages/harness/plugin");
  void readdirSync;
  void rmSync;
});

// ── 5. Authorship ──────────────────────────────────────────────────────────────────────────
test("credit: the author is named in the licence, the package, the CLI, the plugin and every generated file", async () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, "packages/harness/package.json"), "utf8"));
  assert.deepEqual(pkg.author, { name: "Yash Sharma", url: "https://github.com/Yasharma117" });
  assert.ok(pkg.files.includes("LICENSE"));
  assert.match(readFileSync(join(ROOT, "packages/harness/LICENSE"), "utf8"), /Copyright \(c\) 2026 Yash Sharma/);
  assert.match(spawnSync(process.execPath, [BIN, "--version"], { encoding: "utf8" }).stdout, /Yash Sharma/);
  assert.match(spawnSync(process.execPath, [BIN, "help"], { encoding: "utf8" }).stdout, /created by Yash Sharma/);
  const plugin = JSON.parse(readFileSync(join(ROOT, "packages/harness/plugin/.claude-plugin/plugin.json"), "utf8"));
  assert.equal(plugin.author.name, "Yash Sharma");
  const p = await loadProfile(copyStarter());
  for (const r of sync(p, { check: true })) {
    if (r.status === "skipped-owned" || r.path.endsWith(".json")) continue; // settings.json is merged into the user's file
    assert.match(readFileSync(join(p.root, r.path), "utf8"), /Yash Sharma/, `${r.path} carries no credit`);
  }
});
