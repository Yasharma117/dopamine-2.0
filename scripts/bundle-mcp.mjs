// Copies the canonical generated docs/tokens/rules into packages/mcp/data (for the stdio package)
// AND assembles a single edge-bundle.json (the full McpData incl. previews) that the Worker route
// imports — one JSON import, no fs/glob at the edge. Run AFTER generate:registry and
// build-previews. Single source of truth: everything here is a copy of a generated file.
import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const GEN = join(ROOT, "packages/content/generated");
const DATA = join(ROOT, "packages/mcp/data");

mkdirSync(DATA, { recursive: true });
cpSync(join(GEN, "registry.json"), join(DATA, "registry.json"));
cpSync(join(GEN, "decisions.json"), join(DATA, "decisions.json"));
rmSync(join(DATA, "knowledgebase"), { recursive: true, force: true });
cpSync(join(GEN, "knowledgebase"), join(DATA, "knowledgebase"), { recursive: true });
cpSync(join(ROOT, "packages/tokens/tokens.json"), join(DATA, "tokens.json"));
cpSync(join(ROOT, "AGENTS.md"), join(DATA, "AGENTS.md"));
rmSync(join(DATA, "templates"), { recursive: true, force: true });
cpSync(join(ROOT, "templates/react-app"), join(DATA, "templates/react-app"), { recursive: true, filter: (p) => !/node_modules|\.tgz$|dist$/.test(p) });
const tokensCss = readFileSync(join(ROOT, "packages/ui/src/generated/tokens.css"), "utf8");
writeFileSync(join(DATA, "token-names.json"), JSON.stringify([...tokensCss.matchAll(/^\s*--([a-z0-9-]+)\s*:/gm)].map((m) => m[1])));

// Assemble the edge bundle from the just-copied data + built previews.
const KB = join(DATA, "knowledgebase");
const PV = join(DATA, "previews");
const readDir = (dir, ext = /\.(md|html)$/) => {
  const out = {};
  if (existsSync(dir)) for (const f of readdirSync(dir)) if (ext.test(f)) out[f.replace(ext, "")] = readFileSync(join(dir, f), "utf8");
  return out;
};
const readTree = (dir, base = dir, out = {}) => {
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) readTree(p, base, out);
    else out[relative(base, p).split("\\").join("/")] = readFileSync(p, "utf8");
  }
  return out;
};
if (!existsSync(join(PV, "index.json"))) throw new Error("bundle-mcp: run scripts/build-previews.mjs first");
const reactPreviews = {};
for (const kind of ["components", "patterns", "recipes"]) for (const [k, v] of Object.entries(readDir(join(PV, kind), /\.js$/))) reactPreviews[`${kind}/${k}`] = v;
const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const bundle = {
  registry: json(join(DATA, "registry.json")),
  componentDocs: readDir(join(KB, "components")),
  patternDocs: readDir(join(KB, "patterns")),
  generalDocs: readDir(join(KB, "general")),
  tokens: json(join(DATA, "tokens.json")),
  agentRules: readFileSync(join(DATA, "AGENTS.md"), "utf8"),
  previews: readDir(join(PV, "components"), /\.html$/),
  patternPreviews: readDir(join(PV, "patterns"), /\.html$/),
  recipePreviews: readDir(join(PV, "recipes"), /\.html$/),
  reactPreviews,
  previewIndex: json(join(PV, "index.json")),
  css: readFileSync(join(PV, "ds.css"), "utf8"),
  decisions: json(join(DATA, "decisions.json")),
  decisionDocs: readDir(join(KB, "decisions"), /\.md$/),
  recipeDocs: readDir(join(KB, "recipes"), /\.md$/),
  tokenNames: json(join(DATA, "token-names.json")),
  appTemplate: readTree(join(DATA, "templates/react-app"))
};
const out = JSON.stringify(bundle);
writeFileSync(join(DATA, "edge-bundle.json"), out);

console.log(
  `bundle-mcp: data/ copied + edge-bundle.json written (${(out.length / 1e6).toFixed(1)}MB · ${Object.keys(bundle.previews).length} component, ` +
    `${Object.keys(bundle.recipePreviews).length} recipe previews · ${Object.keys(reactPreviews).length} React modules · ${bundle.decisions.length} decisions)`
);
