// Builds every MCP preview from the Storybook story files, in two formats, from ONE esbuild bundle
// per story file:
//
//   html  — server-rendered static markup of the showcase story (FigmaVariants / Storyboard / Screen)
//   react — a self-contained ES module (only `react` external) whose default export renders ANY of
//           the file's stories with a story switcher. Interactive: recipe flows actually click
//           through, sheets open, steppers count. Paste it into a React artifact or any React app.
//
// Plus, per story file, its readable React source (story + local screens, imports rewritten to
// "@dopamine2.0/ui") in index.json `files`. React is the MCP's default format; html is the fallback.
//
// Both reference the design-system CSS through a placeholder that the MCP splices in at response
// time, so the ~100KB stylesheet is stored once (data/previews/ds.css), not once per preview.
//
// Stories are real Storybook CSF files, so the bundle stubs what only Storybook provides:
// `storybook/test` (play functions are not run), `?raw` markdown docs (loaded as text).
//
// Output: packages/mcp/data/previews/{components,patterns,recipes}/<slug>.{html,js} + index.json
// Run: node scripts/build-previews.mjs   (part of `npm run build`)
import { build } from "esbuild";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const UI = join(ROOT, "packages/ui/src");
const OUT = join(ROOT, "packages/mcp/data/previews");
const TMP = join(ROOT, "node_modules/.cache/ds-previews");
export const CSS_PLACEHOLDER = "__DOPAMINE2_CSS__";

rmSync(OUT, { recursive: true, force: true });
rmSync(TMP, { recursive: true, force: true });
for (const d of ["components", "patterns", "recipes"]) mkdirSync(join(OUT, d), { recursive: true });
mkdirSync(TMP, { recursive: true });

// ── CSS, once ─────────────────────────────────────────────────────────────────────────────────
const tokensCss = readFileSync(join(UI, "generated/tokens.css"), "utf8");
const stylesCss = readFileSync(join(UI, "styles.css"), "utf8")
  .replace(/@import\s+["'][^"']*tokens\.css["'];?/g, "")
  .replace(/@font-face\s*\{[\s\S]*?\}/g, ""); // font files don't travel; the stack falls back to system-ui
writeFileSync(join(OUT, "ds.css"), tokensCss + "\n" + stylesCss);

// ── Targets ───────────────────────────────────────────────────────────────────────────────────
const registry = JSON.parse(readFileSync(join(ROOT, "packages/content/generated/registry.json"), "utf8"));
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const targets = [];
for (const f of readdirSync(UI).filter((f) => f.endsWith(".stories.tsx"))) targets.push({ kind: "components", file: join(UI, f) });
for (const d of ["patterns", "recipes"]) {
  const dir = join(UI, d);
  if (existsSync(dir)) for (const f of readdirSync(dir).filter((f) => f.endsWith(".stories.tsx"))) targets.push({ kind: d, file: join(dir, f) });
}

// ── esbuild plumbing ──────────────────────────────────────────────────────────────────────────
const stubs = {
  name: "storybook-stubs",
  setup(b) {
    b.onResolve({ filter: /^storybook\/test$|^@storybook\/test$/ }, () => ({ path: "sb-test", namespace: "stub" }));
    b.onLoad({ filter: /^sb-test$/, namespace: "stub" }, () => ({
      contents: `const noop = () => {}; export const fn = () => { const f = (...a) => {}; f.mockName = () => f; return f; };
        export const expect = () => new Proxy({}, { get: () => noop }); export const userEvent = new Proxy({}, { get: () => async () => {} });
        export const within = () => new Proxy({}, { get: () => () => null }); export const waitFor = async (f) => f?.();`,
      loader: "js"
    }));
    b.onResolve({ filter: /\?raw$/ }, (a) => ({ path: join(a.resolveDir, a.path.replace(/\?raw$/, "")), namespace: "raw" }));
    b.onLoad({ filter: /.*/, namespace: "raw" }, (a) => ({ contents: `export default ${JSON.stringify(readFileSync(a.path, "utf8"))};`, loader: "js" }));
    b.onResolve({ filter: /^@dopamine2\.0\/ui$/ }, () => ({ path: join(UI, "index.ts") }));
    b.onResolve({ filter: /\.css$/ }, () => ({ path: "css", namespace: "stub" }));
    b.onLoad({ filter: /^css$/, namespace: "stub" }, () => ({ contents: "", loader: "js" }));
  }
};

// The entry wraps the CSF module: picks the showcase story, renders any story as a component (so
// render functions that use hooks are safe), and exposes a default <Preview/> with a switcher.
const entry = (storyFile, title) => `
import * as React from "react";
import * as mod from ${JSON.stringify(storyFile)};
const meta = mod.default ?? {};
// CSF: every capitalised named export is a story: an object (CSF3, may be empty) or a function (CSF2).
const isStory = (v, k) => /^[A-Z]/.test(k) && v && (typeof v === "object" || typeof v === "function") && !Array.isArray(v);
export const stories = Object.entries(mod).filter(([k, v]) => k !== "default" && isStory(v, k)).map(([k, s]) => ({ key: k, name: s.name ?? k.replace(/_$/, "").replace(/([a-z])([A-Z])/g, "$1 $2"), story: s }));
const prefer = ["FigmaVariants", "Storyboard_", "Storyboard", "Screen", "Flow", "Playground"];
export const showcase = prefer.map((p) => stories.findIndex((s) => s.key === p)).find((i) => i >= 0) ?? 0;
export function Story({ index }) {
  const raw = stories[index]?.story ?? {};
  const s = typeof raw === "function" ? { render: raw, ...raw } : raw;
  const args = { ...(meta.args ?? {}), ...(s.args ?? {}) };
  if (s.render) return s.render(args, { args, globals: {}, parameters: { ...(meta.parameters ?? {}), ...(s.parameters ?? {}) } });
  return meta.component ? React.createElement(meta.component, args) : null;
}
class Boundary extends React.Component {
  constructor(p) { super(p); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() { return this.state.error ? React.createElement("pre", { style: { color: "#b42318", whiteSpace: "pre-wrap" } }, String(this.state.error)) : this.props.children; }
}
const CSS = ${JSON.stringify(CSS_PLACEHOLDER)};
export const title = ${JSON.stringify(title)};
export default function Preview({ initial }) {
  const [i, setI] = React.useState(initial ?? showcase);
  const h = React.createElement;
  return h("div", { style: { fontFamily: "var(--font-family-body, system-ui), system-ui, sans-serif", color: "var(--semantic-color-content-primary)", background: "#f7f8fa", minHeight: "100vh", padding: 24, boxSizing: "border-box" } },
    h("style", null, CSS),
    h("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 24 } },
      h("strong", { style: { marginRight: 8 } }, title),
      stories.map((s, k) => h("button", { key: s.key, type: "button", onClick: () => setI(k), "aria-pressed": k === i,
        style: { font: "inherit", fontSize: 13, padding: "6px 12px", borderRadius: 999, cursor: "pointer", border: "1px solid #d0d5dd", background: k === i ? "#101828" : "#fff", color: k === i ? "#fff" : "#101828" } }, s.name))),
    h(Boundary, { key: i }, h(Story, { index: i })));
}
`;

const common = {
  bundle: true,
  format: "esm",
  jsx: "transform",
  jsxFactory: "React.createElement",
  jsxFragment: "React.Fragment",
  // The UI package's tsconfig asks for the automatic runtime (react/jsx-runtime). Override it so the
  // module imports nothing but `react` — what an artifact sandbox or any React app can provide.
  tsconfigRaw: { compilerOptions: { jsx: "react", jsxFactory: "React.createElement", jsxFragmentFactory: "React.Fragment" } },
  inject: [join(TMP, "react-shim.js")],
  external: ["react", "react-dom"],
  plugins: [stubs],
  loader: { ".svg": "dataurl", ".png": "dataurl", ".jpg": "dataurl", ".md": "text" },
  logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"' }
};
writeFileSync(join(TMP, "react-shim.js"), `import * as React from "react"; export { React };`);

const { createElement } = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");

// ── Readable React source ─────────────────────────────────────────────────────────────────────
// The bundle above is for *running*. Agents and designers also need the code they can read, copy
// and edit: the story file plus every local screen/kit file it pulls in, with imports of
// design-system components rewritten to the package barrel, exactly as a consumer app writes them.
const barrel = readFileSync(join(UI, "index.ts"), "utf8");
const barrelModules = new Set([...barrel.matchAll(/from\s+"\.\/([^"]+?)(?:\.js)?"/g)].map((m) => join(UI, m[1])));
barrelModules.add(join(UI, "index"));
const resolveLocal = (from, spec) => {
  const base = join(dirname(from), spec.replace(/\.js$/, ""));
  for (const ext of [".tsx", ".ts"]) if (existsSync(base + ext)) return { base, file: base + ext };
  return null;
};
function readableSource(storyFile) {
  const files = {};
  const visit = (file) => {
    const key = relative(UI, file).split("\\").join("/");
    if (key in files) return;
    files[key] = ""; // reserve before recursing (import cycles)
    files[key] = readFileSync(file, "utf8").replace(/(from\s+)"(\.{1,2}\/[^"?]+)"/g, (all, pre, spec) => {
      const hit = resolveLocal(file, spec);
      if (!hit) return all;
      if (barrelModules.has(hit.base)) return `${pre}"@dopamine2.0/ui"`;
      if (!/[\\/]generated[\\/]/.test(hit.file)) visit(hit.file); // generated asset data isn't reading material
      return all;
    });
  };
  visit(storyFile);
  return files;
}

const index = [];
let ok = 0;
const failed = [];
for (const t of targets) {
  const rel = relative(ROOT, t.file);
  const src = readFileSync(t.file, "utf8");
  const title = src.match(/title:\s*"([^"]+)"/)?.[1] ?? rel;
  const name = title.split("/").pop().trim();
  const entryFile = join(TMP, `${slug(rel)}.entry.js`);
  writeFileSync(entryFile, entry(t.file, title));
  try {
    // Browser module (minified) — the `react` format.
    const web = await build({ ...common, entryPoints: [entryFile], write: false, minify: true, platform: "browser", target: "es2020" });
    // Node module — imported here to server-render the `html` format from the very same code.
    const nodeOut = join(TMP, `${slug(rel)}.node.mjs`);
    await build({ ...common, entryPoints: [entryFile], outfile: nodeOut, platform: "node", target: "node20" });
    const m = await import(pathToFileURL(nodeOut).href + `?v=${Date.now()}`);
    const body = renderToStaticMarkup(createElement(m.Story, { index: m.showcase }));

    const entryInRegistry = t.kind === "components" ? registry.find((e) => e.name.toLowerCase() === name.toLowerCase()) : null;
    // Recipes are keyed by their guideline doc (login-otp), so get_recipe and preview_recipe share names.
    const docSlug = src.match(/guidelines\/recipes\/([a-z0-9-]+)\.md\?raw/)?.[1];
    const key = entryInRegistry?.slug ?? (t.kind === "recipes" && docSlug ? docSlug : slug(name));
    if (t.kind === "components" && !entryInRegistry) console.warn(`build-previews: no registry entry for "${name}" — stored as ${key}`);
    writeFileSync(join(OUT, t.kind, `${key}.html`), body);
    writeFileSync(join(OUT, t.kind, `${key}.js`), web.outputFiles[0].text);
    const storyIdBase = slug(title).replace(/-+/g, "-");
    index.push({ kind: t.kind, key, title, source: rel, stories: m.stories.map((s) => s.name), showcase: m.stories[m.showcase]?.name, storyIds: m.stories.map((s) => `${storyIdBase}--${slug(s.name)}`), files: readableSource(t.file), bytes: { html: body.length, react: web.outputFiles[0].text.length } });
    ok++;
  } catch (e) {
    failed.push(`${rel}: ${String(e.message ?? e).split("\n")[0]}`);
  }
}
writeFileSync(join(OUT, "index.json"), JSON.stringify(index, null, 2));
const total = index.reduce((n, x) => n + x.bytes.html + x.bytes.react, 0);
console.log(`build-previews: ${ok}/${targets.length} story files → html + react (${(total / 1e6).toFixed(2)}MB, CSS stored once) → packages/mcp/data/previews`);
for (const f of failed) console.warn("  ✖", f);
if (failed.length) process.exitCode = 1;
