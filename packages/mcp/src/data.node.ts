// Loads McpData for the stdio server from the package's bundled ./data directory (copied in by
// scripts/bundle-mcp.mjs at build time). Paths are relative to this file, NOT the repo — so the
// package runs correctly when installed anywhere.
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import type { McpData, Entry, PreviewMeta } from "./tools.js";
import type { Decision } from "./vendor/quality/decisions.js";

const DATA = join(dirname(fileURLToPath(import.meta.url)), "../data");

const read = (p: string) => readFileSync(p, "utf8");
const readJson = <T>(p: string, fallback: T): T => (existsSync(p) ? (JSON.parse(read(p)) as T) : fallback);
function readDir(dir: string, ext: RegExp = /\.(md|html)$/): Record<string, string> {
  const out: Record<string, string> = {};
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir)) if (ext.test(f)) out[f.replace(ext, "")] = read(join(dir, f));
  return out;
}
function readTree(dir: string, base = dir, out: Record<string, string> = {}): Record<string, string> {
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) readTree(p, base, out);
    else out[relative(base, p).split("\\").join("/")] = read(p);
  }
  return out;
}

export function loadData(): McpData {
  const KB = join(DATA, "knowledgebase");
  const PV = join(DATA, "previews");
  const registry: Entry[] = JSON.parse(read(join(DATA, "registry.json")));
  const react: Record<string, string> = {};
  for (const kind of ["components", "patterns", "recipes"]) for (const [k, v] of Object.entries(readDir(join(PV, kind), /\.js$/))) react[`${kind}/${k}`] = v;
  return {
    registry,
    componentDocs: readDir(join(KB, "components")),
    patternDocs: readDir(join(KB, "patterns")),
    generalDocs: readDir(join(KB, "general")),
    tokens: JSON.parse(read(join(DATA, "tokens.json"))),
    agentRules: existsSync(join(DATA, "AGENTS.md")) ? read(join(DATA, "AGENTS.md")) : "",
    previews: readDir(join(PV, "components"), /\.html$/),
    patternPreviews: readDir(join(PV, "patterns"), /\.html$/),
    recipePreviews: readDir(join(PV, "recipes"), /\.html$/),
    reactPreviews: react,
    previewIndex: readJson<PreviewMeta[]>(join(PV, "index.json"), []),
    css: existsSync(join(PV, "ds.css")) ? read(join(PV, "ds.css")) : "",
    decisions: readJson<Decision[]>(join(DATA, "decisions.json"), []),
    decisionDocs: readDir(join(KB, "decisions"), /\.md$/),
    recipeDocs: readDir(join(KB, "recipes"), /\.md$/),
    tokenNames: readJson<string[]>(join(DATA, "token-names.json"), []),
    appTemplate: readTree(join(DATA, "templates", "react-app"))
  };
}
