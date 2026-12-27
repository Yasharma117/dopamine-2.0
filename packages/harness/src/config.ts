// The one contract between the framework and a design system.
//
// A team describes its design system once, in `harness.config.mjs`. Everything the framework does
// (the checker, the reviewers' prompts, the skills, the doctor, the plugin) reads this, so nothing in
// the framework names a specific component, package, token or product.
//
// Rules are written against ROLES ("the sheet", "the primary button"), not component names. The
// config maps each role to the DS component that plays it. That is what lets one rule pack serve
// any design system, and what keeps a rule valid when a component is renamed.
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export type Severity = "error" | "warn" | "info";
export type RuleLevel = Severity | "off";

/** When a component's default (gallery) copy becomes visible — i.e. a prop is omitted. */
export type DefaultCopyTrap = {
  component: string;
  prop: string;
  /** Only when another prop's value (or its default) is one of these. */
  when?: { prop: string; in: string[]; default?: string };
  /** Not when another prop's value matches this regex source. */
  unless?: { prop: string; matches: string };
  /** Children satisfy the prop (e.g. a label passed as children). */
  childrenCount?: boolean;
  fix?: string;
};

export type Roles = {
  /** The button component, and the prop values that make it the primary (filled) action. */
  button?: { component: string; primary?: Record<string, string> };
  /** Bottom sheet / drawer. */
  sheet?: { component: string; heightProp?: string; maxHeight?: number; titleProp?: string };
  /** Blocking modal dialog. */
  dialog?: { component: string; headingProp?: string; primaryLabelProp?: string; variantProp?: string; twoActionVariant?: string };
  /** Transient message (snackbar / toast). */
  toast?: { component: string; typeProp?: string; errorValue?: string; actionProp?: string };
  /** Other overlays that must not stack (popovers that block, full-screen modals…). */
  overlays?: string[];
  /** DS controls to suggest instead of raw <button>/<input>. */
  controls?: string[];
  /** Simple roles rules and prompts refer to (component names). */
  actionBar?: string;
  textField?: string;
  header?: string;
  tooltip?: string;
  checkbox?: string;
  radio?: string;
  toggle?: string;
};

/** Generic names used when a role isn't mapped — what rule text and examples fall back to. */
export const ROLE_FALLBACK: Record<string, string> = {
  button: "Button", sheet: "Sheet", dialog: "Dialog", toast: "Toast", actionBar: "ActionBar", textField: "TextField",
  header: "PageHeader", tooltip: "Tooltip", checkbox: "Checkbox", radio: "Radio", toggle: "Toggle"
};

export type HarnessConfig = {
  /** Design system name, as people say it ("Dopamine2.0"). */
  name: string;
  /** Product or company it serves ("Tata 1mg"). Used in prompts only. */
  product?: string;
  /** Import path of the component barrel ("@acme/ui"). */
  package: string;
  /** The platform the DS designs for — sets reviewer expectations. */
  platform?: "mobile-web" | "web" | "native" | "responsive";

  paths: {
    /** Component source folder (one file per component, `<Name>.tsx`). */
    components: string;
    /** The barrel file that exports the public components. Default `<components>/index.ts`. */
    barrel?: string;
    /** A pre-built registry JSON ([{ name, props:[{name,type,required}] }]). If absent, it is extracted. */
    registry?: string;
    /** CSS file declaring the design tokens as custom properties. */
    tokensCss?: string;
    /** Where decisions/, recipes/, components/ and feedback/ live. Default "design". */
    content?: string;
    /** Per-component docs. `{Name}` and `{slug}` are substituted. Default `<content>/components/{Name}.md`. */
    componentDoc?: string;
    /** Glob-ish folders that hold stories (any `*.stories.tsx` below). Default: components folder. */
    stories?: string[];
    /** Folders whose .tsx files are compositions the checker scans by default. */
    compositions?: string[];
    /** Folders under `components` that are compositions, not component internals. */
    compositionDirs?: string[];
    /** Where quick, throwaway screens live (rendered by the preview command). Default "src/screens". */
    screens?: string;
    /** Shared composition helpers recipes build with (layout kit), if any. */
    kit?: string;
    /** Eval fixtures and briefs. Default "evals". */
    evals?: string;
    /** Where run history and reports go. Default ".ds-quality". */
    out?: string;
  };

  roles?: Roles;
  /** Non-component exports that are legitimate to import from the barrel (icons, tokens, constants). */
  extraExports?: string[];
  /** Props whose omission ships a component's placeholder copy. */
  defaultCopy?: DefaultCopyTrap[];

  tokens?: {
    /** Spacing token prefix (`space` → var(--space-16)). */
    spacingPrefix?: string;
    /** Spacing rhythm in px. 0 disables the grid check. */
    grid?: number;
    /** Base (palette) token prefix that compositions must not use. */
    basePrefix?: string;
    /** Example semantic colour token to suggest. */
    colorExample?: string;
  };

  copy?: {
    locale?: string;
    /** `wrong`: regexes the checker flags; `avoid`: the same mistakes as people write them, for prompts. */
    currency?: { symbol: string; example: string; wrong: string[]; avoid?: string[] };
    /** Words that keep their capitals in sentence case. */
    properNouns?: string[];
    /** Max characters before a label truncates at the target width. */
    limits?: { cta?: number; message?: number; sheetTitle?: number };
    /** Props that carry CTA copy / any user-facing copy. */
    ctaProps?: string[];
    copyProps?: string[];
    /** Example of an object-naming label, for a11y fixes ("Remove Dolo 650 from cart"). */
    exampleItem?: string;
  };

  /** Turn a check off, change its severity, or point it at a different decision ID. */
  rules?: Record<string, RuleLevel | { level?: RuleLevel; decision?: string }>;

  /** Rendered checks (ds:measure). */
  render?: {
    storybookUrl?: string;
    widths?: number[];
    /** Selector for a phone frame inside a story. */
    frame?: string;
    minTapTarget?: number;
    /** Class prefix DS components render with — findings inside them are DS debt, not screen bugs. */
    classPrefix?: string;
    /** Page gutter in px: free-standing text should start here. */
    gutter?: number;
    /** Selector for DS field wrappers whose inner <input> is exempt from the tap-size check. */
    fieldSelector?: string;
  };

  /** Which coding agents to write instructions for. */
  agents?: ("claude" | "cursor" | "codex" | "copilot")[];

  /** Commands the generated prompts tell agents to run (so adopters can keep their own npm scripts). */
  commands?: Partial<Record<CommandName | ExtraCommand, string>>;

  /** Write the CI workflow (.github/workflows/design-quality.yml). Default true. */
  ci?: boolean;

  /**
   * House knowledge the reviewers and skills must know: behaviour of specific components, domain
   * rules (regulated copy, payments), known traps. One line per item; rendered into the prompts.
   * This is where the learning loop promotes lessons that aren't mechanical enough to be a check.
   */
  knowledge?: Partial<Record<"constraints" | "copy" | "code" | "ux" | "a11y" | "layout", string[]>>;

  /** Rule packs to start from (by name). "core" ships with the framework. */
  presets?: string[];

  /** What the doctor requires before CI passes. */
  maturity?: {
    /** Minimum share of components with a doc + story (0–1). */
    componentCoverage?: number;
    /** Maximum suppressions in source before the doctor fails. */
    suppressionBudget?: number;
    /** Days after which a decision's review-by date is overdue. */
    staleAfterDays?: number;
  };
};

export type CommandName = "check" | "measure" | "doctor" | "learn" | "eval" | "add" | "storybook" | "preview";
/** `bin`: how to invoke ds-harness itself · `hook`: the exact edit-hook command · `context`: the context command. */
export type ExtraCommand = "bin" | "hook" | "context";

export const defineConfig = (c: HarnessConfig): HarnessConfig => c;

/** The config with every default filled in, plus absolute paths. */
export type Profile = Required<Pick<HarnessConfig, "name" | "package">> &
  HarnessConfig & {
    root: string;
    paths: Required<Omit<HarnessConfig["paths"], "registry" | "tokensCss">> & Pick<HarnessConfig["paths"], "registry" | "tokensCss">;
    roles: Roles;
    tokens: Required<NonNullable<HarnessConfig["tokens"]>>;
    copy: Required<Omit<NonNullable<HarnessConfig["copy"]>, "currency">> & Pick<NonNullable<HarnessConfig["copy"]>, "currency">;
    render: Required<NonNullable<HarnessConfig["render"]>>;
    commands: Record<CommandName, string> & Partial<Record<ExtraCommand, string>>;
    knowledge: NonNullable<HarnessConfig["knowledge"]>;
    maturity: Required<NonNullable<HarnessConfig["maturity"]>>;
  };

export const CONFIG_FILES = ["harness.config.mjs", "harness.config.js"];

export function resolveConfig(c: HarnessConfig, root: string): Profile {
  const content = c.paths.content ?? "design";
  const components = c.paths.components;
  return {
    ...c,
    root,
    platform: c.platform ?? "mobile-web",
    paths: {
      components,
      barrel: c.paths.barrel ?? join(components, "index.ts"),
      registry: c.paths.registry,
      tokensCss: c.paths.tokensCss,
      content,
      componentDoc: c.paths.componentDoc ?? join(content, "components/{Name}.md"),
      stories: c.paths.stories ?? [components],
      compositions: c.paths.compositions ?? ["src/screens", "src/patterns", "src/recipes"],
      compositionDirs: c.paths.compositionDirs ?? ["patterns", "recipes", "screens"],
      screens: c.paths.screens ?? "src/screens",
      kit: c.paths.kit ?? "",
      evals: c.paths.evals ?? "evals",
      out: c.paths.out ?? ".ds-quality"
    },
    roles: c.roles ?? {},
    extraExports: c.extraExports ?? [],
    defaultCopy: c.defaultCopy ?? [],
    tokens: { spacingPrefix: "space", grid: 4, basePrefix: "base-", colorExample: "var(--color-text-primary)", ...c.tokens },
    copy: {
      locale: "en",
      properNouns: [],
      limits: { cta: 32, message: 60, sheetTitle: 28, ...c.copy?.limits },
      ctaProps: ["primaryLabel", "secondaryLabel", "action", "ctaLabel"],
      copyProps: ["message", "heading", "title", "subtitle", "description", "helperText", "label", "placeholder", "hint"],
      exampleItem: "Remove item from cart",
      ...c.copy,
      currency: c.copy?.currency
    } as Profile["copy"],
    rules: c.rules ?? {},
    render: { storybookUrl: "http://localhost:6006", widths: [360], frame: "[role=group][aria-label]", minTapTarget: 44, classPrefix: "ds-", gutter: 16, fieldSelector: "", ...c.render },
    agents: c.agents ?? ["claude", "cursor", "codex"],
    commands: {
      check: "npx ds-harness check",
      measure: "npx ds-harness measure",
      doctor: "npx ds-harness doctor",
      learn: "npx ds-harness learn",
      eval: "npx ds-harness eval",
      add: "npx ds-harness add",
      storybook: "npm run storybook",
      preview: "npm run storybook",
      ...c.commands
    },
    knowledge: c.knowledge ?? {},
    presets: c.presets ?? ["core"],
    maturity: { componentCoverage: 0.8, suppressionBudget: 25, staleAfterDays: 180, ...c.maturity }
  };
}

/** Find the project root (the nearest folder with a harness config) from `start`. */
export function findRoot(start = process.cwd()): string | null {
  let dir = resolve(start);
  for (;;) {
    if (CONFIG_FILES.some((f) => existsSync(join(dir, f)))) return dir;
    const up = resolve(dir, "..");
    if (up === dir) return null;
    dir = up;
  }
}

export async function loadProfile(start = process.cwd()): Promise<Profile> {
  const root = findRoot(start);
  if (!root) throw new Error("No harness.config.mjs found. Run `npx ds-harness init` first.");
  const file = CONFIG_FILES.map((f) => join(root, f)).find((f) => existsSync(f))!;
  const mod = await import(pathToFileURL(file).href);
  return resolveConfig(mod.default ?? mod, root);
}

/** Role component names, for prompts and checks. */
export const roleName = (p: Pick<Profile, "roles">, role: string): string => {
  const r = (p.roles as Record<string, unknown>)[role];
  if (typeof r === "string") return r;
  if (r && typeof r === "object" && !Array.isArray(r) && "component" in r) return String((r as { component: string }).component);
  return ROLE_FALLBACK[role] ?? role;
};
