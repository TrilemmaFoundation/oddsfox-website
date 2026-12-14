import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

// The main fixture build has an edition for each venue. Literal expectations were worked out from the Polymarket fixture file.
const REPORT = "/world-cup-2026/polymarket";
const METHODS = `${REPORT}/methods`;
const EDITION_FILE = "fifa_world_cup_2026_polymarket-2026-07-20";
const fixtureDir = join(process.cwd(), "tests/fixtures/editions/fifa_world_cup_2026_polymarket");
const fixture = JSON.parse(readFileSync(join(fixtureDir, `${EDITION_FILE}.json`), "utf8"));

test("the Polymarket report leads with its own loss and never names Kalshi", async ({ page }) => {
  await page.goto(REPORT);
  const main = page.getByRole("main");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Who lost money on Polymarket's 2026 World Cup markets");
  await expect(page.getByText("Lost after fees", { exact: true })).toBeVisible();
  await expect(page.getByTestId("stat-lost")).toHaveText("$29M");
  await expect(page.getByTestId("stat-staked")).toHaveText("$727.4M");
  const money = page.locator("section[aria-labelledby=money]");
  await expect(money).toContainText("The rest went to Polymarket in fees.");
  await expect(money).toContainText("$16.7M");
  await expect(money.getByText("Polymarket fees", { exact: true })).toBeVisible();
  await expect(money).toContainText("$12.2M");
  await expect(money.getByRole("link", { name: "calculated from fee rates measured on chain" })).toHaveAttribute("href", `${METHODS}#fees`);
  await expect(main.getByText(/Kalshi|estimated fee/i)).toHaveCount(0);
  for (const link of await main.getByRole("link", { name: "Methods", exact: true }).all()) await expect(link).toHaveAttribute("href", METHODS);
});

test("the wallet count is stated as wallets, with the limits of what was counted", async ({ page }) => {
  await page.goto(REPORT);
  const wallets = page.locator("section[aria-labelledby=wallets]");
  await expect(page.getByTestId("wallets-lost")).toHaveText("31,337 of 48,210 taker wallets (65%) lost on their taker trades.");
  await expect(wallets).toContainText("A wallet is not a person: one person can use several wallets.");
  await expect(wallets).toContainText("Only taker trades held to settlement are counted");
  await expect(wallets.getByRole("link", { name: "How wallets are counted" })).toHaveAttribute("href", `${METHODS}#people`);
  // Wallets are never called people, traders or users.
  await expect(page.getByRole("main").getByText(/\d[\d,]* (people|traders|users)/)).toHaveCount(0);
});

test("Polymarket methods states the fee schedule, the builder fee sample and how wallets are counted", async ({ page }) => {
  await page.goto(METHODS);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Polymarket methods");
  const fees = page.locator("section[aria-labelledby=fees]");
  await expect(fees.getByRole("heading", { level: 2 })).toHaveText("How fees are calculated");
  await expect(fees.locator("li")).toHaveText([
    "sports_fees_v2: fee rate 0.03, exponent 1, 150 markets",
    "sports_fees_v3: fee rate 0.05, exponent 2, 61 markets",
  ]);
  await expect(fees).toContainText("a trade inside a window carries a low and a high fee. Total taker fees are about $12.2M. The report uses the lower figure.");
  await expect(fees).toContainText("In an unweighted sample of 20,000 fills read from on-chain receipts, that extra fee was 4.12% of total on-chain taker fees.");
  await expect(fees.getByRole("link", { name: fixture.fees.source_title })).toHaveAttribute("href", fixture.fees.source_url);
  const people = page.locator("section[aria-labelledby=people]");
  await expect(people).toContainText("Polymarket's public data identifies wallets, not people.");
  await expect(people).toContainText("48,210 wallets made at least one taker trade in these markets.");
  await expect(people).toContainText("never wallet addresses");
  await expect(people).toContainText(fixture.traders.basis);
  await expect(page.getByRole("main").getByText(/Kalshi/)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Return to the World Cup report" })).toHaveAttribute("href", REPORT);
});

test("Polymarket methods downloads the Polymarket edition and its digest", async ({ page }) => {
  await page.goto(METHODS);
  for (const [name, extension] of [[`${EDITION_FILE}.json`, "json"], ["SHA-256 digest", "sha256"]]) {
    const pending = page.waitForEvent("download");
    await page.getByRole("link", { name }).click();
    const download = await pending;
    expect(download.suggestedFilename()).toBe(`${EDITION_FILE}.${extension}`);
    expect(readFileSync(await download.path()).equals(readFileSync(join(fixtureDir, `${EDITION_FILE}.${extension}`)))).toBe(true);
  }
});

test("the Kalshi report compares the venues side by side without adding them up", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/world-cup-2026");
  const section = page.locator("section[aria-labelledby=venues]");
  await expect(section).toContainText("They differ in users, fee models and market lists");
  await expect(section.locator("thead th")).toHaveText(["Kalshi", "Polymarket"]);
  await expect(section.locator("tbody tr")).toHaveText([
    "Contracts756,973,4811,513,946,962",
    "Amount staked$363.7M$727.4M",
    "Taker result after fees-$20.6M-$28.9M",
    "Return on stake-5.7%-4%",
    "Taker fees$12.2M$12.2M",
  ]);
  await expect(section.getByRole("link", { name: "Read the Polymarket report" })).toHaveAttribute("href", REPORT);
  // $20.6M and $28.9M would sum to $49.5M.
  await expect(page.getByRole("main").getByText(/\$49(\.5)?M|\$50M/)).toHaveCount(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("the landing page keeps the Kalshi headline and links to both reports", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("$21M lost on Kalshi's 2026 World Cup markets");
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: "Read the report", exact: true })).toHaveAttribute("href", "/world-cup-2026");
  await expect(main.getByRole("link", { name: "Polymarket report", exact: true })).toHaveAttribute("href", REPORT);
});

test("the header lists both reports, and Methods follows the venue being read", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const [path, methods] of [["/world-cup-2026", "/world-cup-2026/methods"], [REPORT, METHODS], [METHODS, METHODS]]) {
    await page.goto(path);
    const header = page.locator(".foundation-header");
    await expect(header.getByRole("link", { name: "2026 World Cup", exact: true })).toHaveAttribute("href", "/world-cup-2026");
    await expect(header.getByRole("link", { name: "Polymarket", exact: true })).toHaveAttribute("href", REPORT);
    await expect(header.getByRole("link", { name: "Methods", exact: true })).toHaveAttribute("href", methods);
  }
});
