import { readFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const EDITION_FILE = "fifa_world_cup_2026-2026-07-20";
const fixture = JSON.parse(
  readFileSync(join(process.cwd(), `tests/fixtures/editions/fifa_world_cup_2026/${EDITION_FILE}.json`), "utf8"),
);

const PAGES = ["/", "/world-cup-2026", "/world-cup-2026/methods", "/privacy"];
const REPORT_TITLE = "Who lost money on Kalshi's 2026 World Cup markets";

// Literal expectations, computed from the fixture by hand. They do not reuse the formatter.
const stats = {
  "stat-lost": "$21M",
  "stat-staked": "$363.7M",
  "stat-losing-share": "53.1%",
};
// Finding titles, from the fixture's raw numbers: after-fee loss 20,557,707 split into 8,356,607 (8.4M) and 12,201,100 (12.2M);
// the worst price bucket is 1-5 cents at -103.3%; the worst day is 21 June 2026; the largest match loss is Canada v Germany.
const findingTitles = [
  "$8.4M went to the other side of the trade, $12.2M to Kalshi in fees",
  "Every trade size lost money after fees",
  "Longshots lost most: contracts at 1 to 5 cents returned -103.3%",
  "The worst day was 21 June 2026",
  "Canada v Germany cost traders the most",
];

test("home hero leads with the after-fee loss and the return by trade size", async ({ page }) => {
  await page.goto("/");
  // Literal expectations, computed from the fixture by hand.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("$21M lost on Kalshi's 2026 World Cup markets");
  await expect(page.getByTestId("hero-scale")).toHaveText("$363.7M staked · 189K trades");
  const figure = page.locator("figure");
  // No size came out ahead in the fixture.
  await expect(figure.locator("figcaption")).toHaveText("Every trade size lost money after fees");
  // Result after fees divided by taker cost.
  await expect(figure.locator("li")).toHaveText(["Under $10-45.2%", "$10-$100-20.6%", "$100-$1k-11.9%", "$1k-$10k-6%", "$10k and up-2.7%"]);
  await expect(figure.getByRole("link", { name: "Methods" })).toHaveAttribute("href", "/world-cup-2026/methods");
});

test("at 360px the home hero does not scroll sideways", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

for (const path of PAGES) {
  test(`${path} has one h1, inside the dark header band`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator("main :is(header, section).bg-ink").getByRole("heading", { level: 1 })).toHaveCount(1);
  });
}

test("report header shows the three figures after fees and links to the methods", async ({ page }) => {
  await page.goto("/world-cup-2026");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(REPORT_TITLE);
  for (const [id, text] of Object.entries(stats)) {
    await expect(page.getByTestId(id)).toHaveText(text);
  }
  await expect(page.getByRole("link", { name: "How these numbers are computed" })).toHaveAttribute("href", "/world-cup-2026/methods");
  await expect(page.getByText("Trades that lost, before fees")).toBeVisible();
});

test("each finding states its result, computed from the fixture", async ({ page }) => {
  await page.goto("/world-cup-2026");
  for (const title of findingTitles) {
    await expect(page.getByRole("heading", { level: 2, name: title, exact: true })).toBeVisible();
  }
});

test("people panel divides the total after-fee loss by the reported traders and labels it a group average", async ({ page }) => {
  await page.goto("/world-cup-2026");
  await expect(page.getByText("Total taker loss after fees across this edition ($20.6M), divided by the 1,843 traders")).toBeVisible();
  await expect(page.getByTestId("avg-loss-per-trader")).toHaveText("$11.2K");
  await expect(page.getByText("This is a group average, not a count of people who lost.")).toBeVisible();
});

test("cited notes render with their text and a link to the source", async ({ page }) => {
  await page.goto("/world-cup-2026");
  const [first, second] = fixture.external_context.notes;
  const link = page.getByRole("link", { name: first.source_title });
  await expect(link).toHaveAttribute("href", first.source_url);
  await expect(page.getByText(first.text)).toBeVisible();
  await expect(page.getByRole("link", { name: second.source_title })).toHaveAttribute("href", second.source_url);
});

test("every chart has a caption and a data table toggle that opens by keyboard", async ({ page }) => {
  await page.goto("/world-cup-2026");
  const figures = page.locator("figure");
  // Where the money went, trade size, entry price, day by day, matches, and the market class, stage and phase breakdowns.
  await expect(figures).toHaveCount(8);
  for (let i = 0; i < 8; i++) {
    const figure = figures.nth(i);
    await expect(figure.locator("figcaption")).not.toBeEmpty();
    await expect(figure.locator("details table")).toHaveCount(1);
    await expect(figure.locator("summary")).toHaveText(/^Show data table: /);
  }
  const firstSummary = figures.first().locator("summary");
  await firstSummary.focus();
  await page.keyboard.press("Enter");
  await expect(figures.first().locator("table")).toBeVisible();
});

test("the daily chart starts on 5 June 2026 and its data table keeps the merged sparse period", async ({ page }) => {
  await page.goto("/world-cup-2026");
  await expect(
    page.getByText("Cumulative result after fees by UTC trade date, from 5 June 2026. Trades before then total under 1% of the amount staked."),
  ).toBeVisible();
  const table = page.locator('[aria-label="Data table: cumulative result after fees by day"]');
  await expect(table).toContainText("2026-05-02 to 2026-05-04");
});

test("top 10 match and team tables list ten rows each, inside closed details", async ({ page }) => {
  await page.goto("/world-cup-2026");
  const tables = page.locator("table").filter({ has: page.locator("caption") });
  await expect(tables).toHaveCount(2);
  for (let i = 0; i < 2; i++) {
    await expect(tables.nth(i).locator("tbody tr")).toHaveCount(10);
    await expect(tables.nth(i).locator("xpath=ancestor::details")).toHaveJSProperty("open", false);
  }
});

test("at 360px the chart text keeps at least 12px and the page does not scroll sideways", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/world-cup-2026");
  const sizes = await page.locator("[data-chart-text]").evaluateAll((nodes) =>
    nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)),
  );
  expect(sizes.length).toBeGreaterThan(0);
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("report and methods link the edition JSON and its digest with a checksum command", async ({ page }) => {
  for (const path of ["/world-cup-2026", "/world-cup-2026/methods"]) {
    await page.goto(path);
    await expect(page.getByRole("link", { name: `${EDITION_FILE}.json` })).toHaveAttribute(
      "href",
      `/data/editions/fifa_world_cup_2026/${EDITION_FILE}.json`,
    );
    await expect(page.getByRole("link", { name: "SHA-256 digest" })).toHaveAttribute(
      "href",
      `/data/editions/fifa_world_cup_2026/${EDITION_FILE}.sha256`,
    );
    await expect(page.locator("pre code")).toContainText(`shasum -a 256 -c`);
  }
});

test("methods page defines the terms, states the fee basis and coverage, and keeps limitations and the licence statement", async ({
  page,
}) => {
  await page.goto("/world-cup-2026/methods");
  await expect(page.getByRole("heading", { level: 2, name: "Terms" })).toBeVisible();
  await expect(page.getByText("The aggressor, who buys at the posted price.")).toBeVisible();
  await expect(page.getByText("Result after fees divided by staked.")).toBeVisible();
  // Low and high taker fee estimates both round to $12.2M.
  await expect(page.getByText("about $12.2M")).toBeVisible();
  await expect(page.getByText("756,973,481 of 757,427,938 reported")).toBeVisible();
  await expect(page.getByText("1 May 2026 to 19 July 2026")).toBeVisible();
  await expect(page.getByText(fixture.limitations[0])).toBeVisible();
  await expect(page.getByRole("link", { name: fixture.fees.source_title })).toHaveAttribute("href", fixture.fees.source_url);
  await expect(page.getByRole("link", { name: "Kalshi fee changes" })).toHaveAttribute("href", fixture.fees.fee_changes_source_url);
  await expect(page.getByText("99.9%")).toBeVisible();
  await expect(page.getByRole("main").getByText("Quoted third-party figures belong to their cited sources.")).toBeVisible();
  await expect(page.getByRole("link", { name: "loss edition schema" })).toHaveAttribute(
    "href",
    "https://github.com/TrilemmaFoundation/oddsfox/blob/main/kalshi-sports/docs/loss-edition-v1.md",
  );
});

test("privacy page renders", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { level: 1, name: "Privacy" })).toBeVisible();
});

test("the skip link is the first tab stop", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
});

test("the home hero links to the report", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Read the report", exact: true })).toHaveAttribute("href", "/world-cup-2026");
});

test("the CSP header is set and no page triggers a CSP violation", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /Content Security Policy/i.test(message.text())) violations.push(message.text());
  });
  page.on("pageerror", (error) => violations.push(error.message));
  for (const path of PAGES) {
    const response = await page.goto(path);
    expect(response?.headers()["content-security-policy"]).toContain("default-src 'self'");
    expect(response?.headers()["x-frame-options"]).toBe("DENY");
    expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response?.headers()["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    await expect(page.locator("main")).toBeVisible();
  }
  expect(violations).toEqual([]);
});

for (const path of PAGES) {
  test(`axe finds no WCAG A/AA violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(results.violations).toEqual([]);
  });
}
