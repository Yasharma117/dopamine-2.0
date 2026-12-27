// Renders every React preview module the MCP serves in real Chromium: each must mount with no
// runtime error and draw something. The recipe module must also be interactive (the Flow works).
// Needs built previews (npm run prerender:previews) and a Chromium (PLAYWRIGHT_CHROMIUM_PATH for a
// preinstalled one). Skips otherwise.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { build } from "esbuild";

const ROOT = new URL("../", import.meta.url).pathname;
const PV = join(ROOT, "packages/mcp/data/previews");
const ready = existsSync(join(PV, "index.json"));

test("React preview modules render in Chromium", { skip: ready ? false : "previews not built" }, async (t) => {
  const { chromium } = await import("playwright");
  const css = readFileSync(join(PV, "ds.css"), "utf8");
  const TMP = join(ROOT, "node_modules/.cache/ds-previews/check");
  mkdirSync(TMP, { recursive: true });
  // One React copy for every module: bundle react + react-dom/client into a tiny host.
  writeFileSync(join(TMP, "host.js"), `import * as React from "react"; import { createRoot } from "react-dom/client"; window.React = React; window.mount = (P, el) => createRoot(el).render(React.createElement(P));`);
  const host = (await build({ entryPoints: [join(TMP, "host.js")], bundle: true, write: false, format: "iife", minify: true, define: { "process.env.NODE_ENV": '"production"' }, logLevel: "silent" })).outputFiles[0].text;
  const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {});
  try {
    for (const kind of ["components", "patterns", "recipes"]) {
      for (const f of readdirSync(join(PV, kind)).filter((x) => x.endsWith(".js"))) {
        await t.test(`${kind}/${f}`, async () => {
          const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
          const errors: string[] = [];
          page.on("pageerror", (e) => errors.push(String(e)));
          page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
          // Rewrite the module's `react` imports to the host's React (what an artifact sandbox does).
          const mod = readFileSync(join(PV, kind, f), "utf8").split('"__DOPAMINE2_CSS__"').join(JSON.stringify(css));
          const shim = `data:text/javascript,${encodeURIComponent("const R = window.React; export default R; " + Object.keys(await import("react")).filter((k) => /^[A-Za-z_$][\w$]*$/.test(k) && k !== "default").map((k) => `export const ${k} = R.${k};`).join(" "))}`;
          const src = mod.replace(/from\s*"react"/g, `from "${shim}"`);
          await page.setContent(`<!doctype html><meta charset=utf-8><div id=root></div><script>${host}</script><script type=module>${src.replace(/<\/script/gi, "<\\/script")}\n;window.mount(${/export\s*\{[^}]*?([\w$]+) as default\b/.exec(src)?.[1] ?? "undefined"}, document.getElementById("root"));</script>`);
          await page.waitForTimeout(300);
          const drawn = await page.evaluate(() => document.getElementById("root")!.querySelectorAll("*").length);
          if (kind === "recipes" && f === "login-otp.js") {
            await page.getByRole("button", { name: "Flow" }).click();
            await page.getByRole("button", { name: "Get OTP" }).click();
            await page.getByRole("button", { name: "Verify and continue" }).click();
            await page.getByText(/Logged in as/).waitFor({ timeout: 5000 });
          }
          await page.close();
          assert.deepEqual(errors, []);
          assert.ok(drawn > 10, `rendered only ${drawn} elements`);
        });
      }
    }
  } finally {
    await browser.close();
  }
});
