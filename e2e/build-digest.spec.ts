import { execFile, execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const FIXTURE = join(process.cwd(), "tests/fixtures/editions");
const DIGEST = "fifa_world_cup_2026/fifa_world_cup_2026-2026-07-20.sha256";
const TSCONFIG = join(process.cwd(), "tsconfig.json");

// Runs a real `next build` in a separate dist dir so the served build is untouched.
function build(env: Record<string, string>): Promise<{ code: number; output: string }> {
  return new Promise((resolve) => {
    execFile(
      "npx",
      ["next", "build"],
      { env: { ...process.env, ...env }, timeout: 600_000, maxBuffer: 16 * 1024 * 1024 },
      (error, stdout, stderr) => {
        resolve({ code: error ? (typeof error.code === "number" ? error.code : 1) : 0, output: stdout + stderr });
      },
    );
  });
}

test("the build fails when an edition digest does not match, and tracked files stay unchanged", async () => {
  test.setTimeout(600_000);
  const editions = mkdtempSync(join(tmpdir(), "oddsfox-broken-"));
  const distDir = `.next-digest-check-${process.pid}`;
  // Normalise to the committed forms first, so the assertions below pin the restore
  // behaviour itself rather than whatever state the web-server builds left behind.
  execFileSync("node", ["e2e/restore-tsconfig.mjs"]);
  const tsconfigBefore = readFileSync(TSCONFIG, "utf8");
  const nextEnvBefore = readFileSync("next-env.d.ts", "utf8");
  expect(nextEnvBefore).toContain("./.next/dev/types/");
  try {
    cpSync(FIXTURE, editions, { recursive: true });
    writeFileSync(join(editions, DIGEST), `${"0".repeat(64)}\n`);
    const result = await build({ ODDSFOX_EDITIONS_DIR: editions, ODDSFOX_DIST_DIR: distDir });
    expect(result.code).not.toBe(0);
    expect(result.output).toContain("SHA-256 mismatch");
  } finally {
    execFileSync("node", ["e2e/restore-tsconfig.mjs"]);
    rmSync(editions, { recursive: true, force: true });
    rmSync(join(process.cwd(), distDir), { recursive: true, force: true });
  }
  expect(readFileSync(TSCONFIG, "utf8")).toBe(tsconfigBefore);
  expect(readFileSync("next-env.d.ts", "utf8")).toBe(nextEnvBefore);
});
