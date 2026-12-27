// Builds the `core` rule preset from a design system's proven decision files.
//
// The framework's starter rules are not invented: they are the rules an adopter (Dopamine2.0 first)
// proved in production, with every component name replaced by a role placeholder. `init` renders
// them back with the new adopter's components (or generic names), marked `status: proposed`, so a
// team adopts each rule deliberately instead of inheriting someone else's rulebook silently.
//
//   node packages/harness/scripts/build-preset.mjs <decisions dir> [--exclude commerce-health]
//
// This is also the upstream path: a rule an adopter proves can be promoted into the framework.
import { readFileSync, readdirSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "../presets/core/decisions");
const [src = "guidelines/decisions", ...rest] = process.argv.slice(2);
const exclude = new Set(["README.md", ...(rest.includes("--exclude") ? rest[rest.indexOf("--exclude") + 1].split(",").map((s) => `${s}.md`) : ["commerce-health.md"])]);
const VERSION = JSON.parse(readFileSync(join(HERE, "../package.json"), "utf8")).version.split(".")[0];

// Dopamine2.0 component → role. Order matters only for readability; \b keeps words whole.
const ROLES = [
  ["Bottomsheet", "sheet"], ["Snackbar", "toast"], ["Dialog", "dialog"], ["ActionBar", "actionBar"], ["InputField", "textField"],
  ["PageHeader", "header"], ["Tooltip", "tooltip"], ["Checkbox", "checkbox"], ["Radio", "radio"], ["Toggle", "toggle"], ["Button", "button"]
];
const TEXT = [
  [/@dopamine2\.0\/ui/g, "{{package}}"],
  [/Tata 1mg/g, "{{product}}"],
  [/\b1mg\b/g, "{{product}}"],
  [/Dopamine2\.0|Dopamine/g, "{{name}}"],
  [/\b360px\b/g, "{{width}}px"],
  [/\b360\b(?=\s*(px|wide|-px|×))/g, "{{width}}"],
  // Numbers that are Dopamine's, not the rule's: the sheet cap, the page gutter, the gate commands.
  [/\b600(?=px, the sheet's cap|px sheet\b)/g, "{{sheetMax}}"],
  [/height=\{600\}/g, "height={{{sheetMax}}}"],
  [/128–600px/g, "128–{{sheetMax}}px"],
  [/height > 600/g, "height > {{sheetMax}}"],
  [/x = 16 and end at x = 344/g, "x = {{gutter}} and end at x = {{contentEnd}}"],
  [/inside the 16px margins/g, "inside the {{gutter}}px margins"],
  [/\(e\.g\. the 344px DS OTP inside a 328px content box, GAP-07\)/g, "(e.g. a component the system has not fixed yet, logged as a GAP)"],
  [/npm run ds:measure/g, "{{cmd.measure}}"],
  [/npm run ds:check/g, "{{cmd.check}}"],
  [/ \(`npm run test:storybook`\)/g, ""],
  // CPY-02 is rupee-specific in Dopamine; the preset keeps the rule (one money format) and takes the
  // format from config.copy.currency.
  [/CPY-02 · Rupees: ₹, no space, Indian grouping/g, "CPY-02 · Money has one format, everywhere"],
  [/\*\*Rule\.\*\* `₹1,299`[^]*?`1299\/-`\./, "**Rule.** Write money as {{currencyExample}}. Never {{currencyWrong}}."],
  // Every other amount in an example takes the adopter's currency symbol.
  [/₹(?=\d)/g, "{{currencySymbol}}"]
];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const areas = [];
for (const f of readdirSync(src).filter((f) => f.endsWith(".md") && !exclude.has(f)).sort()) {
  let md = readFileSync(join(src, f), "utf8");
  for (const [re, to] of TEXT) md = md.replace(re, to);
  for (const [name, role] of ROLES) md = md.replace(new RegExp(`\\b${name}\\b`, "g"), `{{role.${role}}}`);
  // Lifecycle: preset rules arrive proposed, with provenance.
  md = md.replace(/^(`severity: [a-z]+`)(?![^\n]*`status:)/gm, `$1 · \`status: proposed\` · \`source: preset:core@${VERSION}\``);
  writeFileSync(join(OUT, f), md);
  const rules = (md.match(/^## [A-Z0-9]+-\d+ · /gm) ?? []).length;
  areas.push({ file: f, prefix: md.match(/^## ([A-Z0-9]+)-\d+ · /m)?.[1], title: md.match(/^# (.+)$/m)?.[1], rules });
}
writeFileSync(join(OUT, "../preset.json"), JSON.stringify({ name: "core", version: VERSION, builtFrom: "Dopamine2.0 (adopter #1)", areas }, null, 2) + "\n");
console.log(`preset core@${VERSION}: ${areas.length} areas, ${areas.reduce((n, a) => n + a.rules, 0)} rules → ${OUT}`);
