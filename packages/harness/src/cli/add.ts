// `ds-harness add <kind> …` — the governed doors a design system grows through. Each door writes
// the same trail (doc/story/rule/recipe skeleton) so nothing lands undocumented.
//
//   add component <Name>
//   add pattern <Name>
//   add recipe <slug> "<title>"
//   add decision <area> "<title>" [--severity warn] [--reviewer ux] [--check <rule>] [--owner @x] [--prefix ABC]
//   add gap "<title>" | add feedback "<title>" [--kind rule-change] [--by <who>]
//   add fixture <name> --bad|--good [--expect rule,rule]
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import type { Profile } from "../config.js";
import { areaPrefix, nextDecisionId, nextInboxId, slugOf } from "../engine/content.js";
import { abs, componentDocPath, componentNames, contentDir, decisions, inbox, stories } from "../project.js";
import { TEMPLATES, render, today, addDays, vars } from "../generate.js";

const tpl = (p: string) => readFileSync(join(TEMPLATES, "content", p), "utf8");
const pascal = (s: string) => s.replace(/(^|[-_\s]+)([a-z0-9])/gi, (_, __, c: string) => c.toUpperCase());

function write(p: Profile, file: string, content: string, created: string[]) {
  if (existsSync(file)) {
    console.log(`  · exists  ${relative(p.root, file)}`);
    return;
  }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
  created.push(relative(p.root, file));
  console.log(`  + created ${relative(p.root, file)}`);
}

function storybookImport(p: Profile): string {
  const pkg = join(p.root, "package.json");
  const deps = existsSync(pkg) ? JSON.stringify(JSON.parse(readFileSync(pkg, "utf8"))) : "";
  return deps.includes("@storybook/react-vite") ? "@storybook/react-vite" : "@storybook/react";
}

const opt = (argv: string[], k: string) => {
  const i = argv.indexOf(k);
  return i >= 0 ? argv[i + 1] : undefined;
};

export function add(p: Profile, argv: string[]): number {
  const [kind, a, b] = argv.filter((x, i) => !x.startsWith("--") && !(i > 0 && argv[i - 1].startsWith("--")));
  const created: string[] = [];
  const sb = storybookImport(p);
  const comp = abs(p, p.paths.components);

  switch (kind) {
    case "component": {
      if (!a || !/^[A-Z][A-Za-z0-9]*$/.test(a)) return usage("add component <PascalName>");
      write(p, componentDocPath(p, a), render(tpl("components/_component.md"), { name: a, storyTitle: `Components/${a}` }), created);
      if (!stories(p).some((s) => s.component === a))
        write(p, join(comp, `${a}.stories.tsx`), `import type { Meta, StoryObj } from "${sb}";\nimport { ${a} } from "./${a}";\n\nconst meta = { title: "Components/${a}", component: ${a} } satisfies Meta<typeof ${a}>;\nexport default meta;\ntype Story = StoryObj<typeof meta>;\n\n// One story per variant and state. The checker reads prop unions from ${a}.tsx; the doctor checks this file exists.\nexport const Default: Story = { args: {} };\n`, created);
      const exported = componentNames(p).includes(a);
      next([
        existsSync(join(comp, `${a}.tsx`)) ? `${a}.tsx exists` : `Write ${relative(p.root, join(comp, `${a}.tsx`))} with typed props (literal unions for variants).`,
        exported ? "Exported from the barrel" : `Export it from ${p.paths.barrel}.`,
        `Fill Use when / Don't use when / Accessibility in the doc. Map it in harness.config roles if it plays one.`,
        `Run \`${p.commands.bin ?? "npx ds-harness"} registry\` (props) and \`${p.commands.doctor}\`.`
      ]);
      break;
    }
    case "pattern": {
      if (!a || !/^[A-Z][A-Za-z0-9]*$/.test(a)) return usage("add pattern <PascalName>");
      const dir = join(comp, "patterns");
      write(p, join(dir, `${a}.tsx`), `// Pattern: ${a}. A reusable arrangement of ${p.name} components used by more than one screen.\n// Compose from the design system only (tokens for spacing and colour). Gate it before use.\nimport { } from "../index";\n\nexport type ${a}Props = {};\n\nexport function ${a}(_props: ${a}Props) {\n  return null;\n}\n`, created);
      write(p, join(dir, `${a}.stories.tsx`), `import type { Meta, StoryObj } from "${sb}";\nimport { ${a} } from "./${a}";\n\nconst meta = { title: "Patterns/${a}", component: ${a}, parameters: { layout: "centered" } } satisfies Meta<typeof ${a}>;\nexport default meta;\n\nexport const Screen: StoryObj<typeof meta> = { args: {} };\n`, created);
      next([`Build it, then run the gate (\`${p.commands.check} ${relative(p.root, join(dir, `${a}.tsx`))}\`).`, "Reference it from the recipes that use it."]);
      break;
    }
    case "recipe": {
      if (!a || !/^[a-z0-9-]+$/.test(a)) return usage('add recipe <kebab-slug> "<Title>"');
      write(p, contentDir(p, `recipes/${a}.md`), render(tpl("recipes/_recipe.md"), { slug: a, title: b ?? pascal(a) }), created);
      next([
        "Fill Job · Steps (surface per step + decision IDs) · State matrix · Copy deck · Anti-patterns.",
        `Build the screens in ${p.paths.compositionDirs[0] ? join(p.paths.components, p.paths.compositionDirs.find((d) => d === "recipes") ?? p.paths.compositionDirs[0]) : p.paths.screens}/${pascal(a)}.tsx with a Storyboard + Flow story.`,
        `\`${p.commands.doctor}\` checks the recipe is complete.`
      ]);
      break;
    }
    case "decision": {
      if (!a || !b) return usage('add decision <area> "<title>" [--severity warn|error|info] [--reviewer ux|copy|code|layout|a11y] [--check <rule>] [--owner @who]');
      const file = contentDir(p, `decisions/${a}.md`);
      const existing = existsSync(file) ? readFileSync(file, "utf8") : null;
      const prefix = (existing && areaPrefix(existing)) ?? opt(argv, "--prefix") ?? a.replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase();
      const id = nextDecisionId(prefix, decisions(p));
      if (existing === null) write(p, file, render(tpl("decisions/_area.md"), { title: pascal(a) }), created);
      const check = opt(argv, "--check");
      const rule = render(tpl("decisions/_rule.md"), {
        id,
        title: b,
        severity: opt(argv, "--severity") ?? "warn",
        status: opt(argv, "--status") ?? "proposed",
        reviewer: opt(argv, "--reviewer") ?? "ux",
        checkMeta: check ? ` · \`check: ${check}\`` : "",
        owner: opt(argv, "--owner") ?? "@design-systems",
        today: today(),
        reviewBy: addDays(p.maturity.staleAfterDays)
      });
      appendFileSync(file, rule);
      console.log(`  + ${id} appended to ${relative(p.root, file)} (status: proposed)`);
      next(["Write Rule · Use when · Fails when · ✅/❌ code · Why.", "A human adopts it (status: active) — the ds-learn skill walks through it.", `Record it in ${p.paths.content}/feedback/LEDGER.md.`]);
      break;
    }
    case "gap":
    case "feedback": {
      if (!a) return usage(`add ${kind} "<one-line problem>" [--kind …] [--by <who>]`);
      const file = contentDir(p, "feedback/INBOX.md");
      if (!existsSync(file)) return usage("No feedback inbox — run `ds-harness init`.");
      const id = nextInboxId(kind === "gap" ? "GAP" : "FB", inbox(p));
      const entry = render(tpl("feedback/_entry.md"), { id, title: a, kind: kind === "gap" ? "ds-gap" : (opt(argv, "--kind") ?? "judgement-call"), today: today(), by: opt(argv, "--by") ?? "agent" });
      const md = readFileSync(file, "utf8");
      const heading = kind === "gap" ? /^## Design-system gaps.*$/m : /^## (Rule and recipe feedback|Rule feedback|Feedback).*$/m;
      const h = md.match(heading);
      let out: string;
      if (h && h.index !== undefined) {
        const after = h.index + h[0].length;
        const nextH = md.slice(after).search(/^## /m);
        const at = nextH >= 0 ? after + nextH : md.length;
        out = md.slice(0, at).replace(/\s*$/, "\n") + entry + "\n" + md.slice(at);
      } else out = md.replace(/\s*$/, "\n") + entry;
      writeFileSync(file, out);
      console.log(`  + ${id} added to ${relative(p.root, file)}`);
      if (kind === "gap") next([`Cite ${id} wherever code works around it (suppressions, bleeds, comments).`]);
      break;
    }
    case "fixture": {
      if (!a || (!argv.includes("--bad") && !argv.includes("--good"))) return usage("add fixture <name> --bad|--good [--expect rule,rule]");
      const good = argv.includes("--good");
      const expect = good ? "none" : (opt(argv, "--expect") ?? "<rule ids>");
      write(p, abs(p, join(p.paths.evals, "fixtures", good ? "good" : "bad", `${slugOf(a)}.tsx`)), `// expect: ${expect}\n// ${good ? "A correct composition the checker must accept." : "A mistake agents make; the checker must flag exactly the rules above."}\nimport { } from "${p.package}";\n\nexport const Screen = () => null;\n`, created);
      break;
    }
    default:
      return usage("add component|pattern|recipe|decision|gap|feedback|fixture …");
  }
  void vars;
  return 0;
}

function next(steps: string[]) {
  console.log("\nNext:");
  steps.forEach((s, i) => console.log(`  ${i + 1}. ${s}`));
}
function usage(u: string): number {
  console.error(`Usage: ds-harness ${u}`);
  return 64;
}
