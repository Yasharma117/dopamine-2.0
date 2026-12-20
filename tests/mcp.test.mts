// MCP tool contract tests: exercise every tool through the same handlers the stdio server and the
// edge route use, against the bundled data. Needs `npm run prerender:previews && npm run bundle:mcp`
// (part of `npm run build`); skips with a note when the bundle hasn't been built.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const DATA = new URL("../packages/mcp/data/", import.meta.url).pathname;
const built = existsSync(DATA + "previews/index.json") && existsSync(DATA + "decisions.json");

test("MCP tools", { skip: built ? false : "MCP data not built — run npm run prerender:previews && npm run bundle:mcp" }, async (t) => {
  const { loadData } = await import("../packages/mcp/src/data.node.js");
  const { createHandlers, TOOL_DEFS } = await import("../packages/mcp/src/tools.js");
  const h = createHandlers(loadData());
  const call = (name: string, args: Record<string, unknown> = {}) => {
    const r = h[name](args);
    return { text: r.content[0].text, isError: !!r.isError };
  };

  await t.test("every declared tool has a handler", () => {
    for (const d of TOOL_DEFS) assert.ok(h[d.name], `no handler for ${d.name}`);
  });

  await t.test("decisions: list, by id, by area, by question", () => {
    assert.match(call("list_decisions").text, /OVL-02/);
    const byId = call("get_decisions", { query: "OVL-01, OVL-02" }).text;
    assert.match(byId, /## OVL-01 ·/);
    assert.match(byId, /## OVL-02 ·/);
    assert.match(call("get_decisions", { query: "overlays" }).text, /OVL-11/);
    assert.match(call("get_decisions", { query: "bottom sheet or full page for an address form?" }).text, /OVL-0[1345]/);
  });

  await t.test("recipes: list, get by slug and words, preview html + react", () => {
    const list = call("list_recipes").text;
    for (const r of ["login-otp", "search-to-cart", "apply-coupon", "select-address", "upload-prescription", "book-lab-test"]) assert.match(list, new RegExp(r));
    assert.match(call("get_recipe", { name: "coupon" }).text, /Copy deck/i);
    const html = call("preview_recipe", { name: "login-otp" }).text;
    assert.match(html, /```html\n<!doctype html>/);
    assert.match(html, /--semantic-color-/, "CSS spliced into the page");
    const react = call("preview_recipe", { name: "login-otp", format: "react" }).text;
    assert.match(react, /```jsx\n/);
    assert.doesNotMatch(react, /__DOPAMINE2_CSS__/, "CSS placeholder replaced");
    assert.match(react, /from"react"|from "react"/);
    assert.doesNotMatch(react, /from\s*"(?!react")[^"]+"/, "only react is imported");
  });

  await t.test("component + pattern previews in both formats", () => {
    assert.match(call("preview_component", { name: "Button" }).text, /<!doctype html>/);
    assert.match(call("preview_component", { name: "Button", format: "react" }).text, /export\s*\{|export default/);
    assert.match(call("preview_pattern", { name: "cart-checkout", format: "react" }).text, /```jsx/);
  });

  await t.test("review_code catches a nested sheet and a hallucinated prop", () => {
    const bad = `import { Bottomsheet, Button } from "@dopamine2.0/ui";
export const S = () => (<Bottomsheet title="Pick address"><Bottomsheet title="Add new" /><Button type="Fill" state="Primary" size="Huge">OK</Button></Bottomsheet>);`;
    const r = call("review_code", { code: bad });
    assert.match(r.text, /FAIL/);
    assert.match(r.text, /OVL-02/);
    assert.match(r.text, /api\/invalid-value/);
    const good = readFileSync(new URL("../templates/react-app/src/App.tsx", import.meta.url), "utf8");
    assert.match(call("review_code", { code: good, filename: "App.tsx" }).text, /# review_code — PASS/);
  });

  await t.test("scaffold_react_app returns a complete app", () => {
    const s = call("scaffold_react_app").text;
    for (const f of ["package.json", "index.html", "vite.config.ts", "src/main.tsx", "src/App.tsx", "AGENTS.md"]) assert.match(s, new RegExp("### `" + f.replace(".", "\\.") + "`"));
    assert.match(s, /@dopamine2\.0\/ui\/styles\.css/);
  });
});
