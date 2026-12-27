// ds-harness as a library: the same pieces the CLI is built from, for teams that wire it into their
// own tooling (an MCP server, a docs site, a bot that reviews PRs).
export { defineConfig, loadProfile, resolveConfig, roleName, type HarnessConfig, type Profile, type Roles } from "./config.js";
export { review, rulesFor, formatReports, RULES, type Report } from "./engine/review.js";
export { parseDecisions, parseRecipe, parseInbox, docMissing, RECIPE_SECTIONS } from "./engine/content.js";
export { decisions, recipes, inbox, registry, extractRegistry, componentNames, tokenNames } from "./project.js";
export { sync, buildPlugin, vars } from "./generate.js";
export { diagnose } from "./cli/doctor.js";
export { evalFixtures } from "./cli/main.js";
