import { defineConfig, devices } from "@playwright/test";
import { loadTestEnv } from "./e2e/env";

// The app under test must use the test schema, never the dev data
loadTestEnv();

const PORT = 3200;

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  // Tests share one database, so they run one at a time
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 60_000,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Reset first so the build prerenders fresh data; a separate dist dir leaves `next dev` untouched
    command: `npx tsx e2e/reset-cli.ts && npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 300_000,
    reuseExistingServer: false,
    env: { NEXT_DIST_DIR: ".next-e2e", NODE_ENV: "production" },
  },
});
