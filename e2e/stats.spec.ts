import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// This project serves an edition with size statistics in which the largest size came out ahead and the gap between it and the
// smaller sizes is statistically clear: -7.1% under $10k against +1.8% at $10k and up, a gap of 8.9 points.
test("landing hero draws retail against institutions under the institutions title", async ({ page }) => {
  await page.goto("/");
  const figure = page.locator("figure");
  await expect(figure.locator("figcaption")).toHaveText("Trades under $10k lose money; larger trades come out ahead");
  await expect(figure.getByText("Return after fees, by trade size")).toBeVisible();
  await expect(figure.locator("li")).toHaveText(["Retail trades under $10k-7.1%", "Institutions trades of $10k and over+1.8%"]);
});

for (const width of [360, 700, 1280]) {
  test(`at ${width}px the hero labels stay on one line and the page does not scroll sideways`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const heights = await page.locator("figure li [data-chart-text]").evaluateAll((labels) =>
      labels.map((label) => label.getBoundingClientRect().height / parseFloat(getComputedStyle(label).lineHeight)),
    );
    for (const lines of heights) expect(lines).toBeLessThan(width < 640 ? 2.5 : 1.5);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("report states the gap, and shows the cutoff table and the per-size table", async ({ page }) => {
  await page.goto("/world-cup-2026");
  await expect(page.locator("h2")).toContainText(["Trades under $10k lose money; larger trades come out ahead", "Trades of $10k and over beat smaller trades by 8.9 points"]);
  const section = page.locator("section[aria-labelledby=size-stats]");
  const tables = section.locator("table");
  await expect(tables).toHaveCount(2);
  // One cutoff row per size except the smallest, which has nothing below it.
  await expect(tables.nth(0).locator("tbody tr")).toHaveCount(4);
  await expect(tables.nth(0).locator("tbody tr").last()).toHaveText("$10k and over40+1.8%-7.1%+8.9 pts+5.0 pts to +12.9 pts");
  await expect(tables.nth(1).locator("tbody tr")).toHaveCount(5);
  await expect(section.getByText("the losses are statistically clear and the gains are not")).toBeVisible();
});

test("at 360px the report does not scroll sideways: the tables scroll inside their own regions", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/world-cup-2026");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("methods explains that trade size stands in for retail and institutions", async ({ page }) => {
  await page.goto("/world-cup-2026/methods");
  const section = page.getByRole("region", { name: "Trade size" });
  await expect(section.getByText("the report reads retail and institutions from size")).toBeVisible();
});

for (const path of ["/", "/world-cup-2026", "/world-cup-2026/methods"]) {
  test(`axe finds no WCAG A/AA violations on ${path} with size statistics`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(results.violations).toEqual([]);
  });
}
