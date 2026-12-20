// Dopamine2.0 is the first design system on ds-harness (packages/harness). Everything the framework
// knows about this design system is here; the framework itself names no component, token or product.
// Docs: packages/harness/README.md
/** @type {import("./packages/harness/src/config.ts").HarnessConfig} */
export default {
  name: "Dopamine2.0",
  product: "Tata 1mg",
  package: "@dopamine2.0/ui",
  platform: "mobile-web",

  paths: {
    components: "packages/ui/src",
    barrel: "packages/ui/src/index.ts",
    registry: "packages/content/generated/registry.json", // built by scripts/generate-registry.mts
    tokensCss: "packages/ui/src/generated/tokens.css",
    content: "guidelines",
    componentDoc: "packages/content/generated/knowledgebase/components/{slug}.md",
    stories: ["packages/ui/src"],
    compositions: ["packages/ui/src/patterns", "packages/ui/src/recipes", "packages/ui/src/decisions", "playground/src/screens", "examples"],
    compositionDirs: ["patterns", "recipes", "decisions"],
    screens: "playground/src/screens",
    kit: "packages/ui/src/recipes/kit.tsx",
    evals: "evals",
    out: ".ds-quality"
  },

  roles: {
    button: { component: "Button", primary: { type: "Fill", state: "Primary" } },
    sheet: { component: "Bottomsheet", heightProp: "height", maxHeight: 600, titleProp: "title" },
    dialog: { component: "Dialog", headingProp: "heading", primaryLabelProp: "primaryLabel", variantProp: "variant", twoActionVariant: "image-2cta" },
    toast: { component: "Snackbar", typeProp: "type", errorValue: "Error", actionProp: "action" },
    controls: ["Button", "InputField", "Checkbox", "Radio", "Toggle…"],
    actionBar: "ActionBar",
    textField: "InputField",
    header: "PageHeader",
    tooltip: "Tooltip",
    checkbox: "Checkbox",
    radio: "Radio",
    toggle: "Toggle"
  },
  extraExports: ["Icon", "CarePlanBadge", "PageHeaderStatusBar", "tokens", "BOTTOMSHEET_MIN_HEIGHT", "BOTTOMSHEET_MAX_HEIGHT"],

  // Props whose omission ships the component's gallery copy (GAP-17).
  defaultCopy: [
    { component: "Dialog", prop: "heading" },
    { component: "Dialog", prop: "description" },
    { component: "Dialog", prop: "primaryLabel" },
    { component: "Dialog", prop: "secondaryLabel", when: { prop: "variant", in: ["image-2cta"], default: "image-2cta" } },
    { component: "PageHeader", prop: "heading", when: { prop: "usage", in: ["Dropdown", "HIH", "FamilyHub"], default: "Floating" } },
    { component: "PageHeader", prop: "subtitle", when: { prop: "usage", in: ["Dropdown", "HIH", "FamilyHub"], default: "Floating" } },
    { component: "InputField", prop: "label", unless: { prop: "type", matches: "OTP" } },
    { component: "InputField", prop: "helperText", unless: { prop: "type", matches: "OTP" } },
    { component: "InputField", prop: "value", unless: { prop: "type", matches: "OTP" } },
    { component: "Radio", prop: "label", childrenCount: true },
    { component: "SearchBar", prop: "placeholder", when: { prop: "state", in: ["Default"], default: "Default" } },
    { component: "SearchBar", prop: "value", when: { prop: "state", in: ["typing"] } },
    { component: "Stepper", prop: "helperText" }
  ],

  tokens: { spacingPrefix: "space", grid: 4, basePrefix: "base-", colorExample: "var(--semantic-color-background-subtle)" },

  copy: {
    locale: "en-IN",
    currency: { symbol: "₹", example: "₹1,299", avoid: ["Rs.", "INR 1299", "₹ 1299", "1299/-"], wrong: ["\\bRs\\.?\\s?\\d", "\\bINR\\s?\\d", "₹\\s+\\d", "\\d\\s?\\/-"] },
    properNouns: ["Care Plan", "Tata 1mg", "1mg", "OTP", "Rx", "MRP", "PDF", "JPG", "PNG", "AM", "PM", "UPI", "ID", "I", "COD", "GST", "DS", "Dopamine"],
    limits: { cta: 32, message: 60, sheetTitle: 28 },
    ctaProps: ["primaryLabel", "secondaryLabel", "action", "ctaLabel", "addLabel"],
    exampleItem: "Remove Dolo 650 from cart"
  },

  render: { storybookUrl: "http://localhost:6006", widths: [360], frame: '[role="group"][aria-label]', minTapTarget: 44, classPrefix: "ds-", gutter: 16, fieldSelector: ".ds-input, .ds-search" },

  agents: ["claude", "codex", "cursor"],
  commands: {
    check: "npm run ds:check",
    measure: "npm run ds:measure --",
    doctor: "npm run ds:doctor",
    learn: "npm run ds:learn",
    eval: "npm run ds:eval",
    add: "npm run ds:add --",
    storybook: "npm run storybook",
    preview: "npm run playground",
    context: "npm run -s ds -- context",
    bin: "npm run -s ds --",
    hook: 'cd "$CLAUDE_PROJECT_DIR" && node_modules/.bin/tsx packages/harness/src/cli/main.ts check --hook; s=$?; if [ $s -ne 0 ] && [ $s -ne 2 ]; then echo "ds-harness: the design-quality hook could not run (npm install?); this edit was not checked" >&2; exit 2; fi; exit $s'
  },

  // House knowledge rendered into the reviewers' and skills' prompts (one line each).
  knowledge: {
    constraints: ["Rx (prescription) requirement, patient identity, slots and cold-chain."],
    copy: [
      "Health and Rx claims (COM-02): no promise of cure or efficacy, no \"doctor-approved\" without a source; Rx copy never implies a prescription can be skipped (COM-*)."
    ],
    code: [
      "`InputField` is uncontrolled (`defaultValue`, no change callback): code that reads its value back is broken (GAP-02).",
      "`CouponWidget`, `OrderStrip`, `AmountWidget` render fixed sample content (GAP-12): don't rely on them for real data.",
      "`Stepper` ships no ADD/−/+ glyphs (GAP-18): pass the kit's `stepperIcons`."
    ],
    ux: ["Health/commerce: Rx requirements surfaced before checkout, price changes visible before commit, slot/stock unavailability explained with a next option (COM-*)."],
    a11y: [
      "Known DS gaps: GAP-09 Radio/Checkbox labels (use the kit `Choice` row), GAP-14 overlay names (pass `aria-label`), GAP-15 InputField label association, GAP-04 Stepper ADD needs the item name."
    ],
    layout: ["The 6-digit OTP is 344px in a 328px content box (GAP-07): the documented bleed is `data-ds-bleed`."]
  },

  presets: ["core"],
  maturity: { componentCoverage: 0.8, suppressionBudget: 25, staleAfterDays: 180 }
};
