// ds-harness by Yash Sharma (github.com/Yasharma117) · MIT licence.
// ds-harness configuration: everything the framework knows about this design system.
// Rules are written against roles; `roles` says which of your components plays each one.
// Every option is documented in the ds-harness README (packages/harness/README.md).
/** @type {import("ds-harness/config").HarnessConfig} */
export default {
  name: "Acme UI",
  product: "Acme UI",
  package: "@acme/ui",
  platform: "mobile-web",
  paths: {
    components: "src/components",
    barrel: "src/components/index.ts",
    tokensCss: "src/components/tokens.css",
    content: "design",
    stories: [
      "src/components",
      "src/screens"
    ],
    compositions: [
      "src/screens",
      "src/components/patterns",
      "src/components/recipes"
    ],
    screens: "src/screens",
    evals: "evals"
  },
  roles: {
    // `primary` is how a primary button is spelled, so the one-primary-per-surface check can run.
    button: {
      component: "Button",
      primary: { variant: "primary" }
    },
    // Sheet caps its height at 560 (SHEET_MAX_HEIGHT); the checker warns above it.
    sheet: {
      component: "Sheet",
      heightProp: "height",
      titleProp: "title",
      maxHeight: 560
    },
    dialog: {
      component: "Dialog"
    },
    toast: {
      component: "Toast"
    },
    textField: "TextField",
    controls: [
      "Button",
      "TextField"
    ]
  },
  tokens: {
    spacingPrefix: "space",
    grid: 4
  },
  copy: {
    locale: "en",
    properNouns: [
      "Acme UI"
    ]
  },
  render: {
    storybookUrl: "http://localhost:6006",
    widths: [
      360
    ]
  },
  agents: [
    "claude",
    "cursor",
    "codex"
  ],
  presets: [
    "core"
  ]
};
