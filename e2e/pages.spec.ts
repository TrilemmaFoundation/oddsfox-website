import { readFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const EDITION_FILE = "fifa_world_cup_2026-2026-07-20";
const fixture = JSON.parse(
  readFileSync(join(process.cwd(), `tests/fixtures/editions/fifa_world_cup_2026/${EDITION_FILE}.json`), "utf8"),
);

// Literal expectations, computed from the fixture by hand. They do not reuse the formatter.
const headline = {
  "taker-pnl": "-$8.4M",
  "taker-pnl-after-fees": "about -$20.6M",
  "losing-trade-share": "53.1%",
  "losing-cost-share": "47.1%",
  "taker-cost": "$363.7M",
  fees: "about $12.2M",
};

test("home card shows the fixture headline numbers", async ({ page }) => {
  await page.goto("/");
  for (const [id, text] of Object.entries(headline)) {
    await expect(page.getByTestId(id)).toHaveText(text);
  }
});

test("home hero leads with the after-fee loss and the return by trade size", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("$20.6M lost on Kalshi's 2026 World Cup markets");
  const figure = page.locator("figure");
  await expect(figure.locator("figcaption")).toHaveText("Return after fees · by trade size");
  // Literal rates, computed from the fixture by hand: result after fees divided by taker cost.
  await expect(figure.locator("li")).toHaveText(["Under $10-45.2%", "$10-$100-20.6%", "$100-$1k-11.9%", "$1k-$10k-6%", "$10k and up-2.7%"]);
  // No size came out ahead in the fixture.
  await expect(page.getByTestId("hero-size-line")).toHaveText("Every trade size lost money after fees.");
  await expect(figure.getByRole("link", { name: "Methods" })).toHaveAttribute("href", "/world-cup-2026/methods");
});

test("at 360px the home hero does not scroll sideways", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("report shows the fixture headline numbers and the revised heading", async ({ page }) => {
  await page.goto("/world-cup-2026");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Who lost money on Kalshi's 2026 World Cup markets");
  for (const [id, text] of Object.entries(headline)) {
    await expect(page.getByTestId(id)).toHaveText(text);
  }
  await expect(page.getByText("Taker P&L before fees (negative = takers lost)")).toBeVisible();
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
  // Flow, five breakdowns, and the daily line.
  await expect(figures).toHaveCount(7);
  for (let i = 0; i < 7; i++) {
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

test("a merged sparse period shows its range in the daily data table", async ({ page }) => {
  const merged = fixture.daily.find((day: { period_start: string; date: string }) => day.period_start !== day.date);
  expect(merged).toBeDefined();
  await page.goto("/world-cup-2026");
  const daily = page.locator("figure").last();
  await expect(daily.locator("table")).toContainText(`${merged.period_start} to ${merged.date}`);
});

test("top 10 tables list ten rows each", async ({ page }) => {
  await page.goto("/world-cup-2026");
  const tables = page.locator("table").filter({ has: page.locator("caption") });
  await expect(tables).toHaveCount(2);
  for (let i = 0; i < 2; i++) {
    await expect(tables.nth(i).locator("tbody tr")).toHaveCount(10);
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

test("methods page shows limitations, fee sources, coverage, and the licence and data statement", async ({ page }) => {
  await page.goto("/world-cup-2026/methods");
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

test("the home card links with its title alone", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "2026 FIFA World Cup", exact: true })).toHaveAttribute("href", "/world-cup-2026");
});

test("the CSP header is set and no page triggers a CSP violation", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /Content Security Policy/i.test(message.text())) violations.push(message.text());
  });
  page.on("pageerror", (error) => violations.push(error.message));
  for (const path of ["/", "/world-cup-2026", "/world-cup-2026/methods", "/privacy"]) {
    const response = await page.goto(path);
    expect(response?.headers()["content-security-policy"]).toContain("default-src 'self'");
    expect(response?.headers()["x-frame-options"]).toBe("DENY");
    expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response?.headers()["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    await expect(page.locator("main")).toBeVisible();
  }
  expect(violations).toEqual([]);
});

for (const path of ["/", "/world-cup-2026", "/world-cup-2026/methods", "/privacy"]) {
  test(`axe finds no WCAG A/AA violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(results.violations).toEqual([]);
  });
}
