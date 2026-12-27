// `ds-harness doctor` — is this design system agent-ready, and is it staying that way as it grows?
//
// It answers five questions, each with evidence, and places the system on a maturity ladder:
//   1. Described   every public component has props (registry), a doc and a story
//   2. Ruled       decisions exist, are adopted (not just proposed), and none are stale or dangling
//   3. Shown       recipes exist and are complete (job, steps, states, copy, anti-patterns)
//   4. Enforced    the edit hook, CI and generated agent files are in place and in sync
//   5. Learning    the inbox is used, the ledger records promotions, checks have eval fixtures
// `--ci` exits 1 when a hard threshold in harness.config `maturity` fails.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Profile } from "../config.js";
import { rulesFor } from "../engine/review.js";
import { docMissing } from "../engine/content.js";
import { componentNames, registry, stories, decisions, recipes, inbox, componentDocPath, suppressionsInSource, walk, read, contentDir } from "../project.js";
import { sync, PRESETS } from "../generate.js";
import { readdirSync } from "node:fs";

type Check = { level: 1 | 2 | 3 | 4 | 5; ok: boolean; hard?: boolean; label: string; detail?: string[] };

const LEVELS = ["", "Described", "Ruled", "Shown", "Enforced", "Learning"];

export function diagnose(p: Profile) {
  const checks: Check[] = [];
  const add = (c: Check) => checks.push(c);

  // ── 1. Described ─────────────────────────────────────────────────────────────────────────
  const names = componentNames(p);
  const reg = new Map(registry(p).map((e) => [e.name, e]));
  const storied = new Set(stories(p).map((s) => s.component));
  const rows = names.map((n) => {
    const doc = componentDocPath(p, n);
    const md = existsSync(doc) ? read(doc) : null;
    return { name: n, props: reg.has(n), doc: md !== null, docGaps: md ? docMissing(md) : [], story: storied.has(n) };
  });
  const complete = rows.filter((r) => r.props && r.doc && r.story);
  const coverage = names.length ? complete.length / names.length : 0;
  add({ level: 1, ok: names.length > 0, hard: true, label: `Barrel exports ${names.length} components (${p.paths.barrel})` });
  add({ level: 1, ok: rows.every((r) => r.props), hard: true, label: `Props extracted for ${rows.filter((r) => r.props).length}/${names.length}`, detail: rows.filter((r) => !r.props).map((r) => `${r.name}: not in the registry — run \`ds-harness registry\``) });
  add({ level: 1, ok: coverage >= p.maturity.componentCoverage, hard: true, label: `Component coverage ${Math.round(coverage * 100)}% (doc + story + props; threshold ${Math.round(p.maturity.componentCoverage * 100)}%)`, detail: rows.filter((r) => !r.doc || !r.story).map((r) => `${r.name}: ${[!r.doc && "no doc", !r.story && "no story"].filter(Boolean).join(", ")} → \`${p.commands.add} component ${r.name}\``) });
  const thinDocs = rows.filter((r) => r.doc && r.docGaps.length);
  add({ level: 1, ok: thinDocs.length === 0, label: `Docs with every judgement section (Use when · Don't use when · Accessibility): ${rows.filter((r) => r.doc).length - thinDocs.length}/${rows.filter((r) => r.doc).length}`, detail: thinDocs.map((r) => `${r.name}: missing ${r.docGaps.join(", ")}`) });

  // ── 2. Ruled ─────────────────────────────────────────────────────────────────────────────
  const ds = decisions(p);
  const live = ds.filter((d) => d.status !== "retired" && d.severity !== "retired");
  const ids = ds.map((d) => d.id);
  const dupes = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
  const catalogue = rulesFor(p);
  const dangling = live.filter((d) => d.check && !catalogue[d.check] && !d.check.startsWith("layout/"));
  const proposed = live.filter((d) => d.status === "proposed");
  const now = new Date().toISOString().slice(0, 10);
  const overdue = live.filter((d) => d.reviewBy && d.reviewBy < now);
  const unowned = live.filter((d) => d.severity === "error" && !d.check && !d.reviewer);
  add({ level: 2, ok: live.length > 0, hard: true, label: `${live.length} live decisions in ${new Set(live.map((d) => d.area)).size} areas` });
  add({ level: 2, ok: dupes.length === 0, hard: true, label: "Decision IDs are unique", detail: dupes.map((d) => `duplicate ${d}`) });
  add({ level: 2, ok: dangling.length === 0, hard: true, label: "Every `check:` a decision cites exists", detail: dangling.map((d) => `${d.id} → ${d.check}`) });
  add({ level: 2, ok: proposed.length === 0, label: `Adopted: ${live.length - proposed.length}/${live.length} (${proposed.length} still \`proposed\` — review and adopt or retire)`, detail: summarise(proposed.map((d) => d.area)) });
  add({ level: 2, ok: overdue.length === 0, label: `No decision past its review-by date`, detail: overdue.map((d) => `${d.id} review-by ${d.reviewBy}${d.owner ? ` (${d.owner})` : ""}`) });
  add({ level: 2, ok: unowned.length === 0, label: "Every error-severity decision is enforced by a check or owned by a reviewer", detail: unowned.map((d) => d.id) });

  // ── 3. Shown ─────────────────────────────────────────────────────────────────────────────
  const rs = recipes(p);
  const idSet = new Set(ids);
  const incomplete = rs.filter((r) => r.missing.length);
  const badRefs = rs.flatMap((r) => r.decisions.filter((id) => !idSet.has(id) && /^[A-Z]{2,4}\d?-\d{2}$/.test(id)).map((id) => `${r.slug} cites ${id}, which doesn't exist`));
  add({ level: 3, ok: rs.length > 0, label: `${rs.length} recipes`, detail: rs.length ? undefined : [`Start with your most common flow → \`${p.commands.add} recipe <slug> "<title>"\``] });
  add({ level: 3, ok: incomplete.length === 0, label: `Complete recipes: ${rs.length - incomplete.length}/${rs.length}`, detail: incomplete.map((r) => `${r.slug}: missing ${r.missing.join(", ")}`) });
  add({ level: 3, ok: badRefs.length === 0, label: "Recipes cite only decisions that exist", detail: badRefs });

  // ── 4. Enforced ──────────────────────────────────────────────────────────────────────────
  const settings = join(p.root, ".claude/settings.json");
  const hook = existsSync(settings) && /check --hook|cli\.ts --hook/.test(readFileSync(settings, "utf8"));
  const ci = existsSync(join(p.root, ".github/workflows")) && readdirSync(join(p.root, ".github/workflows")).some((f) => /ds-harness|design-quality/.test(readFileSync(join(p.root, ".github/workflows", f), "utf8")));
  const drift = sync(p, { check: true }).filter((r) => r.status === "drift").map((r) => r.path);
  const sup = suppressionsInSource(p);
  const unexplained = sup.filter((s) => s.reason.length < 12 && !/GAP-\d+/.test(s.reason));
  const gapsCited = new Set(walk(join(p.root, p.paths.components), (f) => /\.(tsx?|mdx)$/.test(f)).flatMap((f) => read(f).match(/GAP-\d+/g) ?? []));
  const known = new Set(inbox(p).map((i) => i.id));
  const unknownGaps = [...gapsCited].filter((g) => !known.has(g));
  add({ level: 4, ok: !(p.agents ?? []).includes("claude") || hook, label: "Edit hook runs the checker on every agent write (.claude/settings.json)" });
  add({ level: 4, ok: p.ci === false || ci, label: "CI runs the gate on every pull request (.github/workflows)", detail: ci ? undefined : ["`ds-harness sync` writes .github/workflows/design-quality.yml"] });
  add({ level: 4, ok: drift.length === 0, hard: true, label: "Agent instructions are in sync with config + content", detail: drift.map((d) => `${d} is stale → \`ds-harness sync\``) });
  add({ level: 4, ok: sup.length <= p.maturity.suppressionBudget, hard: true, label: `Suppressions in source: ${sup.length} (budget ${p.maturity.suppressionBudget})` });
  add({ level: 4, ok: unexplained.length === 0, hard: true, label: "Every suppression gives a reason or GAP id", detail: unexplained.map((s) => `${s.file}:${s.line} ${s.rule}`) });
  add({ level: 4, ok: unknownGaps.length === 0, hard: true, label: "Every GAP cited in code is logged in the inbox", detail: unknownGaps });

  // ── 5. Learning ──────────────────────────────────────────────────────────────────────────
  const items = inbox(p);
  const open = items.filter((i) => !/promoted|wontfix|fixed|done/.test(i.status));
  const ledger = contentDir(p, "feedback/LEDGER.md");
  const promotions = existsSync(ledger) ? read(ledger).split("\n").filter((l) => /^\| \d{4}-\d{2}-\d{2}/.test(l)).length : 0;
  const fixtureRules = new Set<string>();
  for (const f of walk(join(p.root, p.paths.evals, "fixtures"), (x) => /\.(tsx|jsx)$/.test(x))) (read(f).split("\n")[0].match(/expect:\s*(.*)/)?.[1] ?? "").split(/[,\s]+/).filter((r) => r && r !== "none").forEach((r) => fixtureRules.add(r));
  const unfixtured = Object.keys(catalogue).filter((r) => !fixtureRules.has(r));
  add({ level: 5, ok: existsSync(contentDir(p, "feedback/INBOX.md")), label: `Feedback inbox: ${items.length} entries, ${open.length} open` });
  add({ level: 5, ok: promotions > 1, label: `Learning ledger: ${promotions} recorded change(s)` });
  add({ level: 5, ok: unfixtured.length === 0, label: `Checks with an eval fixture: ${Object.keys(catalogue).length - unfixtured.length}/${Object.keys(catalogue).length}`, detail: unfixtured.map((r) => `${r}: no fixture in ${p.paths.evals}/fixtures`) });

  // Level reached = highest level whose checks (and all below) pass.
  let reached = 0;
  for (let l = 1; l <= 5; l++) {
    if (checks.filter((c) => c.level <= l).every((c) => c.ok)) reached = l;
    else break;
  }
  const hardFail = checks.filter((c) => c.hard && !c.ok);
  return { checks, reached, hardFail, components: rows, coverage, decisions: { total: live.length, proposed: proposed.length }, recipes: rs.length, presetAreas: readdirSync(join(PRESETS, "core/decisions")).length };
}

function summarise(xs: string[]): string[] {
  const m = new Map<string, number>();
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m].map(([k, n]) => `${k}: ${n}`);
}

export function doctor(p: Profile, argv: string[]): number {
  const r = diagnose(p);
  if (argv.includes("--json")) {
    process.stdout.write(JSON.stringify(r, null, 2) + "\n");
  } else {
    const verbose = argv.includes("--verbose");
    const out: string[] = [`${p.name} — ds-harness doctor`, ""];
    for (let l = 1; l <= 5; l++) {
      const cs = r.checks.filter((c) => c.level === l);
      out.push(`${cs.every((c) => c.ok) ? "✔" : "✖"} ${l}. ${LEVELS[l]}`);
      for (const c of cs) {
        out.push(`   ${c.ok ? "·" : c.hard ? "✖" : "▲"} ${c.label}`);
        if (!c.ok && c.detail?.length) for (const d of c.detail.slice(0, verbose ? 999 : 6)) out.push(`       ${d}`);
        if (!c.ok && !verbose && (c.detail?.length ?? 0) > 6) out.push(`       … ${c.detail!.length - 6} more (--verbose)`);
      }
    }
    out.push("", `Maturity: level ${r.reached}/5${r.reached ? ` — ${LEVELS[r.reached]}` : ""}. ${r.hardFail.length ? `${r.hardFail.length} hard failure(s) (✖) fail \`doctor --ci\`.` : "No hard failures."}`);
    process.stdout.write(out.join("\n") + "\n");
  }
  return argv.includes("--ci") && r.hardFail.length ? 1 : 0;
}
