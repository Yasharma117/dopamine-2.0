import path from "node:path";
import { fileURLToPath } from "node:url";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [
          storybookTest({
            configDir: path.join(dirname, ".storybook"),
            tags: { include: ["test"], exclude: [], skip: [] }
          })
        ],
        test: {
          name: "storybook",
          browser: {
            enabled: true,
            // PLAYWRIGHT_CHROMIUM_PATH lets sandboxes/CI point at a preinstalled Chromium whose version
            // differs from the one this Playwright release expects. Unset → Playwright's own browser.
            provider: playwright(
              process.env.PLAYWRIGHT_CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } } : {}
            ),
            headless: true,
            instances: [{ browser: "chromium" }]
          }
        }
      }
    ]
  }
});
