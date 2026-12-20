// Pure Dopamine2.0 MCP tool logic — no fs, no transport, no SDK import. Both shells consume this:
// the stdio server (src/index.ts) and the edge HTTP route (app/mcp/route.ts). Each shell supplies
// the data (bundled files for Node, Vite-globbed strings for the edge) via `McpData`.
import { review, formatReports, RULES } from "./vendor/quality/review.js";
import type { Decision } from "./vendor/quality/decisions.js";

export type Entry = {
  slug: string;
  name: string;
  summary: string;
  category: string;
  status: string;
  storyId?: string;
  prompts: string[];
  variants: string[];
  states: string[];
};

export type PreviewMeta = { kind: "components" | "patterns" | "recipes"; key: string; title: string; source: string; stories: string[]; storyIds: string[]; showcase?: string; files?: Record<string, string> };

export type McpData = {
  registry: Entry[];
  componentDocs: Record<string, string>; // slug -> markdown
  patternDocs: Record<string, string>; // pattern name -> markdown
  generalDocs: Record<string, string>; // topic -> markdown
  tokens: Record<string, unknown>; // parsed tokens.json
  agentRules: string; // AGENTS.md
  previews: Record<string, string>; // component slug -> SSR body HTML (page shell + CSS added on response)
  patternPreviews: Record<string, string>; // pattern name -> SSR body HTML
  recipePreviews?: Record<string, string>; // recipe slug -> SSR body HTML (storyboard)
  reactPreviews?: Record<string, string>; // "<kind>/<key>" -> ES module, default export <Preview/>
  previewIndex?: PreviewMeta[];
  css?: string; // the design-system stylesheet, stored once
  decisions?: Decision[];
  decisionDocs?: Record<string, string>; // area -> markdown
  recipeDocs?: Record<string, string>; // recipe slug -> markdown (README = index)
  tokenNames?: string[]; // CSS custom properties that exist, for review_code
  appTemplate?: Record<string, string>; // path -> file, for scaffold_react_app
};

export type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };
export type ToolDef = { name: string; description: string; inputSchema: Record<string, unknown> };

const text = (t: string): ToolResult => ({ content: [{ type: "text", text: t }] });
const err = (t: string): ToolResult => ({ content: [{ type: "text", text: t }], isError: true });
const noArgs = { type: "object", properties: {}, additionalProperties: false };

// Deployed origin so preview "View live" links and the bundled previews' asset/storybook URLs
// resolve from claude.ai web — relative paths are dead once the preview leaves this origin.
// Override via MCP_SITE_URL if the domain changes.
const SITE_URL = (typeof process !== "undefined" && process.env?.MCP_SITE_URL) || "https://dopamine2-0.dopamine-ds.workers.dev";
const absolutize = (html: string): string => html.replace(/(src|href)="\/(assets|storybook)\//g, `$1="${SITE_URL}/$2/`);

export const GENERAL_TOPICS = ["install", "theming-tokens", "conventions"] as const;
const TOKEN_CATEGORIES = ["base", "semantic", "component", "space", "radius", "layout", "font", "shadow"] as const;
const FORMAT = { type: "string", enum: ["react", "html"], description: "react (default): the readable React source (story + screens, importing from @dopamine2.0/ui) AND a runnable, self-contained ES module (only `react` imported) whose default export renders every story with a switcher — render it as a React artifact or drop it into any React app. html: a static, non-interactive snapshot, only for viewers that cannot run React." };
const CSS_PLACEHOLDER = "__DOPAMINE2_CSS__";

export const TOOL_DEFS: ToolDef[] = [
  { name: "list_components", description: "List every Dopamine2.0 component with a one-line summary, category, and status.", inputSchema: noArgs },
  {
    name: "search_components",
    description: "Find the right Dopamine2.0 component(s) by intent/keywords (e.g. 'tab bar', 'otp input', 'toast').",
    inputSchema: { type: "object", properties: { query: { type: "string", description: "What the UI needs, in plain words." } }, required: ["query"], additionalProperties: false }
  },
  {
    name: "get_component_docs",
    description: "Full docs for one component: real props (from TypeScript), variants/states, do/don't, accessibility, and a usage example. Read this before using a component.",
    inputSchema: { type: "object", properties: { name: { type: "string", description: "Component name or slug, e.g. 'Snackbar' or 'snackbar'." } }, required: ["name"], additionalProperties: false }
  },
  { name: "list_patterns", description: "List composed multi-component patterns (recipes) available.", inputSchema: noArgs },
  { name: "get_pattern_docs", description: "Full recipe for one composed pattern.", inputSchema: { type: "object", properties: { name: { type: "string" } }, required: ["name"], additionalProperties: false } },
  {
    name: "get_general_docs",
    description: "Setup and cross-cutting guidance: install, theming-tokens, conventions.",
    inputSchema: { type: "object", properties: { topic: { type: "string", enum: [...GENERAL_TOPICS] } }, required: ["topic"], additionalProperties: false }
  },
  {
    name: "get_tokens",
    description: "Design token values (colours, spacing, radius, typography, shadow). Optionally filter by top-level category.",
    inputSchema: { type: "object", properties: { category: { type: "string", enum: [...TOKEN_CATEGORIES] } }, additionalProperties: false }
  },
  { name: "get_agent_rules", description: "Returns AGENTS.md — the rules to drop into a project so agents build with Dopamine2.0 correctly.", inputSchema: noArgs },
  {
    name: "preview_component",
    description: "Render one component's Storybook stories (every Figma variant) in React: the readable story source (imports from @dopamine2.0/ui) plus a runnable module to show as a React artifact. format \"html\" gives a static snapshot instead.",
    inputSchema: { type: "object", properties: { name: { type: "string", description: "Component name or slug." }, format: FORMAT }, required: ["name"], additionalProperties: false }
  },
  {
    name: "preview_pattern",
    description: "Render a composed pattern (e.g. cart-checkout) in React: its readable screen source plus a runnable module. format \"html\" gives a static snapshot.",
    inputSchema: { type: "object", properties: { name: { type: "string" }, format: FORMAT }, required: ["name"], additionalProperties: false }
  },
  {
    name: "list_decisions",
    description: "List the design decision rules (patterns + anti-patterns) by area: overlays (sheet vs page vs dialog), actions, feedback, forms, navigation, layout, copy, commerce-health, accessibility. Each has an ID like OVL-02.",
    inputSchema: noArgs
  },
  {
    name: "get_decisions",
    description: "Get decision rules with their 'Use when', 'Fails when', ✅/❌ code and why. Pass an area ('overlays'), one or more IDs ('OVL-01, OVL-02'), or a question ('bottom sheet or full page?').",
    inputSchema: { type: "object", properties: { query: { type: "string" } }, required: ["query"], additionalProperties: false }
  },
  {
    name: "list_recipes",
    description: "List end-to-end product workflow recipes (login with OTP, search to cart, apply coupon, select address, upload prescription, book lab test). Start any multi-screen flow from the closest one.",
    inputSchema: noArgs
  },
  {
    name: "get_recipe",
    description: "A full workflow recipe: the job, steps with the surface chosen per step (and the decision IDs why), the state matrix, the copy deck, the anti-patterns agents usually produce, and known component gaps.",
    inputSchema: { type: "object", properties: { name: { type: "string", description: "Recipe slug or words, e.g. 'login-otp' or 'coupon'." } }, required: ["name"], additionalProperties: false }
  },
  {
    name: "preview_recipe",
    description: "Render a recipe in React: the readable flow source (screen + kit) and a runnable module with the live, clickable flow and the storyboard. format \"html\" gives the static storyboard.",
    inputSchema: { type: "object", properties: { name: { type: "string" }, format: FORMAT }, required: ["name"], additionalProperties: false }
  },
  {
    name: "review_code",
    description: "Run the Dopamine2.0 quality checker on React/TSX code: component API (real props/values), tokens, overlay and CTA rules, copy, accessibility. Returns findings that cite decision IDs, with fixes. Run it on every screen before calling it done.",
    inputSchema: { type: "object", properties: { code: { type: "string", description: "The TSX source." }, filename: { type: "string" } }, required: ["code"], additionalProperties: false }
  },
  {
    name: "scaffold_react_app",
    description: "Return a ready-to-run Vite + React app wired to @dopamine2.0/ui (stylesheet at the root, a real starting screen, AGENTS.md, MCP config). Write the files, add the package tarball, npm install, npm run dev.",
    inputSchema: noArgs
  }
];

const galleryStoryId = (e: Entry) => (e.storyId ? e.storyId.replace(/--.*$/, "--figma-variants") : undefined);
const slugify = (s: string) => s.replace(/[^a-z0-9-]/gi, "").toLowerCase();

export type Handler = (args: Record<string, unknown>) => ToolResult;

export function createHandlers(data: McpData): Record<string, Handler> {
  const { registry } = data;
  const byKey = (q: string) => registry.find((c) => c.name.toLowerCase() === q.toLowerCase() || c.slug === q.toLowerCase());
  const css = data.css ?? "";
  const meta = (kind: PreviewMeta["kind"], key: string) => data.previewIndex?.find((m) => m.kind === kind && m.key === key);
  const page = (title: string, body: string) =>
    `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} — Dopamine2.0</title>\n<style>${css}\nbody{margin:0;padding:24px;background:#f7f8fa;font-family:var(--font-family-body,system-ui),system-ui,sans-serif;color:var(--semantic-color-content-primary)}\n.ds-preview-grid{display:flex;flex-direction:column;gap:24px;align-items:flex-start;max-width:100%}</style></head><body><div class="ds-preview-grid">${body}</div></body></html>`;
  // Older bundles stored full pages; newer ones store the body only and the CSS once.
  const asPage = (title: string, html: string) => absolutize(/^<!doctype/i.test(html) ? html : page(title, html));
  const reactModule = (kind: PreviewMeta["kind"], key: string) => {
    const mod = data.reactPreviews?.[`${kind}/${key}`];
    return mod ? absolutize(mod.split(JSON.stringify(CSS_PLACEHOLDER)).join(JSON.stringify(css))) : undefined;
  };
  const sourceBlock = (m: PreviewMeta | undefined) => {
    const files = Object.entries(m?.files ?? {});
    if (!files.length) return "";
    return (
      `## React source\nWhat Storybook renders, as you would write it in an app: DS components import from \`@dopamine2.0/ui\`; local screen/kit files follow. Copy, edit and compose from this.\n\n` +
      files.map(([path, code]) => `\`packages/ui/src/${path}\`\n\`\`\`tsx\n${code.trimEnd()}\n\`\`\``).join("\n\n") +
      "\n\n"
    );
  };
  const renderPreview = (kind: PreviewMeta["kind"], key: string, label: string, html: string | undefined, format: unknown, live?: string): ToolResult => {
    const m = meta(kind, key);
    const liveLine = live ? `> View live: ${live}\n` : "";
    const storiesLine = m ? `> Stories: ${m.stories.join(" · ")}${m.showcase ? ` (showing: ${m.showcase})` : ""} · source: \`${m.source}\`\n` : "";
    const htmlResult = (note = "") => {
      if (!html) return err(`No preview bundled for "${label}".`);
      return text(`${liveLine}${storiesLine}${note}\nStatic HTML snapshot of **${label}**${m?.showcase ? ` (${m.showcase})` : ""}: not interactive. Omit \`format\` for the React source and a live React module.\n\n\`\`\`html\n${asPage(label, html)}\n\`\`\``);
    };
    if (format === "html") return htmlResult();
    const mod = reactModule(kind, key);
    if (!mod) return htmlResult(`> No React module bundled for "${label}" (rebuild with scripts/build-previews.mjs); falling back to HTML.\n`);
    return text(
      `${liveLine}${storiesLine}\n# ${label} — React\n\n${sourceBlock(m)}` +
        `## Runnable module\nSelf-contained ES module (design-system code and CSS inlined; only \`react\` is imported). Render it as a React artifact as-is, ` +
        `or save it as \`Preview.js\` and \`<Preview />\` in any React 18+ app. The buttons at the top switch stories; flows are interactive.\n\n\`\`\`jsx\n${mod}\n\`\`\``
    );
  };
  const storyUrl = (id?: string) => (id ? `${SITE_URL}/storybook/iframe.html?id=${id}` : undefined);
  const decisions = data.decisions ?? [];
  const fmtDecision = (d: Decision) => `## ${d.id} · ${d.title}\n\`severity: ${d.severity}\`${d.check ? ` · \`check: ${d.check}\`` : ""}${d.reviewer ? ` · \`reviewer: ${d.reviewer}\`` : ""}\n\n${d.body}`;
  const recipeDocs = data.recipeDocs ?? {};
  const recipeSlugs = Object.keys(recipeDocs).filter((k) => k !== "README");
  const findRecipe = (q: string) => {
    const s = q.toLowerCase().trim();
    return recipeSlugs.find((k) => k === s) ?? recipeSlugs.find((k) => k.includes(s.replace(/\s+/g, "-"))) ?? recipeSlugs.find((k) => s.split(/\W+/).some((w) => w.length > 3 && (k.includes(w) || (recipeDocs[k] ?? "").slice(0, 400).toLowerCase().includes(w))));
  };

  return {
    list_components: () =>
      text(
        "# Dopamine2.0 components\n\n" +
          registry.map((c) => `- **${c.name}** (${c.category}, ${c.status}) — ${c.summary}`).join("\n") +
          "\n\nCall `get_component_docs` with a name for the full prop contract, `preview_component` to see it rendered, or `search_components` to find one by intent."
      ),

    search_components: (args) => {
      const query = String(args.query ?? "");
      const q = query.toLowerCase();
      const words = q.split(/\s+/).filter(Boolean);
      const scored = registry
        .map((c) => {
          const hay = `${c.name} ${c.category} ${c.summary} ${c.prompts.join(" ")}`.toLowerCase();
          const score = words.reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0) + (c.prompts.some((p) => p.includes(q) || q.includes(p)) ? 2 : 0);
          return { c, score };
        })
        .filter((s) => s.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 8);
      if (!scored.length) return text(`No component matched "${query}". Try \`list_components\`.`);
      return text(`# Matches for "${query}"\n\n` + scored.map(({ c }) => `- **${c.name}** — ${c.summary}\n  _matches:_ ${c.prompts.slice(0, 4).join(", ")}`).join("\n") + "\n\nUse `get_component_docs` with the chosen name.");
    },

    get_component_docs: (args) => {
      const entry = byKey(String(args.name ?? ""));
      if (!entry) return err(`Unknown component "${args.name}". Available: ${registry.map((c) => c.name).join(", ")}.`);
      const doc = data.componentDocs[entry.slug];
      return doc ? text(doc) : err(`No docs bundled for "${entry.name}".`);
    },

    list_patterns: () => {
      const names = Object.keys(data.patternDocs);
      if (!names.length) return text("No patterns published yet. Compose from single components (`list_components`) for now.");
      return text("# Patterns\n\n" + names.map((n) => `- ${n}`).join("\n") + "\n\nUse `get_pattern_docs` with a name, or `preview_pattern` to see it rendered.");
    },

    get_pattern_docs: (args) => {
      const name = slugify(String(args.name ?? ""));
      const doc = data.patternDocs[name];
      return doc ? text(doc) : err(`No pattern "${args.name}". Try \`list_patterns\`.`);
    },

    get_general_docs: (args) => {
      const topic = String(args.topic ?? "");
      const doc = data.generalDocs[topic];
      return doc ? text(doc) : err(`Unknown topic "${topic}". One of: ${GENERAL_TOPICS.join(", ")}.`);
    },

    get_tokens: (args) => {
      const category = args.category ? String(args.category) : undefined;
      const out = category ? { [category]: data.tokens[category] } : data.tokens;
      return text("```json\n" + JSON.stringify(out, null, 2) + "\n```");
    },

    get_agent_rules: () => text(data.agentRules),

    preview_component: (args) => {
      const entry = byKey(String(args.name ?? ""));
      if (!entry) return err(`Unknown component "${args.name}". Available: ${registry.map((c) => c.name).join(", ")}.`);
      return renderPreview("components", entry.slug, entry.name, data.previews[entry.slug], args.format, storyUrl(galleryStoryId(entry)));
    },

    preview_pattern: (args) => {
      const name = slugify(String(args.name ?? ""));
      if (!data.patternPreviews[name] && !data.reactPreviews?.[`patterns/${name}`]) return err(`No pattern preview "${args.name}". Try \`list_patterns\`.`);
      return renderPreview("patterns", name, name, data.patternPreviews[name], args.format, storyUrl(meta("patterns", name)?.storyIds[0] ?? `patterns-${name}--screen`));
    },

    list_decisions: () => {
      if (!decisions.length) return err("No decisions bundled.");
      const areas = [...new Set(decisions.map((d) => d.area))];
      return text(
        "# Dopamine2.0 design decisions\n\nEvery rule has an ID you can cite, a severity (`error` blocks review), and a ✅/❌ example. The overlay order in one line: **inline → snackbar → sheet → page → dialog** — move right only when the left option fails.\n\n" +
          areas.map((a) => `## ${a}\n` + decisions.filter((d) => d.area === a && d.severity !== "retired").map((d) => `- **${d.id}** ${d.title} _(${d.severity})_`).join("\n")).join("\n\n") +
          "\n\nCall `get_decisions` with an area, IDs, or a question."
      );
    },

    get_decisions: (args) => {
      const q = String(args.query ?? "").trim();
      if (!decisions.length) return err("No decisions bundled.");
      const ids = q.toUpperCase().match(/\b[A-Z0-9]{2,5}-\d{2}\b/g);
      if (ids) {
        const hit = decisions.filter((d) => ids.includes(d.id));
        return hit.length ? text(hit.map(fmtDecision).join("\n\n---\n\n")) : err(`No decision ${ids.join(", ")}. Try \`list_decisions\`.`);
      }
      const area = Object.keys(data.decisionDocs ?? {}).find((a) => a === q.toLowerCase() || a.startsWith(q.toLowerCase().slice(0, 5)));
      if (area && q.split(/\s+/).length <= 2) return text(data.decisionDocs![area]);
      const words = q.toLowerCase().split(/\W+/).filter((w) => w.length > 2 && !["the", "and", "for", "when", "should", "use", "what", "which", "how"].includes(w));
      const scored = decisions
        .filter((d) => d.severity !== "retired")
        .map((d) => {
          const title = d.title.toLowerCase();
          const body = d.body.toLowerCase();
          return { d, score: words.reduce((n, w) => n + (title.includes(w) ? 3 : 0) + (body.includes(w) ? 1 : 0), 0) };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 4);
      if (!scored.length) return err(`No decision matched "${q}". Try \`list_decisions\`.`);
      return text(`# Decisions for "${q}"\n\n` + scored.map((x) => fmtDecision(x.d)).join("\n\n---\n\n"));
    },

    list_recipes: () => {
      if (!recipeSlugs.length) return err("No recipes bundled.");
      const line = (k: string) => {
        const md = recipeDocs[k];
        const title = md.match(/^# (.+)$/m)?.[1] ?? k;
        const job = md.match(/\*\*Job\.?\*\*\s*(.+)/)?.[1] ?? md.match(/^>\s*(.+)$/m)?.[1] ?? "";
        return `- **${k}** — ${title}${job ? `: ${job.slice(0, 160)}` : ""}`;
      };
      return text("# Recipes — end-to-end flows\n\n" + recipeSlugs.map(line).join("\n") + "\n\nCall `get_recipe` for the full recipe, `preview_recipe` to see the storyboard or click through the live flow.");
    },

    get_recipe: (args) => {
      const k = findRecipe(String(args.name ?? ""));
      if (!k) return err(`No recipe matched "${args.name}". Available: ${recipeSlugs.join(", ")}. No close match? Compose from the decisions and say so — it's a recipe gap.`);
      const m = meta("recipes", k);
      const foot = m ? `\n\n---\nSource: \`${m.source}\` · stories: ${m.stories.join(", ")} · \`preview_recipe "${k}"\` (html storyboard or react live flow).` : "";
      return text(recipeDocs[k] + foot);
    },

    preview_recipe: (args) => {
      const k = findRecipe(String(args.name ?? ""));
      if (!k) return err(`No recipe matched "${args.name}". Available: ${recipeSlugs.join(", ")}.`);
      const m = meta("recipes", k);
      const story = m?.storyIds.find((id) => id.endsWith("--storyboard")) ?? m?.storyIds[0];
      return renderPreview("recipes", k, m?.title.replace(/^Recipes\//, "") ?? k, data.recipePreviews?.[k], args.format, storyUrl(story));
    },

    review_code: (args) => {
      const code = String(args.code ?? "");
      if (!code.trim()) return err("Pass the TSX source in `code`.");
      const report = review(code, { registry: registry as unknown as Parameters<typeof review>[1]["registry"], tokenNames: data.tokenNames ?? [], filename: args.filename ? String(args.filename) : "snippet.tsx" });
      const verdict = report.pass ? (report.findings.some((f) => f.severity === "warn") ? "PASS WITH NOTES" : "PASS") : "FAIL";
      const explain = [...new Set(report.findings.map((f) => f.decision).filter((d) => /^[A-Z0-9]+-\d+$/.test(d)))];
      return text(
        `# review_code — ${verdict}\n\n\`\`\`\n${formatReports([report], { verbose: true })}\n\`\`\`\n\n` +
          (explain.length ? `Rules cited: ${explain.join(", ")} — \`get_decisions "${explain.join(", ")}"\` explains each with ✅/❌ examples.\n\n` : "") +
          `What this can't judge (do it yourself): the surface per step (OVL-01/03/04), missing states (FDB-01/07), whether copy names the outcome *for this screen*, visual rhythm. ${Object.keys(RULES).length} automated rules ran.\n\n` +
          "```json\n" + JSON.stringify({ verdict, scores: report.scores, findings: report.findings }, null, 2) + "\n```"
      );
    },

    scaffold_react_app: () => {
      const files = { ...(data.appTemplate ?? {}) };
      if (!Object.keys(files).length) return err("No app template bundled.");
      if (data.agentRules) files["AGENTS.md"] = data.agentRules;
      const order = ["package.json", "index.html", "vite.config.ts", "tsconfig.json", "src/main.tsx", "src/App.tsx", "AGENTS.md", ".mcp.json", "README.md"];
      const paths = [...order.filter((p) => p in files), ...Object.keys(files).filter((p) => !order.includes(p)).sort()];
      const lang = (p: string) => (p.endsWith(".json") ? "json" : p.endsWith(".html") ? "html" : p.endsWith(".md") ? "md" : "tsx");
      return text(
        "# Dopamine2.0 React app\n\nWrite each file below, then:\n\n```bash\n# put the design-system tarball (dopamine2.0-ui-<version>.tgz) next to package.json\nnpm install\nnpm run dev\n```\n\n" +
          "`src/App.tsx` is an interactive starting screen built only from DS components and tokens; replace it with yours and keep the stylesheet import in `src/main.tsx`. Run `review_code` on each screen you write.\n\n" +
          paths.map((p) => `### \`${p}\`\n\`\`\`${lang(p)}\n${files[p]}\n\`\`\``).join("\n\n")
      );
    }
  };
}
