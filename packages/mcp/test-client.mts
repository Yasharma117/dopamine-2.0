import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const transport = new StdioClientTransport({ command: "npx", args: ["tsx", "src/index.ts"] });
const client = new Client({ name: "smoke-test", version: "1.0.0" });
await client.connect(transport);

const tools = await client.listTools();
console.log("TOOLS:", tools.tools.map((t) => t.name).join(", "));

const first = (r: any) => (r.content?.[0]?.text ?? "").split("\n").slice(0, 6).join("\n");

console.log("\n— search_components 'undo toast' —\n" + first(await client.callTool({ name: "search_components", arguments: { query: "undo toast" } })));
console.log("\n— get_component_docs Snackbar (head) —\n" + first(await client.callTool({ name: "get_component_docs", arguments: { name: "Snackbar" } })));
console.log("\n— get_general_docs install (head) —\n" + first(await client.callTool({ name: "get_general_docs", arguments: { topic: "install" } })));
console.log("\n— get_tokens radius (head) —\n" + first(await client.callTool({ name: "get_tokens", arguments: { category: "radius" } })));

console.log("\n— get_decisions 'sheet or page' (head) —\n" + first(await client.callTool({ name: "get_decisions", arguments: { query: "bottom sheet or full page for a long form" } })));
console.log("\n— get_recipe coupon (head) —\n" + first(await client.callTool({ name: "get_recipe", arguments: { name: "coupon" } })));
const react = (await client.callTool({ name: "preview_recipe", arguments: { name: "login-otp", format: "react" } })) as any;
console.log("\n— preview_recipe login-otp react —\n" + `${(react.content[0].text.length / 1024).toFixed(0)}KB module, imports: ${[...new Set(react.content[0].text.match(/from\s*"[^"]+"/g))].join(", ")}`);
console.log("\n— review_code (nested sheet) —\n" + first(await client.callTool({ name: "review_code", arguments: { code: 'import { Bottomsheet } from "@dopamine2.0/ui";\nexport const S = () => <Bottomsheet title="A"><Bottomsheet title="B" /></Bottomsheet>;' } })));

await client.close();
