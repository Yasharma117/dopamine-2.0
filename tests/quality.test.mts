// Evals of the evaluator. Every fixture in evals/fixtures declares, in its first line, exactly which
// findings the checker must produce (`// expect: rule, rule …` or `// expect: none`). A rule change
// that loses a catch, or adds a false positive, fails here. Run: npm run test:quality
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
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
