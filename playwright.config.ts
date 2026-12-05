import { defineConfig, devices } from "@playwright/test";

import { TEST_DATABASE_URL } from "./src/server/localProxy";

const port = 3387;

/**
 * The browser tests (ADR 0021): they play the app the way a player does, on a
 * desktop in Chromium and on a phone in WebKit, since phone Safari is where
 * layout bugs have reached players. They run against a production build that
 * uses the throwaway test database `pnpm test:e2e` starts. No retries: a flaky
 * test is fixed or removed, never re-run until green.
 */
export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/globalSetup.ts",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  // A CI runner serving the build to two browsers at once can take several
  // seconds over a page or a server call; 5s (the default) fails real flows.
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
      },
      // Phone layout rules only.
      testIgnore: "layout.spec.ts",
    },
    {
      name: "phone",
      use: { ...devices["iPhone 13"], viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: {
    command: `pnpm build && pnpm start --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
    env: {
      DATABASE_URL: TEST_DATABASE_URL,
      DATABASE_URL_UNPOOLED: TEST_DATABASE_URL,
      BETTER_AUTH_URL: `http://localhost:${port}`,
    },
  },
});
