import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, noSidewaysScroll } from "./helpers";

// This project serves an edition with size statistics in which the largest size came out ahead and the gap between it and the
// smaller sizes is statistically clear: -7.1% under $10k against +1.8% at $10k and up, a gap of 8.9 points.
test("landing hero shows a small-trade example above two supported size ranges", async ({ page }) => {
  await page.goto("/");
  const figure = page.locator("figure");
  await expect(figure.getByText("About $45 lost for every $100 staked")).toBeVisible();
  await expect(figure.locator("figcaption")).toContainText("Across trades under $10, the return after fees was -45.2%.");
  await expect(figure).not.toContainText(/retail|whales|came out ahead/i);
  await expect(figure.locator("li")).toHaveText(["Under $10k-7.1%", "$10k and over+1.8%"]);
});

for (const width of [360, 700, 1280]) {
  test(`at ${width}px the hero labels stay on one line and the page does not scroll sideways`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const heights = await page.locator("figure li [data-chart-text]").evaluateAll((labels) =>
      labels.map((label) => label.getBoundingClientRect().height / parseFloat(getComputedStyle(label).lineHeight)),
    );
    for (const lines of heights) expect(lines).toBeLessThan(width < 640 ? 2.5 : 1.5);
    await noSidewaysScroll(page);
  });
}

test("report compares ranges with an immediate caution and linked evidence", async ({ page }) => {
  await page.goto("/world-cup-2026");
  const ids = await page.locator("main :is(h2, h3)[id]").evaluateAll((nodes) => nodes.map((node) => node.id));
  expect(ids).toEqual(["kalshi", "kalshi-money", "kalshi-size", "kalshi-price", "kalshi-size-stats"]);
  const comparison = page.locator("section[aria-labelledby=kalshi-size]");
  await expect(comparison).toContainText("-7.1%");
  await expect(comparison).toContainText("+1.8%");
  await expect(comparison).not.toContainText(/retail|whales/i);
  await expect(comparison).toContainText("don’t show that betting more improves your chances");
  // Body copy carries no bold figures or lead-ins; emphasis is headings and terms only.
  await expect(comparison.locator("strong")).toHaveCount(0);
  const caveat = comparison.locator("p").filter({ hasText: /account IDs/i });
  await expect(caveat).toContainText("One large order can produce many small trades");
  await expect(comparison.getByRole("link", { name: /result per/ })).toHaveAttribute("href", "/world-cup-2026/methods#kalshi-per-100");
  await expect(caveat).toBeVisible();
  const evidence = comparison.locator('a[href="#kalshi-size-stats"]');
  await expect(evidence).toBeVisible();
  await evidence.click();
  await expect(page).toHaveURL(/#kalshi-size-stats$/);
  const section = page.locator("section[aria-labelledby=kalshi-size-stats]");
  await expect(section.locator("strong")).toHaveCount(0);
  await expect(section).toContainText("8.9");
  await expect(section).toContainText("+5.0 pts to +12.9 pts");
  const tables = section.locator("table");
  await expect(tables).toHaveCount(2);
  for (const table of await tables.all()) {
    await expect(table.locator("caption")).toBeVisible();
    expect(await table.locator('thead th[scope="col"]').count()).toBeGreaterThan(1);
    expect(await table.locator('tbody th[scope="row"]').count()).toBeGreaterThan(0);
  }
  await expect(tables.nth(0).locator("thead th")).toHaveText(["Cutoff", "At or above", "Below", "Events at or above", "Gap", "95% interval"]);
  await expect(tables.nth(1).locator("thead th")).toHaveText(["Trade size", "Return after fees", "95% interval", "Events", "Expected from prices paid", "Return minus expected"]);
  await expect(tables.nth(0).locator("tbody tr")).toHaveCount(4);
  await expect(tables.nth(0).locator("tbody th")).toHaveText(["$10", "$100", "$1k", "$10k"]);
  await expect(tables.nth(0).locator("tbody tr").last()).toHaveText("$10k+1.8%-7.1%40+8.9 pts+5.0 pts to +12.9 pts");
  await expect(tables.nth(1).locator("tbody tr")).toHaveCount(5);
  await expect(section.getByText("the losses are statistically clear and the gains are not")).toBeVisible();
  const firstTable = (await tables.first().boundingBox())!;
  const gap = section.getByText(/\+5\.0 pts to \+12\.9 pts/).first();
  expect((await gap.boundingBox())!.y).toBeLessThan(firstTable.y);
});

test("at 360px tables scroll internally with their first column pinned", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/world-cup-2026");
  await noSidewaysScroll(page);
  for (const table of await page.locator("section[aria-labelledby=kalshi-size-stats] table").all()) {
    const result = await table.evaluate((element) => {
      const container = element.parentElement!;
      const caption = element.querySelector("caption span")!;
      const headings = [...element.querySelectorAll("tbody th")];
      const before = headings.map((heading) => heading.getBoundingClientRect().left);
      const clipped = [...element.querySelectorAll("th, td")].filter((cell) => cell.scrollWidth > cell.clientWidth + 1);
      const canScroll = container.scrollWidth > container.clientWidth;
      const withinScrollport = (node: Element) => {
        const box = node.getBoundingClientRect();
        const port = container.getBoundingClientRect();
        return box.left >= port.left - 1 && box.right <= port.right + 1;
      };
      const initialCaption = withinScrollport(caption);
      const estimates = [...element.querySelectorAll("tbody tr")].flatMap((row) => [...row.querySelectorAll("td")].slice(0, 2));
      const initialEstimates = estimates.length > 0 && estimates.every(withinScrollport);
      container.scrollLeft = container.scrollWidth;
      const maxScroll = container.scrollWidth - container.clientWidth;
      return {
        canScroll, clipped: clipped.length, scrollLeft: container.scrollLeft, maxScroll,
        initialCaption, initialEstimates, finalCaption: withinScrollport(caption),
        positions: headings.map((heading, i) => ({
          movement: Math.abs(heading.getBoundingClientRect().left - before[i]),
          position: getComputedStyle(heading).position,
          visible: withinScrollport(heading),
        })),
      };
    });
    expect(result.canScroll).toBe(true);
    expect(result.clipped).toBe(0);
    expect(result.scrollLeft).toBeGreaterThan(0);
    expect(result.scrollLeft).toBeGreaterThanOrEqual(result.maxScroll - 1);
    expect(result.initialCaption).toBe(true);
    expect(result.finalCaption).toBe(true);
    expect(result.initialEstimates).toBe(true);
    expect(result.positions.length).toBeGreaterThan(0);
    for (const row of result.positions) {
      expect(row.position).toBe("sticky");
      expect(row.movement).toBeLessThanOrEqual(1);
      expect(row.visible).toBe(true);
    }
  }
});

test("methods explains that trade size stands in for retail and whales", async ({ page }) => {
  await page.goto("/world-cup-2026/methods");
  const section = page.getByRole("region", { name: "How Trade Size Is Used" });
  await expect(section).toContainText(/retail/i);
  await expect(section).toContainText(/whales/i);
  await expect(section).toContainText(/(?:account|identit)/i);
  const nav = page.getByRole("navigation", { name: "On this page" });
  await expect(nav.locator('a[href="#kalshi-trade-size"]')).toBeVisible();
  expect(await page.locator("main :is(h2, h3)[id]").evaluateAll((nodes) => nodes.map((node) => node.id))).toEqual([
    "kalshi", "kalshi-terms", "kalshi-coverage", "kalshi-fees", "kalshi-trade-size", "kalshi-limitations", "kalshi-people", "kalshi-data",
  ]);
});

for (const path of ["/", "/world-cup-2026", "/world-cup-2026/methods"]) {
  test(`axe finds no WCAG A/AA violations on ${path} with size statistics`, async ({ page }) => {
    await expectNoAxeViolations(page, path);
  });
}

test("the two links under the size chart keep a gap when they stack", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/world-cup-2026");
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  await page.evaluate(() => document.fonts.ready);
  const evidence = page.getByRole("link", { name: "See the statistical evidence" });
  const gap = await evidence.evaluate((el) => el.getBoundingClientRect().top - el.previousElementSibling!.getBoundingClientRect().bottom);
  expect(gap).toBeGreaterThanOrEqual(8);
});
