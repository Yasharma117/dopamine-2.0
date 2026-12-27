// Runtime layout measurement — the half of the quality gate static analysis can't do.
// Renders a story/screen in Chromium at phone sizes and measures what a reviewer would eyeball:
//   layout/horizontal-overflow  LAY-07  content clipped by (or spilling out of) a phone-width frame
//   layout/tap-target           ACT-09  interactive boxes under the minimum tap size
//   layout/edge-alignment       LAY-02  free-standing text whose left edge is off the page gutter
//   layout/truncation           CPY-08  text cut off with an ellipsis or overflow
//
//   npm run ds:measure -- recipes-login-with-otp--storyboard [more ids…]
//   npm run ds:measure -- --url http://localhost:5173/#/render/screens/address-picker
// Options: --base <storybook url> (default render.storybookUrl) · --json · --shots <dir>
// Needs a running Storybook (or any page with phone frames). Widths, frame selector, tap size,
// gutter and the DS class prefix come from the profile (`render` in harness.config).
// Set PLAYWRIGHT_CHROMIUM_PATH to use a preinstalled Chromium.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Profile } from "../config.js";

type PageOpts = { width: number; frame: string; tap: number; cls: string; gutter: number; fields: string };

type Finding = { rule: string; decision: string; severity: "error" | "warn"; message: string; frame: string; example?: string; count?: number };

// Runs in the page. Kept self-contained (no closures) because Playwright serialises it.
function measureInPage(o: PageOpts): (Omit<Finding, "frame"> & { frame: string })[] {
  const out: (Omit<Finding, "frame"> & { frame: string })[] = [];
  const frames = [...document.querySelectorAll<HTMLElement>(o.frame)].filter((f) => f.clientWidth === o.width || Math.round(f.getBoundingClientRect().width) === o.width);
  const roots = frames.length ? frames : [document.querySelector<HTMLElement>("#storybook-root") ?? document.body];
  const label = (el: Element) => (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().replace(/\s+/g, " ").slice(0, 60);
  const visible = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    // Screen-reader-only text (1px boxes, clip/clip-path) is hidden on purpose — never a layout finding.
    const srOnly = r.width <= 1 || r.height <= 1 || (cs.clip !== "auto" && cs.clip !== "") || (cs.clipPath !== "none" && cs.clipPath !== "");
    return r.width > 0 && r.height > 0 && !srOnly && cs.visibility !== "hidden" && cs.display !== "none" && Number(cs.opacity) > 0;
  };
  // Nearest ancestor that clips horizontally and actually cuts this element off (not a scroller).
  const clippedBy = (el: HTMLElement, r: DOMRect, frameH: number): HTMLElement | null => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const ox = getComputedStyle(p).overflowX;
      if (ox === "visible") continue;
      // A short strip that only scrolls sideways is an intentional carousel (chips, tabs). A screen-height
      // vertical scroller that also scrolls sideways is the LAY-07 bug, not a carousel.
      const carousel = p.scrollWidth > p.clientWidth && p.scrollHeight <= p.clientHeight + 1 && p.clientHeight < frameH / 2;
      if ((ox === "auto" || ox === "scroll") && carousel) return null;
      const pr = p.getBoundingClientRect();
      if (r.right > pr.right - p.clientLeft + 1 || r.left < pr.left + p.clientLeft - 1) return p;
    }
    return null;
  };
  const global = new Set<string>(); // DS-internal findings are reported once per run, not per frame
  for (const root of roots) {
    const caption = root.closest("figure")?.querySelector("figcaption")?.textContent?.trim();
    const frame = root.closest<HTMLElement>("[data-frame]")?.dataset.frame || caption || root.getAttribute("aria-label") || "page";
    const fr = root.getBoundingClientRect();
    const contentLeft = fr.left + root.clientLeft;
    const overlayOpen = !!root.querySelector('[role="dialog"]');
    const push = (f: Omit<Finding, "frame">, dsInternal: boolean) => {
      const k = f.rule + f.message + (f.example ?? "") + (dsInternal ? "" : frame);
      if (global.has(k)) return;
      global.add(k);
      out.push({ ...f, frame: dsInternal ? "DS component" : frame });
    };

    for (const el of root.querySelectorAll<HTMLElement>("*")) {
      if (!visible(el)) continue;
      const r = el.getBoundingClientRect();
      const ds = el.closest(`[class*="${o.cls}"]`);
      const cs = getComputedStyle(el);

      // Spill: a container whose content is wider than it (overflow visible) and pokes into the page margin.
      // The DS 6-digit OTP (344px in a 328px content box) is the canonical case.
      // Only content-box elements (starting inside the 16px margin) are checked: full-bleed chrome (headers,
      // bands) legitimately touches the frame edge. A deliberate, documented bleed opts out with
      // data-ds-bleed="<reason>" on the bleeding wrapper.
      const inset = r.left - contentLeft >= 12;
      const bleed = !!el.closest("[data-ds-bleed]") || !!el.querySelector(":scope > [data-ds-bleed]");
      if (el !== root && inset && !bleed && cs.overflowX === "visible" && el.scrollWidth > el.clientWidth + 3 && el.clientWidth > 0) {
        const spill = el.scrollWidth - el.clientWidth;
        const right = r.left + el.clientLeft + el.scrollWidth;
        const marginEdge = contentLeft + root.clientWidth - 16;
        if (right > marginEdge + 1) push({ rule: "layout/horizontal-overflow", decision: "LAY-07", severity: "error", message: `"${label(el)}" is ${spill}px wider than its container and runs ${Math.round(right - marginEdge)}px into the 16px page margin.` }, false);
      }

      if (el.children.length === 0 || el.matches("input, button")) {
        const clip = clippedBy(el, r, fr.height);
        if (clip) {
          const cr = clip.getBoundingClientRect();
          const px = Math.round(Math.max(r.right - cr.right, cr.left - r.left));
          // A DS component clipping its own text is truncation by design (a copy-length problem);
          // anything clipped by the screen or a composition container is a layout bug.
          if (clip !== root && clip.closest(`[class*="${o.cls}"]`)) push({ rule: "layout/truncation", decision: "CPY-08", severity: "warn", message: `"${label(el)}" is cut off by ${px}px — shorten the copy.` }, false);
          else push({ rule: "layout/horizontal-overflow", decision: "LAY-07", severity: "error", message: `"${label(el)}" is clipped by ${px}px at this width.` }, false);
        }
      }

      const interactive = el.matches('button, a[href], input:not([type=hidden]), [role="button"], [role="radio"], [role="checkbox"], [role="tab"], [role="switch"]');
      const fieldInternal = el.matches("input") && (o.fields ? el.closest(o.fields) : null);
      if (interactive && !fieldInternal && !el.closest("label") && (r.width < o.tap || r.height < o.tap)) {
        const underScrim = overlayOpen && !el.closest('[role="dialog"]');
        const cls = (ds?.className.toString().split(/\s+/).find((c) => c.startsWith(o.cls)) ?? "").replace(/__.*/, "");
        const size = `${Math.round(r.width)}×${Math.round(r.height)}`;
        if (underScrim) continue;
        if (ds) push({ rule: "layout/tap-target", decision: "ACT-09", severity: "warn", message: `${cls}: ${el.tagName.toLowerCase()} hit area under ${o.tap}×${o.tap} (${r.height < o.tap ? `${Math.round(r.height)}px tall` : `${Math.round(r.width)}px wide`})`, example: `"${label(el)}" ${size}` }, true);
        else push({ rule: "layout/tap-target", decision: "ACT-09", severity: "warn", message: `${el.tagName.toLowerCase()} "${label(el)}" is ${size} — under ${o.tap}×${o.tap}.` }, false);
      }

      const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
      if (ownText && (cs.textOverflow === "ellipsis" || cs.overflow === "hidden") && el.scrollWidth > el.clientWidth + 1) {
        push({ rule: "layout/truncation", decision: "CPY-08", severity: "warn", message: `"${label(el)}" is truncated at this width.` }, false);
      }

      if (ownText && !ds && !el.closest('[role="dialog"]') && frames.length) {
        const x = Math.round(r.left - contentLeft);
        const centred = cs.textAlign === "center" || !!el.closest('[style*="text-align: center"]');
        if (x > 0 && x < 40 && x !== o.gutter && !centred) push({ rule: "layout/edge-alignment", decision: "LAY-02", severity: "warn", message: `"${label(el)}" starts at x=${x}; page content aligns to x=${o.gutter}.` }, false);
      }
    }
  }
  return out;
}

export async function measure(p: Profile, argv: string[]): Promise<number> {
  const args = [...argv];
  const opt = (k: string) => {
    const i = args.indexOf(k);
    return i >= 0 ? args.splice(i, 2)[1] : undefined;
  };
  const base = opt("--base") ?? p.render.storybookUrl;
  const url = opt("--url");
  const shots = opt("--shots") ?? join(p.root, p.paths.out, "shots");
  const json = args.includes("--json");
  const ids = args.filter((a) => !a.startsWith("--"));
  const targets = url ? [{ id: url, href: url }] : ids.map((id) => ({ id, href: `${base}/iframe.html?id=${id}&viewMode=story` }));
  if (!targets.length) {
    console.error(`Usage: ${p.commands.measure} <storyId…> | --url <url>`);
      return 64;
  }


  const opts: PageOpts = { width: p.render.widths[0], frame: p.render.frame, tap: p.render.minTapTarget, cls: p.render.classPrefix ?? "ds-", gutter: p.render.gutter ?? 16, fields: p.render.fieldSelector ?? "" };
  const { chromium } = await import("playwright");
    const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  // tsx/esbuild `keepNames` wraps functions in __name(); the serialised page function needs it defined.
  await page.addInitScript("window.__name = (f) => f;");
  mkdirSync(shots, { recursive: true });
  const all: (Finding & { target: string })[] = [];
  const dsSeen = new Map<string, Finding>();
  for (const t of targets) {
    await page.goto(t.href, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    const raw = (await page.evaluate(measureInPage, opts)) as unknown as Finding[];
    // DS-internal findings: one line per component+problem across the whole run, with a count.
    const found: Finding[] = [];
    for (const f of raw) {
      if (f.frame !== "DS component") { found.push(f); continue; }
      const seen = dsSeen.get(f.message);
      if (seen) { seen.count = (seen.count ?? 1) + 1; continue; }
      const agg = { ...f, count: 1 };
      dsSeen.set(f.message, agg);
      found.push(agg);
    }
    const shot = join(shots, `${t.id.replace(/[^a-z0-9-]+/gi, "_")}.png`);
    await page.screenshot({ path: shot, fullPage: true });
    for (const f of found) all.push({ ...f, target: t.id });
    if (!json) {
      const own = found.filter((f) => f.frame !== "DS component");
      console.log(`${own.some((f) => f.severity === "error") ? "FAIL" : "PASS"} ${t.id} — ${own.length} screen finding(s) · screenshot ${shot}`);
      for (const f of found.filter((f) => f.frame !== "DS component")) console.log(`  ${f.severity === "error" ? "✖" : "▲"} [${f.frame}] ${f.rule} [${f.decision}] ${f.message}`);
    }
  }
  await browser.close();
  if (!json && dsSeen.size) {
    console.log(`\nDS-level debt seen in this run (fix in the component, not the screen — log it in the feedback inbox):`);
    for (const f of dsSeen.values()) console.log(`  ▲ ${f.rule} [${f.decision}] ${f.message} — ${f.count}× e.g. ${f.example}`);
  }
  if (json) process.stdout.write(JSON.stringify(all, null, 2) + "\n");
  mkdirSync(join(p.root, p.paths.out), { recursive: true });
  writeFileSync(join(p.root, p.paths.out, "layout-latest.json"), JSON.stringify(all, null, 2));
  return all.some((f) => f.severity === "error") ? 1 : 0;

}
