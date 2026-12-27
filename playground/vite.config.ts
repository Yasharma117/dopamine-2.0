// The playground: a plain React app (Vite + @vitejs/plugin-react) that renders the design system
// straight from source — every Storybook story, every agent-written screen, and the starter app —
// with its code and a live quality report beside it. Kept separate from the site's vinext config.
import { cpSync, createReadStream, existsSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, type Connect, type Plugin } from "vite";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const ASSETS = r("../public/assets");
const OUT = r("../dist/playground");
const TYPES: Record<string, string> = { ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ttf": "font/ttf", ".woff2": "font/woff2" };

// Same mapping Storybook uses (staticDirs: public/assets → /assets): components reference icons and
// product images by URL. Only that folder is served/copied — not the rest of public/ (e.g. the
// built Storybook).
function designAssets(): Plugin {
  const serve: Connect.NextHandleFunction = (req, res, next) => {
    const path = decodeURIComponent((req.url ?? "").split("?")[0]);
    if (!path.startsWith("/assets/")) return next();
    const file = join(ASSETS, path.slice("/assets/".length));
    if (!file.startsWith(ASSETS) || !existsSync(file) || !statSync(file).isFile()) return next();
    res.setHeader("content-type", TYPES[extname(file)] ?? "application/octet-stream");
    createReadStream(file).pipe(res);
  };
  return {
    name: "dopamine-design-assets",
    configureServer: (s) => void s.middlewares.use(serve),
    configurePreviewServer: (s) => void s.middlewares.use(serve),
    closeBundle: () => void (existsSync(ASSETS) && cpSync(ASSETS, join(OUT, "assets"), { recursive: true }))
  };
}

export default defineConfig({
  root: r("."),
  publicDir: false,
  plugins: [react(), designAssets()],
  resolve: {
    alias: [
      { find: /^@dopamine2\.0\/ui\/styles\.css$/, replacement: r("../packages/ui/src/styles.css") },
      { find: /^@dopamine2\.0\/ui$/, replacement: r("../packages/ui/src/index.ts") }
    ]
  },
  server: { port: 5173, strictPort: true, fs: { allow: [r("..")] } },
  preview: { port: 5173 },
  build: { outDir: OUT, emptyOutDir: true, chunkSizeWarningLimit: 4000 }
});
