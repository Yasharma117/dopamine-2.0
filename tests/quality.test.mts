// Evals of the evaluator. Every fixture in evals/fixtures declares, in its first line, exactly which
// findings the checker must produce (`// expect: rule, rule …` or `// expect: none`). A rule change
// that loses a catch, or adds a false positive, fails here. Run: npm run test:quality
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { review, RULES } from "../packages/quality/src/review.ts";

const ROOT = new URL("../", import.meta.url).pathname;
const registry = JSON.parse(readFileSync(join(ROOT, "packages/content/generated/registry.json"), "utf8"));
const tokenNames = [...readFileSync(join(ROOT, "packages/ui/src/generated/tokens.css"), "utf8").matchAll(/^\s*--([a-z0-9-]+)\s*:/gm)].map((m) => m[1]);
const ctx = { registry, tokenNames };

for (const kind of ["bad", "good"]) {
  const dir = join(ROOT, "evals/fixtures", kind);
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".tsx"))) {
    test(`fixture ${kind}/${f}`, () => {
      const src = readFileSync(join(dir, f), "utf8");
      const head = src.match(/^\/\/ expect: (.*)$/m);
      assert.ok(head, "fixture must declare `// expect:` on its first line");
      const expected = head![1].trim() === "none" ? [] : head![1].split(",").map((s) => s.trim()).sort();
      const r = review(src, { ...ctx, filename: f });
      assert.ok(!r.findings.some((x) => x.rule === "parse"), `parser failed: ${r.findings.find((x) => x.rule === "parse")?.message}`);
      const got = r.findings.filter((x) => x.severity !== "info").map((x) => x.rule).sort();
      assert.deepEqual(got, expected, r.findings.map((x) => `L${x.line} ${x.rule}: ${x.message}`).join("\n"));
    });
  }
}

test("every finding cites a decision that exists in guidelines/decisions", () => {
  const ids = new Set<string>();
  for (const f of readdirSync(join(ROOT, "guidelines/decisions"))) {
    for (const m of readFileSync(join(ROOT, "guidelines/decisions", f), "utf8").matchAll(/^## ([A-Z0-9]+-\d{2}) · /gm)) ids.add(m[1]);
  }
  for (const [rule, meta] of Object.entries(RULES)) {
    if (meta.decision === "AGENTS") continue; // API contract rules cite AGENTS.md itself
    assert.ok(ids.has(meta.decision), `${rule} cites ${meta.decision}, which no decision file defines`);
  }
});

test("recipes and patterns pass the gate (they are the reference — they must be clean)", () => {
  for (const dir of ["packages/ui/src/recipes", "packages/ui/src/patterns"]) {
    for (const f of readdirSync(join(ROOT, dir)).filter((x) => x.endsWith(".tsx"))) {
      const r = review(readFileSync(join(ROOT, dir, f), "utf8"), { ...ctx, filename: f });
      assert.ok(r.pass, `${dir}/${f}:\n${r.findings.map((x) => `L${x.line} ${x.rule}: ${x.message}`).join("\n")}`);
    }
  }
});

test("decision files parse: unique IDs, valid severity, every check exists", async () => {
  const { parseDecisions } = await import("../packages/quality/src/decisions.ts");
  const dir = join(ROOT, "guidelines/decisions");
  const all = readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "README.md").flatMap((f) => parseDecisions(f.replace(/\.md$/, ""), readFileSync(join(dir, f), "utf8")));
  assert.ok(all.length >= 70, `expected the full rulebook, got ${all.length}`);
  const ids = all.map((d) => d.id);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], "duplicate decision IDs");
  for (const d of all) {
    assert.ok(["error", "warn", "info", "retired"].includes(d.severity), `${d.id} severity "${d.severity}"`);
    assert.ok(d.body.includes("**Rule.**"), `${d.id} has no **Rule.** line`);
    if (d.check && !d.check.startsWith("layout/")) assert.ok(RULES[d.check], `${d.id} cites unknown check ${d.check}`);
  }
});

test("every GAP id cited in code is documented in the feedback inbox", () => {
  const inbox = readFileSync(join(ROOT, "guidelines/feedback/INBOX.md"), "utf8");
  const documented = new Set(inbox.match(/^### (GAP-\d+)/gm)?.map((h) => h.slice(4)));
  const cited = new Set<string>();
  const walk = (d: string) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(tsx?|mdx?)$/.test(n)) for (const g of readFileSync(p, "utf8").match(/GAP-\d+/g) ?? []) cited.add(g);
    }
  };
  ["packages/ui/src", "guidelines/recipes", "guidelines/decisions"].forEach((d) => walk(join(ROOT, d)));
  assert.deepEqual([...cited].filter((g) => !documented.has(g)).sort(), []);
});
