import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const fixtures = join(process.cwd(), "tests/fixtures");
// Every distDir's type folders are committed in tsconfig.json `include` and next-env.d.ts is
// untracked, so fixture builds leave tracked files unchanged with no restore step.
const mainURL = "http://127.0.0.1:3210";
const noPeopleURL = "http://127.0.0.1:3211";
const statsURL = "http://127.0.0.1:3212";

// One build+server per fixture variant. Locally all three start (sequentially, per below);
// CI sets ODDSFOX_E2E_ONLY so each matrix job builds and serves only its own variant.
const SERVERS = {
  main: {
    command: `npm run build && npx next start --hostname 127.0.0.1 --port 3210`,
    url: mainURL,
    reuseExistingServer: false,
    timeout: 300_000,
    env: { ODDSFOX_EDITIONS_DIR: join(fixtures, "editions") },
  },
  "no-people": {
    command: `npm run build && npx next start --hostname 127.0.0.1 --port 3211`,
    url: noPeopleURL,
    reuseExistingServer: false,
    timeout: 300_000,
    env: { ODDSFOX_EDITIONS_DIR: join(fixtures, "editions-no-people"), ODDSFOX_DIST_DIR: ".next-no-people" },
  },
  stats: {
    command: `npm run build && npx next start --hostname 127.0.0.1 --port 3212`,
    url: statsURL,
    reuseExistingServer: false,
    timeout: 300_000,
    env: { ODDSFOX_EDITIONS_DIR: join(fixtures, "editions-stats"), ODDSFOX_DIST_DIR: ".next-stats" },
  },
} as const;
type ServerName = keyof typeof SERVERS;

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
  // Playwright starts these one after another, so the three builds never run at the same time.
  webServer: (() => {
    const only = process.env.ODDSFOX_E2E_ONLY;
    // An unknown value is a typo, not a request for every variant: fail instead of silently
    // building all three (and never index SERVERS through the prototype chain). An empty
    // value counts as unset, matching the usual shell idiom of exporting a variable blank.
    if (only && !Object.hasOwn(SERVERS, only)) {
      throw new Error(`Unknown ODDSFOX_E2E_ONLY "${only}" (expected one of: ${Object.keys(SERVERS).join(", ")})`);
    }
    return only ? [SERVERS[only as ServerName]] : Object.values(SERVERS);
  })(),
});
