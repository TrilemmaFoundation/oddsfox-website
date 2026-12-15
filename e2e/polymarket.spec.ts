import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

// The main fixture build has an edition for each venue. Literal expectations were worked out from the Polymarket fixture file.
// Polymarket has no page of its own: its section is on the shared report and methods pages, under the #polymarket anchor.
const REPORT = "/world-cup-2026";
const METHODS = "/world-cup-2026/methods";
const EDITION_FILE = "fifa_world_cup_2026_polymarket-2026-07-20";
const fixtureDir = join(process.cwd(), "tests/fixtures/editions/fifa_world_cup_2026_polymarket");
const fixture = JSON.parse(readFileSync(join(fixtureDir, `${EDITION_FILE}.json`), "utf8"));

test("the old Polymarket URLs redirect permanently to their sections on the shared pages", async ({ page, request }) => {
  for (const [from, to] of [
    ["/world-cup-2026/polymarket", "/world-cup-2026#polymarket"],
    ["/world-cup-2026/polymarket/methods", "/world-cup-2026/methods#polymarket"],
  ]) {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status(), from).toBe(308);
    expect(response.headers()["location"], from).toBe(to);
  }
  await page.goto("/world-cup-2026/polymarket");
  await expect(page).toHaveURL(/\/world-cup-2026#polymarket$/);
  await expect(page.locator("section[aria-labelledby=polymarket]")).toBeVisible();
});

test("the Polymarket section leads with its own loss and never names Kalshi", async ({ page }) => {
  await page.goto(REPORT);
  const main = page.getByRole("main");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Who Lost Money on 2026 World Cup Prediction Markets");
  const venue = page.locator("section[aria-labelledby=polymarket]");
  await expect(venue.getByRole("heading", { level: 2 })).toHaveText("Polymarket");
  await expect(venue.getByText("Lost after fees", { exact: true })).toBeVisible();
  await expect(venue.getByTestId("stat-lost")).toHaveText("$29M");
  await expect(venue.getByTestId("stat-staked")).toHaveText("$727.4M");
  const money = page.locator("section[aria-labelledby=polymarket-money]");
  await expect(money).toContainText("The rest went to Polymarket in fees.");
  await expect(money).toContainText("$16.7M");
  await expect(money.getByText("Polymarket fees", { exact: true })).toBeVisible();
  await expect(money).toContainText("$12.2M");
  await expect(money.getByRole("link", { name: "calculated from fee rates measured on chain" })).toHaveAttribute("href", `${METHODS}#polymarket-fees`);
  await expect(venue.getByText(/Kalshi|estimated fee/i)).toHaveCount(0);
  for (const link of await venue.getByRole("link", { name: "Methods", exact: true }).all()) {
    await expect(link).toHaveAttribute("href", `${METHODS}#polymarket`);
  }
  await expect(main.getByRole("heading", { level: 1 })).toHaveCount(1);
});

test("the wallet count is stated as wallets, with the limits of what was counted", async ({ page }) => {
  await page.goto(REPORT);
  const wallets = page.locator("section[aria-labelledby=polymarket-wallets]");
  await expect(wallets.getByTestId("wallets-lost")).toHaveText("31,337 of 48,210 taker wallets (65%) lost on their taker trades.");
  await expect(wallets).toContainText("A wallet is not a person: one person can use several wallets.");
  await expect(wallets).toContainText("Only taker trades held to settlement are counted");
  await expect(wallets.getByRole("link", { name: "How wallets are counted" })).toHaveAttribute("href", `${METHODS}#polymarket-people`);
  // Wallets are never called people, traders or users.
  await expect(page.locator("section[aria-labelledby=polymarket]").getByText(/\d[\d,]* (people|traders|users)/)).toHaveCount(0);
});

test("Polymarket methods states the fee schedule, the builder fee sample and how wallets are counted", async ({ page }) => {
  await page.goto(METHODS);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Methods");
  const venue = page.locator("section[aria-labelledby=polymarket]");
  await expect(venue.getByRole("heading", { level: 2 })).toHaveText("Polymarket");
  const fees = venue.locator("section[aria-labelledby=polymarket-fees]");
  await expect(fees.getByRole("heading", { level: 3 })).toHaveText("How Fees Are Calculated");
  await expect(fees.locator("li")).toHaveText([
    "sports_fees_v2: fee rate 0.03, exponent 1, 150 markets",
    "sports_fees_v3: fee rate 0.05, exponent 2, 61 markets",
  ]);
  await expect(fees).toContainText("a trade inside a window carries a low and a high fee. Total taker fees are about $12.2M. The report uses the lower figure.");
  await expect(fees).toContainText("In an unweighted sample of 20,000 fills read from on-chain receipts, that extra fee was 4.12% of total on-chain taker fees.");
  await expect(fees.getByRole("link", { name: fixture.fees.source_title })).toHaveAttribute("href", fixture.fees.source_url);
  const people = venue.locator("section[aria-labelledby=polymarket-people]");
  await expect(people).toContainText("Polymarket's public data identifies wallets, not people.");
  await expect(people).toContainText("48,210 wallets made at least one taker trade in these markets.");
  await expect(people).toContainText("never wallet addresses");
  await expect(people).toContainText(fixture.traders.basis);
  await expect(venue.getByText(/Kalshi/)).toHaveCount(0);
  await expect(venue.getByRole("link", { name: "Return to the World Cup report" })).toHaveAttribute("href", `${REPORT}#polymarket`);
});

test("Polymarket methods downloads the Polymarket edition and its digest", async ({ page }) => {
  await page.goto(METHODS);
  const venue = page.locator("section[aria-labelledby=polymarket]");
  for (const [name, extension] of [[`${EDITION_FILE}.json`, "json"], ["SHA-256 digest", "sha256"]]) {
    const pending = page.waitForEvent("download");
    await venue.getByRole("link", { name }).click();
    const download = await pending;
    expect(download.suggestedFilename()).toBe(`${EDITION_FILE}.${extension}`);
    expect(readFileSync(await download.path()).equals(readFileSync(join(fixtureDir, `${EDITION_FILE}.${extension}`)))).toBe(true);
  }
});

test("the report compares the venues side by side without adding them up, and links to each venue's section", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(REPORT);
  const section = page.locator("section[aria-labelledby=venues]");
  await expect(section).toContainText("The platforms differ in users, markets and fees");
  await expect(section.locator("thead th")).toHaveText(["Kalshi", "Polymarket"]);
  await expect(section.locator("tbody tr")).toHaveText([
    "Contracts756,973,4811,513,946,962",
    "Amount staked$363.7M$727.4M",
    "Taker result after fees-$20.6M-$28.9M",
    "Return on stake-5.7%-4%",
    "Taker fees$12.2M$12.2M",
  ]);
  const nav = page.getByRole("navigation", { name: "On this page" });
  await expect(nav.getByRole("link", { name: "Overview", exact: true })).toHaveAttribute("href", "#venues");
  await expect(nav.getByRole("link", { name: "Kalshi", exact: true })).toHaveAttribute("href", "#kalshi");
  await expect(nav.getByRole("link", { name: "Polymarket", exact: true })).toHaveAttribute("href", "#polymarket");
  // $20.6M and $28.9M would sum to $49.5M.
  await expect(page.getByRole("main").getByText(/\$49(\.5)?M|\$50M/)).toHaveCount(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("the landing hero adds the two venues and says so", async ({ page }) => {
  await page.goto("/");
  // $20.6M on Kalshi and $28.9M on Polymarket.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("$49M lost on 2026 World Cup prediction markets");
  const main = page.getByRole("main");
  await expect(main.getByText("Kalshi and Polymarket combined, after fees")).toBeVisible();
  await expect(main.getByRole("link", { name: "Read the report", exact: true })).toHaveAttribute("href", "/world-cup-2026");
});

test("the header lists the report and Methods only, and Methods is the same page for both venues", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const path of [REPORT, METHODS, `${REPORT}#polymarket`]) {
    await page.goto(path);
    const header = page.locator(".foundation-header");
    await expect(header.getByRole("link", { name: "2026 World Cup", exact: true })).toHaveAttribute("href", REPORT);
    await expect(header.getByRole("link", { name: "Polymarket", exact: true })).toHaveCount(0);
    await expect(header.getByRole("link", { name: "Methods", exact: true })).toHaveAttribute("href", METHODS);
  }
});

test("narrow comparisons keep numbers intact and link to the combined calculation", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(REPORT);
  const comparison = page.getByRole("region", { name: "Compare venues" });
  await page.evaluate(() => document.fonts.ready);
  await expect(comparison.getByRole("columnheader")).toHaveCount(2);
  await expect(comparison.getByRole("rowheader")).toHaveCount(5);
  await expect(page.getByText("Scroll sideways to compare both platforms.")).toBeHidden();
  expect(await comparison.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  const cells = comparison.locator("tbody tr").first().getByRole("cell");
  await expect(cells).toHaveCount(2);
  const [first, second] = await cells.evaluateAll((nodes) => nodes.map((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    return range.getBoundingClientRect();
  }));
  expect(first.right).toBeLessThan(second.left);
  expect(first.y).toBeCloseTo(second.y);
  expect(second.right).toBeLessThanOrEqual(320);
  await page.getByRole("link", { name: "How the homepage total is calculated" }).click();
  await expect(page).toHaveURL(/methods#combined$/);
  const heading = page.getByRole("heading", { name: "How the Homepage Combines Both Platforms" });
  await expect(heading).toBeInViewport({ ratio: 1 });
  expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual((await page.locator(".foundation-header").boundingBox())!.height);
  await page.getByRole("link", { name: "Back to the comparison" }).click();
  await expect(page).toHaveURL(/world-cup-2026#venues$/);
  await expect(page.locator("#venues")).toBeInViewport({ ratio: 1 });
});

for (const venue of ["kalshi", "polymarket"]) {
  test(`${venue} links keep the selected venue on mobile`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(REPORT);
    const section = page.locator(`section[aria-labelledby="${venue}"]`);
    await section.getByRole("link", { name: "Methods", exact: true }).first().click();
    await expect(page).toHaveURL(`${METHODS}#${venue}`);
    await expect(page.locator(`#${venue}`)).toBeInViewport({ ratio: 1 });
    await section.getByRole("link", { name: "Back to report" }).click();
    await expect(page).toHaveURL(`${REPORT}#${venue}`);
    await expect(page.locator(`#${venue}`)).toBeInViewport({ ratio: 1 });
  });
}

test("at double text size the comparison scrolls inside the page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(REPORT);
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  await expect(page.getByText("Scroll sideways to compare both platforms.")).toBeVisible();
  const comparison = page.getByRole("region", { name: "Compare venues" });
  await comparison.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => comparison.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await expect(comparison.getByRole("rowheader")).toHaveCount(5);
  const clippedLabels = await comparison.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
    const viewport = el.getBoundingClientRect();
    return [...el.querySelectorAll("tbody th")].flatMap((label) => {
      const box = label.getBoundingClientRect();
      return box.left < viewport.left - 1 || box.right > viewport.right + 1
        ? [label.textContent]
        : [];
    });
  });
  expect(clippedLabels).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("the overview shows proportional venue results above the fold", async ({ page }) => {
  await page.setViewportSize({ width: 1470, height: 774 });
  await page.goto(REPORT);
  await page.evaluate(() => document.fonts.ready);
  const overview = page.getByRole("region", { name: "Results After Fees" });
  const results = overview.getByRole("listitem");
  await expect(results).toHaveText(["Kalshi-$20.6M", "Polymarket-$28.9M"]);
  const widths = await results.locator('[aria-hidden="true"] span:last-child').evaluateAll((bars) =>
    bars.map((bar) => bar.getBoundingClientRect().width),
  );
  expect(widths[0] / widths[1]).toBeCloseTo(20.6 / 28.9, 2);
  const table = overview.getByRole("table");
  await expect(table).toBeInViewport({ ratio: 1 });
  for (const result of await results.all()) await expect(result).toBeInViewport({ ratio: 1 });
  const chartBox = (await results.first().boundingBox())!;
  expect(chartBox.x + chartBox.width).toBeLessThan((await table.boundingBox())!.x);

  await page.setViewportSize({ width: 320, height: 800 });
  await expect(results.last()).toBeInViewport({ ratio: 1 });
  expect((await results.last().boundingBox())!.y).toBeLessThan((await table.boundingBox())!.y);
});
