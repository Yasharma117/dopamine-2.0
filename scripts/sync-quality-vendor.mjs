// The MCP package compiles with rootDir=src and must run on the edge (no fs), so it can't import
// packages/quality directly. This copies the pure, dependency-free engine files into
// packages/mcp/src/vendor/quality/. `--check` fails if the copy has drifted (run by test:quality).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "packages/quality/src");
const DEST = join(ROOT, "packages/mcp/src/vendor/quality");
const FILES = ["jsx.ts", "review.ts", "decisions.ts"];
const banner = (f) => `// GENERATED — copy of packages/quality/src/${f}. Edit the original, then run: node scripts/sync-quality-vendor.mjs\n`;
const check = process.argv.includes("--check");
const drift = [];
mkdirSync(DEST, { recursive: true });
for (const f of FILES) {
  const want = banner(f) + readFileSync(join(SRC, f), "utf8");
  const path = join(DEST, f);
  if (check) {
    if (!existsSync(path) || readFileSync(path, "utf8") !== want) drift.push(f);
  } else writeFileSync(path, want);
}
if (check && drift.length) {
  console.error(`MCP vendor copy of the quality engine is stale: ${drift.join(", ")}. Run: node scripts/sync-quality-vendor.mjs`);
  process.exit(1);
}
if (!check) console.log(`sync-quality-vendor: ${FILES.length} files → packages/mcp/src/vendor/quality/`);
