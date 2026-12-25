import { defineConfig, devices } from "@playwright/test";

const PORT = 3218;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  // Each worker keeps one browser open. More than this and launches start to queue.
  workers: 2,
  timeout: 20_000,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    launchOptions: { timeout: 15_000 },
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `next build && next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    env: { PGLITE_DIR: "memory://", DATABASE_URL: "" },
    timeout: 120_000,
  },
});
