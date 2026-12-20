// ds-quality-ignore-file: playground tooling.
// The same checker the CLI, the edit hook and the MCP run — here, live, on whatever is on screen.
import registry from "../../packages/content/generated/registry.json";
import tokensCss from "../../packages/ui/src/generated/tokens.css?raw";
import { review, type Report } from "../../packages/quality/src/review";

const tokenNames = [...tokensCss.matchAll(/^\s*--([a-z0-9-]+)\s*:/gm)].map((m) => m[1]);
export const check = (source: string, filename: string): Report => review(source, { registry: registry as never, tokenNames, filename });
