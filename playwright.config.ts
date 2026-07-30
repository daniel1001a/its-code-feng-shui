import { defineConfig, devices } from "@playwright/test";

// Playwright e2e config (smoke tests only, per CLAUDE.md — "僅 1 條 e2e smoke").
//
// This environment ships a pre-installed Chromium at PLAYWRIGHT_BROWSERS_PATH
// (/opt/pw-browsers) and sets PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1. We pin
// launchOptions.executablePath explicitly so Playwright never attempts to
// download its own browser, regardless of env var state at run time.
const CHROMIUM_EXECUTABLE = "/opt/pw-browsers/chromium";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: {
          executablePath: CHROMIUM_EXECUTABLE,
        },
      },
    },
  ],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
  },
});
