// Reads a design-system project from disk through its profile: the component registry, tokens,
// decisions, recipes, component docs, stories and the feedback inbox. Everything the CLI commands
// need, loaded one way.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, relative, dirname, basename } from "node:path";
import type { Profile } from "./config.js";
import type { RegistryEntry, CheckProfile } from "./engine/review.js";
import { parseDecisions, parseRecipe, parseInbox, barrelExports, slugOf, type Decision, type Recipe, type InboxItem } from "./engine/content.js";

export const abs = (p: Profile, rel: string) => join(p.root, rel);
export const read = (file: string) => readFileSync(file, "utf8");

export function walk(dir: string, test: (f: string) => boolean, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  if (statSync(dir).isFile()) return test(dir) ? (out.push(dir), out) : out;
  for (const f of readdirSync(dir)) {
    if (f === "node_modules" || f.startsWith(".") || f === "dist") continue;
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, test, out);
    else if (test(p)) out.push(p);
  }
  return out;
}

export const checkProfile = (p: Profile): CheckProfile => ({ name: p.name, package: p.package, roles: p.roles, extraExports: p.extraExports, defaultCopy: p.defaultCopy, tokens: p.tokens, copy: p.copy, rules: p.rules });

export function tokenNames(p: Profile): string[] {
  if (!p.paths.tokensCss || !existsSync(abs(p, p.paths.tokensCss))) return [];
  return [...read(abs(p, p.paths.tokensCss)).matchAll(/^\s*--([a-z0-9-]+)\s*:/gm)].map((m) => m[1]);
}

/** Public components to document: barrel exports minus `extraExports` (icons, constants, helpers). */
export function componentNames(p: Profile): string[] {
  const barrel = abs(p, p.paths.barrel);
  const extra = new Set(p.extraExports ?? []);
  return existsSync(barrel) ? barrelExports(read(barrel)).filter((n) => !extra.has(n)) : [];
}

/** The generated registry lives next to run output so adopters don't have to commit it. */
export const registryCache = (p: Profile) => abs(p, join(p.paths.out, "registry.json"));

/** Registry: the adopter's own if configured, else the one `ds-harness registry` extracted. */
export function registry(p: Profile): RegistryEntry[] {
  const own = p.paths.registry && abs(p, p.paths.registry);
  const file = own && existsSync(own) ? own : registryCache(p);
  if (!existsSync(file)) return [];
  return JSON.parse(read(file)) as RegistryEntry[];
}

/**
 * Extract props from TypeScript for every component the barrel exports (react-docgen-typescript,
 * loaded lazily so the checker itself stays dependency-free).
 */
export async function extractRegistry(p: Profile): Promise<RegistryEntry[]> {
  const docgen = await import("react-docgen-typescript");
  const dir = abs(p, p.paths.components);
  const parser = docgen.withCompilerOptions(
    { esModuleInterop: true, jsx: 4 },
    {
      savePropValueAsString: true,
      shouldExtractLiteralValuesFromEnum: true,
      shouldRemoveUndefinedFromOptional: true,
      propFilter: (prop) => !prop.parent || (prop.parent.fileName.startsWith(dir) && !prop.parent.fileName.includes("node_modules"))
    }
  );
  const out: RegistryEntry[] = [];
  for (const name of componentNames(p)) {
    const file = [".tsx", ".ts"].map((e) => join(dir, name + e)).find(existsSync);
    if (!file) continue;
    const comp = parser.parse(file).find((c) => c.displayName === name);
    if (!comp) continue;
    out.push({
      name,
      props: Object.values(comp.props)
        .filter((x) => x.name !== "className")
        .map((x) => {
          const t = x.type as { name: string; value?: { value: string }[] };
          return { name: x.name, type: t.name === "enum" && Array.isArray(t.value) ? t.value.map((v) => v.value).join(" | ") : t.name, required: x.required };
        })
    });
  }
  const file = registryCache(p);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(out, null, 2));
  return out;
}

export const contentDir = (p: Profile, sub: string) => abs(p, join(p.paths.content, sub));

export function decisions(p: Profile): Decision[] {
  const dir = contentDir(p, "decisions");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md") && f !== "README.md")
    .sort()
    .flatMap((f) => parseDecisions(f.replace(/\.md$/, ""), read(join(dir, f))));
}

export function recipes(p: Profile): (Recipe & { file: string })[] {
  const dir = contentDir(p, "recipes");
  if (!existsSync(dir)) return [];
  const names = componentNames(p);
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md") && f !== "README.md")
    .sort()
    .map((f) => ({ ...parseRecipe(f.replace(/\.md$/, ""), read(join(dir, f)), names), file: relative(p.root, join(dir, f)) }));
}

export function inbox(p: Profile): InboxItem[] {
  const f = contentDir(p, "feedback/INBOX.md");
  return existsSync(f) ? parseInbox(read(f)) : [];
}

export const componentDocPath = (p: Profile, name: string) => abs(p, p.paths.componentDoc.replace("{Name}", name).replace("{slug}", slugOf(name)));

/** Story files and the component each one is about (from `component: X` or the file name). */
export function stories(p: Profile): { file: string; component?: string; title?: string }[] {
  return p.paths.stories
    .flatMap((d) => walk(abs(p, d), (f) => /\.stories\.(tsx|jsx|ts)$/.test(f)))
    .map((file) => {
      const src = read(file);
      return { file: relative(p.root, file), component: src.match(/\bcomponent:\s*([A-Z][A-Za-z0-9]*)/)?.[1] ?? basename(file).split(".")[0], title: src.match(/title:\s*"([^"]+)"/)?.[1] };
    });
}

/** Compositions in scope for the checker: everything under `compositions`, plus composition dirs inside the component folder. */
export function inScope(p: Profile, file: string): boolean {
  const rel = relative(p.root, file).split("\\").join("/");
  if (!/\.(tsx|jsx)$/.test(rel) || rel.includes("node_modules")) return false;
  const comp = p.paths.components.replace(/\/$/, "") + "/";
  if (rel.startsWith(comp)) return p.paths.compositionDirs.some((d) => rel.startsWith(comp + d + "/"));
  return true;
}

export function suppressionsInSource(p: Profile): { file: string; line: number; rule: string; reason: string }[] {
  const out: { file: string; line: number; rule: string; reason: string }[] = [];
  const roots = [...new Set([p.paths.components, ...p.paths.compositions])];
  for (const r of roots)
    for (const f of walk(abs(p, r), (x) => /\.(tsx|jsx|ts)$/.test(x)))
      read(f)
        .split("\n")
        .forEach((ln, i) => {
          const m = ln.match(/ds-quality-ignore-next-line\s+([a-z0-9/,\s-]+?)(?::\s*(.*?))?(\*\/|$)/);
          if (m) out.push({ file: relative(p.root, f), line: i + 1, rule: m[1].trim(), reason: (m[2] ?? "").trim() });
        });
  return out;
}
