// `ds-harness init` — make an existing React design system agent-ready in one step.
//
// Detects what it can (component barrel, tokens CSS, Storybook, which component plays which role),
// asks only for what it can't, then writes: harness.config.mjs · the design content folder
// (decisions from the core preset, rendered with your components and marked `proposed`; recipe,
// component and feedback scaffolding) · eval fixture folders · agent instructions, skills, reviewer
// agents, the edit hook and CI (via sync).
//
//   ds-harness init                 interactive
//   ds-harness init --yes [--name Acme --package @acme/ui --components src/components --tokens src/tokens.css --content design --agents claude,cursor,codex]
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync, copyFileSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { createInterface } from "node:readline/promises";
import { resolveConfig, type HarnessConfig, type Roles } from "../config.js";
import { barrelExports } from "../engine/content.js";
import { CREDIT, PRESETS, TEMPLATES, render, renderTemplateFile, sync, today, vars } from "../generate.js";
import { extractRegistry, walk } from "../project.js";

const opt = (argv: string[], k: string) => {
  const i = argv.indexOf(k);
  return i >= 0 ? argv[i + 1] : undefined;
};

/** Best guesses from the repository — every one can be overridden by a flag or the prompt. */
export function detect(root: string) {
  const pkg = existsSync(join(root, "package.json")) ? JSON.parse(readFileSync(join(root, "package.json"), "utf8")) : {};
  // The barrel is whichever index.ts(x) exports the most components (src/components, src/ui, lib,
  // packages/*/src … wherever the team put it). Ties go to the shallower path.
  const skip = /node_modules|storybook-static|\/dist\/|\/build\/|\/\.[^/]+\//;
  const barrels = walk(root, (f) => /\/index\.tsx?$/.test(f) && !skip.test(f))
    .map((f) => ({ f: relative(root, f), n: barrelExports(readFileSync(f, "utf8")) }))
    .sort((a, b) => b.n.length - a.n.length || a.f.split("/").length - b.f.split("/").length);
  const best = barrels[0]?.n.length ? barrels[0] : undefined;
  const [components, barrel, names] = best ? [dirname(best.f), best.f, best.n] : [undefined, undefined, [] as string[]];
  const css = walk(root, (f) => f.endsWith(".css") && !f.includes("storybook-static") && statSync(f).size < 2e6)
    .map((f) => ({ f, n: (readFileSync(f, "utf8").match(/^\s*--[a-z0-9-]+\s*:/gm) ?? []).length }))
    // A file named like tokens wins over a bundle that happens to define more variables.
    .sort((a, b) => Number(/token/i.test(b.f.split("/").pop()!)) - Number(/token/i.test(a.f.split("/").pop()!)) || b.n - a.n)[0];
  const find = (re: RegExp) => names.find((n) => re.test(n));
  const roles: Roles = {};
  const button = find(/^Button$/) ?? find(/Button$/);
  if (button) roles.button = { component: button }; // add `primary: { variant: "primary" }` so the one-primary check can run
  const sheet = find(/^(Bottom)?Sheet$|Drawer|BottomSheet|Bottomsheet/);
  if (sheet) roles.sheet = { component: sheet };
  const dialog = find(/^(Dialog|Modal|AlertDialog)$/) ?? find(/Dialog|Modal/);
  if (dialog) roles.dialog = { component: dialog };
  const toast = find(/Toast|Snackbar/);
  if (toast) roles.toast = { component: toast };
  for (const [k, re] of [["actionBar", /ActionBar|BottomBar|Footer/], ["textField", /^(TextField|Input|InputField|TextInput)$/], ["header", /Header|AppBar|NavBar|TopBar/], ["tooltip", /Tooltip/], ["checkbox", /Checkbox/], ["radio", /^Radio/], ["toggle", /Toggle|Switch/]] as const) {
    const n = find(re);
    if (n) (roles as Record<string, string>)[k] = n;
  }
  roles.controls = [button, roles.textField, roles.checkbox, roles.radio, roles.toggle].filter(Boolean) as string[];
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  return {
    name: (pkg.name ?? "design-system").replace(/^@[^/]+\//, "").replace(/(^|-)([a-z])/g, (_: string, __: string, c: string) => c.toUpperCase()),
    package: pkg.name ?? "@acme/ui",
    components,
    barrel,
    names,
    tokensCss: css && css.n >= 10 ? relative(root, css.f) : undefined,
    storybook: existsSync(join(root, ".storybook")) || Object.keys(deps).some((d) => d.startsWith("@storybook/")),
    roles
  };
}

export async function init(root: string, argv: string[]): Promise<number> {
  if (existsSync(join(root, "harness.config.mjs")) && !argv.includes("--force")) {
    console.error("harness.config.mjs already exists. Use `ds-harness sync` to regenerate, `upgrade` for new framework versions, or --force.");
    return 1;
  }
  const d = detect(root);
  const yes = argv.includes("--yes") || !process.stdin.isTTY;
  const rl = yes ? null : createInterface({ input: process.stdin, output: process.stdout });
  const ask = async (q: string, def?: string) => opt(argv, `--${q.split(" ")[0].toLowerCase()}`) ?? (rl ? (await rl.question(`${q}${def ? ` (${def})` : ""}: `)).trim() || def : def);

  console.log(`${CREDIT}\n\nds-harness init — found ${d.names.length} components${d.components ? ` in ${d.components}` : ""}${d.tokensCss ? `, tokens in ${d.tokensCss}` : ""}${d.storybook ? ", Storybook" : ""}.\n`);
  const name = (await ask("Name of the design system", d.name))!;
  const product = await ask("Product it serves", name);
  const pkgName = (opt(argv, "--package") ?? (await ask("Package agents import from", d.package)))!;
  const components = (opt(argv, "--components") ?? (await ask("Components folder", d.components ?? "src/components")))!;
  const tokensCss = opt(argv, "--tokens") ?? (await ask("Tokens CSS file", d.tokensCss ?? ""));
  const content = (opt(argv, "--content") ?? (await ask("Folder for decisions, recipes and feedback", "design")))!;
  rl?.close();

  const agents = (opt(argv, "--agents") ?? "claude,cursor,codex").split(",") as HarnessConfig["agents"];
  const config: HarnessConfig = {
    name,
    product,
    package: pkgName,
    platform: "mobile-web",
    paths: {
      components,
      barrel: d.barrel && d.components === components ? d.barrel : join(components, "index.ts"),
      ...(tokensCss ? { tokensCss } : {}),
      content,
      stories: [components, "src/screens"],
      compositions: ["src/screens", join(components, "patterns"), join(components, "recipes")],
      screens: "src/screens",
      evals: "evals"
    },
    roles: d.roles,
    tokens: { spacingPrefix: "space", grid: 4 },
    copy: { locale: "en", properNouns: [name] },
    render: { storybookUrl: "http://localhost:6006", widths: [360] },
    agents,
    presets: ["core"]
  };
  writeFileSync(join(root, "harness.config.mjs"), configSource(config));
  console.log("  + harness.config.mjs");

  const p = resolveConfig(config, root);
  scaffoldContent(p.root, content, p);
  for (const k of ["good", "bad"]) {
    mkdirSync(join(root, "evals/fixtures", k), { recursive: true });
    const keep = join(root, "evals/fixtures", k, ".gitkeep");
    if (!existsSync(keep)) writeFileSync(keep, "");
  }
  try {
    const r = await extractRegistry(p);
    console.log(`  + registry: props for ${r.length} components (${p.paths.out}/registry.json)`);
  } catch (e) {
    console.log(`  ! registry: ${(e as Error).message.split("\n")[0]} — install react-docgen-typescript, then run \`ds-harness registry\``);
  }
  for (const r of sync(p)) if (r.status !== "unchanged") console.log(`  ${r.status === "written" ? "+" : "·"} ${r.path}${r.status === "skipped-owned" ? " (yours; left alone)" : ""}`);

  console.log(`\nDone. Next:
  1. Review harness.config.mjs — especially \`roles\` (which component is the sheet, the toast, the primary button).
  2. ${content}/decisions/ holds ${countRules(join(root, content, "decisions"))} rules from the core preset, all \`proposed\`. Adopt, edit or retire them.
  3. Write your first recipe: \`ds-harness add recipe <slug> "<title>"\` for the flow your users do most.
  4. \`ds-harness doctor\` shows what's missing; \`ds-harness check\` runs the gate.`);
  return 0;
}

const countRules = (dir: string) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "README.md").reduce((n, f) => n + (readFileSync(join(dir, f), "utf8").match(/^## [A-Z0-9]+-\d+ · /gm) ?? []).length, 0) : 0);

export function scaffoldContent(root: string, content: string, p: ReturnType<typeof resolveConfig>) {
  const v = vars(p);
  const dst = (rel: string) => join(root, content, rel);
  const put = (rel: string, text: string) => {
    if (existsSync(dst(rel))) return;
    mkdirSync(dirname(dst(rel)), { recursive: true });
    writeFileSync(dst(rel), text);
    console.log(`  + ${join(content, rel)}`);
  };
  // Static scaffolding (READMEs, inbox, ledger) — files starting with "_" are templates for `add`.
  const tree = (dir: string, base = dir): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? tree(join(dir, f), base) : [relative(base, join(dir, f))]));
  for (const rel of tree(join(TEMPLATES, "content")).filter((f) => !f.split("/").pop()!.startsWith("_"))) {
    const presetRules = (p.presets ?? []).reduce((n, name) => n + countRules(join(PRESETS, name, "decisions")), 0);
    put(rel, render(readFileSync(join(TEMPLATES, "content", rel), "utf8"), { ...v, presetCount: String(presetRules), today: today() }, rel));
  }
  for (const name of p.presets ?? []) {
    const dir = join(PRESETS, name, "decisions");
    if (!existsSync(dir)) {
      console.log(`  ! preset "${name}" not found`);
      continue;
    }
    for (const f of readdirSync(dir)) put(join("decisions", f), renderTemplateFile(join(dir, f), v));
  }
  void copyFileSync;
}

function configSource(c: HarnessConfig): string {
  const body = JSON.stringify(c, null, 2).replace(/"([a-zA-Z_][\w]*)":/g, "$1:");
  return `// ds-harness configuration: everything the framework knows about this design system.
// ${CREDIT} · MIT licence.
// Rules are written against roles; \`roles\` says which of your components plays each one.
// Every option is documented in the ds-harness README (packages/harness/README.md).
/** @type {import("ds-harness/config").HarnessConfig} */
export default ${body};
`;
}
