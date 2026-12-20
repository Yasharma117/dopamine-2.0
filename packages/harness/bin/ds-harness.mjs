#!/usr/bin/env node
// ds-harness CLI. The source is TypeScript; tsx runs it directly, so there is no build step to drift.
import { register } from "tsx/esm/api";
register();
const { main } = await import("../src/cli/main.ts");
process.exit(await main(process.argv.slice(2)));
