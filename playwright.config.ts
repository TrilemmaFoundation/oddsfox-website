import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const fixtures = join(process.cwd(), "tests/fixtures");
// Next adds include entries for non-default distDirs; restore them so builds leave tsconfig.json unchanged.
const restoreTsconfig = "node e2e/restore-tsconfig.mjs";
const mainURL = "http://127.0.0.1:3210";
const noPeopleURL = "http://127.0.0.1:3211";
const statsURL = "http://127.0.0.1:3212";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { trace: "retain-on-failure" },
  projects: [
    {
      name: "chromium",
      testIgnore: ["**/no-people.spec.ts", "**/stats.spec.ts"],
      use: { ...devices["Desktop Chrome"], baseURL: mainURL },
    },
    {
      name: "no-people",
      testMatch: "**/no-people.spec.ts",
      use: { ...devices["Desktop Chrome"], baseURL: noPeopleURL },
    },
    {
      name: "stats",
      testMatch: "**/stats.spec.ts",
      use: { ...devices["Desktop Chrome"], baseURL: statsURL },
    },
  ],
  // Playwright starts these one after another, so the two builds never run at the same time.
  webServer: [
    {
      command: `npm run build && ${restoreTsconfig} && npx next start --hostname 127.0.0.1 --port 3210`,
      url: mainURL,
      reuseExistingServer: false,
      timeout: 300_000,
      env: { ODDSFOX_EDITIONS_DIR: join(fixtures, "editions") },
    },
    {
      command: `npm run build && ${restoreTsconfig} && npx next start --hostname 127.0.0.1 --port 3211`,
      url: noPeopleURL,
      reuseExistingServer: false,
      timeout: 300_000,
      env: { ODDSFOX_EDITIONS_DIR: join(fixtures, "editions-no-people"), ODDSFOX_DIST_DIR: ".next-no-people" },
    },
    {
      command: `npm run build && ${restoreTsconfig} && npx next start --hostname 127.0.0.1 --port 3212`,
      url: statsURL,
      reuseExistingServer: false,
      timeout: 300_000,
      env: { ODDSFOX_EDITIONS_DIR: join(fixtures, "editions-stats"), ODDSFOX_DIST_DIR: ".next-stats" },
    },
  ],
});
