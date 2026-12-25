import { defineConfig, devices } from "@playwright/test";

const PORT = 3218;

/**
 * Test machines draw 3D in software, slowly. The daily flows run without it, which also proves the
 * app works where 3D cannot. The scene has its own test.
 */
const without3d = { launchOptions: { timeout: 15_000, args: ["--disable-3d-apis"] } };

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  // Each worker keeps one browser open. More than this and launches start to queue.
  workers: 2,
  timeout: 20_000,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", testMatch: "daily.spec.ts", use: { ...devices["Desktop Chrome"], ...without3d } },
    { name: "phone", testMatch: "daily.spec.ts", use: { ...devices["Pixel 7"], ...without3d } },
    { name: "3d", testMatch: "scene.spec.ts", timeout: 60_000,
      expect: { timeout: 20_000 },
      use: {
        ...devices["Desktop Chrome"],
        contextOptions: { reducedMotion: "reduce" },
        launchOptions: { timeout: 15_000, args: ["--enable-unsafe-swiftshader"] },
      },
    },
  ],
  webServer: {
    command: `next build && next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    env: { PGLITE_DIR: "memory://", DATABASE_URL: "" },
    timeout: 120_000,
  },
});
