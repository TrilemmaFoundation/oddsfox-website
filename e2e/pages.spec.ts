import { readFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const EDITION_FILE = "fifa_world_cup_2026-2026-07-20";
const fixture = JSON.parse(
  readFileSync(join(process.cwd(), `tests/fixtures/editions/fifa_world_cup_2026/${EDITION_FILE}.json`), "utf8"),
);

const PAGES = ["/", "/world-cup-2026", "/world-cup-2026/methods", "/privacy"];
const REPORT_TITLE = "Who lost money on Kalshi's 2026 World Cup markets";

// Literal expectations, computed from the fixture by a script (not by the formatters).
const stats = {
  "stat-lost": "$21M",
  "stat-staked": "$363.7M",
  "stat-losing-share": "53.1%",
};
// The five findings, in order, from the fixture's raw numbers: after-fee loss 20,557,707 split into 8,356,607 (8.4M) and
// 12,201,100 (12.2M); no trade size came out ahead; the worst price bucket is 1-5 cents at -103.3%; the worst day is
// 21 June 2026; the largest match loss is Canada v Germany.
const findingTitles = [
  "$8.4M went to the other side of the trade, $12.2M to Kalshi in fees",
  "Every trade size lost money after fees",
  "Longshots lost most: contracts at 1 to 5 cents returned -103.3%",
  "The worst day was 21 June 2026",
  "Canada v Germany cost traders the most",
];
// The daily line's summary, from the fixture: it starts on 5 June 2026 and ends at -$20.6M on 19 July 2026, which is also its
// lowest point.
const dailyLabel =
  "Cumulative result after fees from 5 June 2026 to 19 July 2026. It ends at -$20.6M; its lowest point is -$20.6M on 19 July 2026.";

async function noSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test("landing hero leads with the after-fee loss and the return by trade size", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("$21M lost on Kalshi's 2026 World Cup markets");
  const figure = page.locator("figure");
  // No size came out ahead in the fixture.
  await expect(figure.locator("figcaption")).toHaveText("Every trade size lost money after fees");
  // Result after fees divided by taker cost.
  await expect(figure.locator("li")).toHaveText(["Under $10-45.2%", "$10-$100-20.6%", "$100-$1k-11.9%", "$1k-$10k-6%", "$10k and up-2.7%"]);
  await expect(page.getByRole("link", { name: "Read the report", exact: true })).toHaveAttribute("href", "/world-cup-2026");
});

test("landing hero shows only the Foundation wordmark as its logo, with no staked line and no caveat", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator("main section").first();
  const wordmark = hero.getByRole("link", { name: "Trilemma Foundation" });
  await expect(wordmark).toHaveAttribute("href", "https://www.trilemma.foundation/");
  await expect(wordmark.locator("img")).toHaveAttribute("src", "/foundation/wordmark.webp");
  await expect(page.locator("main img")).toHaveCount(1);
  await expect(page.getByTestId("hero-scale")).toHaveCount(0);
  await expect(page.getByRole("main").getByRole("link", { name: "Methods", exact: true })).toHaveCount(0);
});

test("landing hero colours only the word lost in the result colour", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 }).getByText("lost", { exact: true })).toHaveCSS("color", "rgb(255, 143, 133)");
});

test("report title colours only the word lost in the danger colour", async ({ page }) => {
  await page.goto("/world-cup-2026");
  await expect(page.getByRole("heading", { level: 1 }).getByText("lost", { exact: true })).toHaveCSS("color", "rgb(200, 55, 45)");
});

test("at 360px the landing hero does not scroll sideways", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await noSidewaysScroll(page);
});

for (const path of PAGES) {
  test(`${path} has exactly one h1`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  });
}

test("only the landing page has a dark section", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    const dark = await page.locator("main .bg-ink").count();
    expect(dark, path).toBe(path === "/" ? 1 : 0);
  }
});

test("the h1 on every page aligns with the header's site name at 1280px and 375px", async ({ page }) => {
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await page.goto(path);
      const site = await page.locator(".foundation-site-name-text").first().boundingBox();
      const heading = await page.getByRole("heading", { level: 1 }).boundingBox();
      expect(site, path).not.toBeNull();
      expect(heading, path).not.toBeNull();
      expect(Math.abs((heading?.x ?? 0) - (site?.x ?? 0)), `${path} at ${width}px`).toBeLessThanOrEqual(1);
    }
    await page.goto("/");
    const logo = await page.locator("main section").first().getByRole("link", { name: "Trilemma Foundation" }).boundingBox();
    const heading = await page.getByRole("heading", { level: 1 }).boundingBox();
    expect(Math.abs((logo?.x ?? 0) - (heading?.x ?? 0)), `landing logo at ${width}px`).toBeLessThanOrEqual(1);
  }
});

test("no page carries the closing note", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.getByText("Published by"), path).toHaveCount(0);
    await expect(page.getByText("Quoted third-party figures"), path).toHaveCount(0);
  }
});

test("report shows three plain figures, the fee line, and five findings in order", async ({ page }) => {
  await page.goto("/world-cup-2026");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(REPORT_TITLE);
  for (const [id, text] of Object.entries(stats)) {
    await expect(page.getByTestId(id)).toHaveText(text);
  }
  await expect(page.getByText("Trades that lost, before fees")).toBeVisible();
  await expect(page.getByText("All figures are after estimated fees.")).toBeVisible();
  await expect(page.locator("h2")).toHaveText(findingTitles);
});

test("report has exactly five charts, each with exactly one gold mark", async ({ page }) => {
  await page.goto("/world-cup-2026");
  const figures = page.locator("figure");
  await expect(figures).toHaveCount(5);
  for (let i = 0; i < 5; i++) {
    await expect(figures.nth(i).locator('[class*="gold"]')).toHaveCount(1);
  }
});

test("report has no details toggles and ends with two links", async ({ page }) => {
  await page.goto("/world-cup-2026");
  await expect(page.locator("details")).toHaveCount(0);
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: "Methods", exact: true })).toHaveAttribute("href", "/world-cup-2026/methods");
  await expect(main.getByRole("link", { name: "Download the data", exact: true })).toHaveAttribute(
    "href",
    `/data/editions/fifa_world_cup_2026/${EDITION_FILE}.json`,
  );
});

test("the daily chart is described for screen readers and prints its final figure", async ({ page }) => {
  await page.goto("/world-cup-2026");
  await expect(page.getByRole("img", { name: dailyLabel })).toBeVisible();
  await expect(page.getByText("Ends at -$20.6M", { exact: true })).toBeVisible();
});

test("at 360px the chart text keeps at least 12px and the report does not scroll sideways", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/world-cup-2026");
  const sizes = await page.locator("[data-chart-text]").evaluateAll((nodes) =>
    nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)),
  );
  expect(sizes.length).toBeGreaterThan(0);
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);
  await noSidewaysScroll(page);
});

test("methods defines the terms, states the fee basis and coverage, and keeps limitations", async ({ page }) => {
  await page.goto("/world-cup-2026/methods");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Methods");
  await expect(page.getByRole("heading", { level: 2, name: "Terms" })).toBeVisible();
  await expect(page.getByText("The aggressor, who buys at the posted price.")).toBeVisible();
  await expect(page.getByText("Result after fees divided by staked.")).toBeVisible();
  // Low and high taker fee estimates both round to $12.2M.
  await expect(page.getByText("about $12.2M")).toBeVisible();
  await expect(page.getByRole("link", { name: fixture.fees.source_title })).toHaveAttribute("href", fixture.fees.source_url);
  await expect(page.getByRole("link", { name: "Kalshi fee changes" })).toHaveAttribute("href", fixture.fees.fee_changes_source_url);
  await expect(page.getByText("189,160")).toBeVisible();
  await expect(page.getByText("211")).toBeVisible();
  await expect(page.getByText("1 May 2026 to 19 July 2026")).toBeVisible();
  await expect(page.getByText("99.94% of reported contracts")).toBeVisible();
  await expect(page.getByText(fixture.limitations[0])).toBeVisible();
  await expect(page.getByText("The daily chart starts on the first day that trading reaches 1% of the total staked")).toBeVisible();
  await expect(page.getByRole("link", { name: "loss edition schema" })).toHaveAttribute(
    "href",
    "https://github.com/TrilemmaFoundation/oddsfox/blob/main/kalshi-sports/docs/loss-edition-v1.md",
  );
});

test("methods shows the People panel with the group average and the cited notes", async ({ page }) => {
  await page.goto("/world-cup-2026/methods");
  await expect(page.getByText("Total taker loss after fees across this edition ($20.6M), divided by the 1,843 traders")).toBeVisible();
  await expect(page.getByTestId("avg-loss-per-trader")).toHaveText("$11.2K");
  await expect(page.getByText("This is a group average, not a count of people who lost.")).toBeVisible();
  const [first, second] = fixture.external_context.notes;
  await expect(page.getByRole("link", { name: first.source_title })).toHaveAttribute("href", first.source_url);
  await expect(page.getByText(first.text)).toBeVisible();
  await expect(page.getByRole("link", { name: second.source_title })).toHaveAttribute("href", second.source_url);
});

test("methods links the edition JSON and its digest, with a checksum command", async ({ page }) => {
  await page.goto("/world-cup-2026/methods");
  await expect(page.getByRole("link", { name: `${EDITION_FILE}.json` })).toHaveAttribute(
    "href",
    `/data/editions/fifa_world_cup_2026/${EDITION_FILE}.json`,
  );
  await expect(page.getByRole("link", { name: "SHA-256 digest" })).toHaveAttribute(
    "href",
    `/data/editions/fifa_world_cup_2026/${EDITION_FILE}.sha256`,
  );
  await expect(page.locator("pre code")).toContainText("shasum -a 256 -c");
});

test("privacy page renders under a plain h1", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { level: 1, name: "Privacy" })).toBeVisible();
});

test("the skip link is the first tab stop", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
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
