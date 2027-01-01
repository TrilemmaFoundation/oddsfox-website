import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { checkDownload, expectNoAxeViolations, noSidewaysScroll } from "./helpers";

const EDITION_FILE = "fifa_world_cup_2026-2026-07-20";
const fixtureDir = join(process.cwd(), "tests/fixtures/editions/fifa_world_cup_2026");
const fixture = JSON.parse(readFileSync(join(fixtureDir, `${EDITION_FILE}.json`), "utf8"));
const downloadFile = (extension: "json" | "sha256") => join(fixtureDir, `${EDITION_FILE}.${extension}`);

const PAGES = ["/", "/world-cup-2026", "/world-cup-2026/methods"];
const REPORT_TITLE = "Who Lost Money on 2026 World Cup Prediction Markets";

// Colours, from the design contract tokens aliased in src/app/globals.css: destructive
// and success on light surfaces, the host tints on dark surfaces, and digital amber.
const DANGER = "rgb(180, 35, 24)";
const DANGER_DARK = "rgb(255, 143, 133)";
const SUCCESS = "rgb(22, 101, 52)";
const INK = "rgb(10, 10, 20)";
const PAPER = "rgb(241, 241, 249)";
const AMBER = "rgb(255, 153, 64)";
const NAVY = "rgb(30, 30, 68)";

// Literal expectations, computed from the fixture by a script (not by the formatters).
const stats = {
  "stat-lost": "$21M",
  "stat-staked": "$363.7M",
  "stat-losing-share": "53.1%",
};
// Elements under main whose computed background, fill or stroke is the given colour.
async function countPainted(page: Page, colour: string): Promise<number> {
  return page.evaluate(
    (wanted) =>
      [...document.querySelectorAll("main *")].filter((el) => {
        const style = getComputedStyle(el);
        return style.backgroundColor === wanted || style.fill === wanted || style.stroke === wanted;
      }).length,
    colour,
  );
}

test("landing hero leads with the after-fee loss and the return by trade size", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("$49M lost on 2026 World Cup prediction markets");
  const figure = page.locator("figure");
  await expect(figure.getByText("About $44 lost for every $100 staked")).toBeVisible();
  await expect(figure.locator("figcaption")).toContainText("Across trades under $10, the return after fees was -43.9%.");
  await expect(figure).toContainText("Individual results vary");
  await expect(figure).toContainText("doesn’t show that betting more improves your chances");
  await expect(page.locator("main")).not.toContainText(/whales|retail|came out ahead/i);
  // Both venues' result after fees divided by both venues' taker cost.
  await expect(figure.locator("li")).toHaveText(["Under $10-43.9%", "$10-$100-19.3%", "$100-$1k-10.7%", "$1k-$10k-4.9%", "$10k and up-1.7%"]);
  await expect(page.getByRole("link", { name: "Read the report", exact: true })).toHaveAttribute("href", "/world-cup-2026");
});

for (const width of [320, 390, 768, 1280, 1440]) {
  test(`at ${width}px the risk message is visible on arrival and the mission follows the chart`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const warning = page.getByText("Making money consistently from sports betting is difficult. Even small bets can add up to substantial losses.");
    await expect(warning).toBeInViewport({ ratio: 1 });
    const mission = page.getByRole("region", { name: "Why OddsFox Exists" });
    await expect(mission).toContainText("public education initiative by the Trilemma Foundation");
    await expect(mission).toContainText("young adults and first-time traders");
    const chart = (await page.locator("figure").boundingBox())!;
    expect((await mission.boundingBox())!.y).toBeGreaterThanOrEqual(chart.y + chart.height);
    await noSidewaysScroll(page);
  });
}

test("landing hero colours the word lost in the result colour, the same size and line as the figure", async ({ page }) => {
  await page.goto("/");
  const word = page.getByRole("heading", { level: 1 }).getByText("lost", { exact: true });
  const figure = page.getByTestId("hero-loss");
  await expect(word).toHaveCSS("color", DANGER_DARK);
  await expect(word).toHaveCSS("font-size", await figure.evaluate((el) => getComputedStyle(el).fontSize));
  const [wordBox, figureBox] = [await word.boundingBox(), await figure.boundingBox()];
  expect(Math.abs((wordBox?.y ?? 0) - (figureBox?.y ?? 0))).toBeLessThanOrEqual(1);
});

for (const width of [1280, 360]) {
  test(`at ${width}px the headline line fits its column on one line`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const line = page.getByRole("heading", { level: 1 }).locator("> span").first();
    const fits = await line.evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
    expect(fits).toBe(true);
  });
}

test("at 360px the landing hero does not scroll sideways", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await noSidewaysScroll(page);
});

test("landing hero bars are coloured by sign, and only the landing's primary action is amber", async ({ page }) => {
  await page.goto("/");
  const bars = await page.locator("figure li").evaluateAll((items) =>
    items.map((li) => ({
      bar: getComputedStyle(li.querySelector("span.absolute:not(.w-px)") as Element).backgroundColor,
    })),
  );
  expect(bars).toHaveLength(5);
  for (const { bar } of bars) expect(bar).toBe(DANGER_DARK);
  // The landing's one primary action is its amber fill. The report and methods have no primary action, so no amber.
  expect(await countPainted(page, AMBER), "/").toBe(1);
  await expect(page.getByRole("link", { name: "Read the report", exact: true })).toHaveCSS("background-color", AMBER);
  for (const path of PAGES.slice(1)) {
    await page.goto(path);
    expect(await countPainted(page, AMBER), path).toBe(0);
  }
});

test("landing hero retains the Foundation wordmark and explains the basis of the figures", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator("main section").first();
  const wordmark = hero.getByRole("link", { name: "Trilemma Foundation" });
  await expect(wordmark).toHaveAttribute("href", "https://www.trilemma.foundation/");
  await expect(wordmark.locator("img")).toHaveAttribute("src", "/foundation/wordmark.webp");
  await expect(page.locator("main img")).toHaveCount(1);
  await expect(page.getByText("staked ·")).toHaveCount(0);
  await expect(hero).toContainText("traders who accepted a posted price");
  await expect(hero).toContainText("held each contract until the outcome was settled");
  await expect(page.getByText("by Trilemma Foundation")).toHaveCount(0);
  await expect(page.getByRole("main").getByRole("link", { name: "Methods", exact: true })).toHaveCount(0);
});

test("pages load Roboto, never the retired contract faces, and the hero's primary button is amber with navy text", async ({ page }) => {
  const fonts: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "font") fonts.push(new URL(request.url()).pathname);
  });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  expect(fonts.length).toBeGreaterThan(0);
  for (const font of fonts) expect(font).toMatch(/roboto/i);
  expect(fonts.some((font) => /inter|poppins/i.test(font))).toBe(false);
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toMatch(/Roboto/);
  expect(await page.locator("h1").first().evaluate((h1) => getComputedStyle(h1).fontFamily)).toMatch(/Roboto/);
  const cta = page.getByRole("link", { name: "Read the report" });
  await expect(cta).toHaveCSS("background-color", AMBER);
  await expect(cta).toHaveCSS("color", NAVY);
  // Headings and figures in the CSS modules take Roboto at display sizes and weights. When their font
  // shorthand was invalid, the whole declaration dropped silently and they rendered at body weight instead.
  await page.goto("/world-cup-2026");
  expect(await page.locator("h2").first().evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/Roboto/);
  const stat = page.getByTestId("stat-lost").first();
  expect(await stat.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/Roboto/);
  expect(await stat.evaluate((el) => getComputedStyle(el).fontWeight)).toBe("700");
  expect(await page.locator("figure figcaption").first().evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/Roboto/);
  expect(await page.locator("main strong").count()).toBe(0);
  // Footer body text and legal links are Ghost White at rest, as on the main site;
  // a legal link turns amber on hover.
  await expect(page.locator(".foundation-copyright")).toHaveCSS("color", PAPER);
  const legal = page.locator(".foundation-legal-link").first();
  await expect(legal).toHaveCSS("color", PAPER);
  await legal.hover();
  await expect(legal).toHaveCSS("color", AMBER);
  await page.goto("/world-cup-2026/methods");
  expect(await page.locator("main strong").count()).toBe(0);
});

for (const path of PAGES) {
  test(`${path} has exactly one h1`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  });
}

test("only the landing page has a dark section, judged by computed background", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    const dark = await page.evaluate(
      (ink) => [...document.querySelectorAll("main *")].filter((el) => getComputedStyle(el).backgroundColor === ink).length,
      INK,
    );
    expect(dark, path).toBe(path === "/" ? 1 : 0);
  }
});

test("the h1 on every page aligns with the header's site name, and the footer logo aligns too", async ({ page }) => {
  for (const width of [375, 1280, 1536, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await page.goto(path);
      const site = await page.locator(".foundation-site-name-text").first().boundingBox();
      const heading = await page.getByRole("heading", { level: 1 }).boundingBox();
      const footer = await page.locator("footer").getByAltText("Trilemma Foundation").first().boundingBox();
      expect(site, path).not.toBeNull();
      expect(heading, path).not.toBeNull();
      expect(footer, path).not.toBeNull();
      expect(Math.abs((heading?.x ?? 0) - (site?.x ?? 0)), `${path} header at ${width}px`).toBeLessThanOrEqual(1);
      // The vendored footer centres its logo on phones and aligns it left from 640px.
      if (width >= 640) {
        expect(Math.abs((footer?.x ?? 0) - (heading?.x ?? 0)), `${path} footer logo at ${width}px`).toBeLessThanOrEqual(1);
      }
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

test("report leads with the loss and retains the edition figures", async ({ page }) => {
  await page.goto("/world-cup-2026");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(REPORT_TITLE);
  const kalshi = page.locator("section[aria-labelledby=kalshi]");
  await expect(kalshi.getByRole("heading", { level: 2 })).toHaveText("Kalshi");
  for (const [id, text] of Object.entries(stats)) await expect(kalshi.getByTestId(id)).toHaveText(text);
  await expect(kalshi.getByText("Trades that lost, before fees")).toBeVisible();
  await expect(page.getByText("All figures are after estimated fees.")).toHaveCount(0);
  const sizes = await Promise.all(Object.keys(stats).map((id) => kalshi.getByTestId(id).evaluate((el) => parseFloat(getComputedStyle(el).fontSize))));
  expect(sizes[0]).toBeGreaterThan(sizes[1]);
  expect(sizes[0]).toBeGreaterThan(sizes[2]);
  await expect(kalshi.getByText(/20 July 2026/).first()).toBeVisible();
  const money = page.locator("section[aria-labelledby=kalshi-money]");
  await expect(money).toContainText("$8.4M");
  await expect(money).toContainText("$12.2M");
  await expect(page.getByText(/What happens when people bet on sports/)).toBeVisible();
  await expect(page.locator("section[aria-labelledby=kalshi-size]")).toContainText("About $45 lost for every $100 staked");
  await expect(page.locator("section[aria-labelledby=polymarket-size]")).toContainText("About $43 lost for every $100 staked");
  await expect(page.locator("section[aria-labelledby=kalshi-size] a")).toHaveAttribute("href", "/world-cup-2026/methods#kalshi-per-100");
  await expect(page.locator("section[aria-labelledby=kalshi-price]")).toContainText("pick several winners and still lose money overall");
  await expect(page.locator("section[aria-labelledby=kalshi-price]")).toContainText("-103.3%");
  await expect(page.locator("section[aria-labelledby=kalshi-price]")).toContainText("1 to 5 cents");
});

for (const venue of ["kalshi", "polymarket"]) {
  test(`the ${venue} chart links directly to the calculation and back on mobile`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/world-cup-2026#${venue}-size`);
    const section = page.locator(`section[aria-labelledby="${venue}-size"]`);
    const link = section.getByRole("link", { name: "How we calculate the result per $100" });
    const chart = (await section.locator("figure").boundingBox())!;
    expect((await link.boundingBox())!.y).toBeGreaterThanOrEqual(chart.y + chart.height);
    await link.press("Enter");
    await expect(page).toHaveURL(`/world-cup-2026/methods#${venue}-per-100`);
    await expect(page.locator(`#${venue}-per-100`)).toBeInViewport({ ratio: 1 });
    await page.locator(`a[href="/world-cup-2026#${venue}-size"]`).filter({ hasText: "Back to" }).click();
    await expect(page.locator(`#${venue}-size`)).toBeInViewport({ ratio: 1 });
  });
}

// Each page's index, and every heading on it in reading order. The report's index lists the venues; the methods index lists every part.
const METHODS_PARTS = ["terms", "coverage", "fees", "limitations", "people", "data"];
const METHODS_ORDER = ["kalshi", ...METHODS_PARTS.map((part) => `kalshi-${part}`), "polymarket", ...METHODS_PARTS.map((part) => `polymarket-${part}`)];
for (const [path, navIds, headingIds] of [
  [
    "/world-cup-2026",
    ["venues", "kalshi", "polymarket"],
    ["venues", "kalshi", "kalshi-money", "kalshi-size", "kalshi-price", "polymarket", "polymarket-money", "polymarket-wallets", "polymarket-size", "polymarket-price"],
  ],
  ["/world-cup-2026/methods", METHODS_ORDER, METHODS_ORDER],
] as const) {
  test(`${path} index links to visible sections in reading order without JavaScript`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    try {
      await page.goto(path);
      const nav = page.getByRole("navigation", { name: "On this page" });
      await expect(nav).toBeVisible();
      const hrefs = await nav.locator('a[href^="#"]').evaluateAll((links) => links.map((link) => link.getAttribute("href")));
      expect(hrefs).toEqual(navIds.map((id) => `#${id}`));
      const headings = page.locator("main :is(h2, h3)[id]");
      expect(await headings.evaluateAll((nodes) => nodes.map((node) => node.id))).toEqual([...headingIds]);
      for (const id of navIds) {
        await nav.locator(`a[href="#${id}"]`).click();
        await expect(page).toHaveURL(new RegExp(`#${id}$`));
        await expect(page.locator(`[id="${id}"]`)).toBeVisible();
      }
    } finally {
      await context.close();
    }
  });
}

test("methods has a sticky desktop index beside one reading column", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/world-cup-2026/methods");
  const nav = page.getByRole("navigation", { name: "On this page" });
  await expect(nav).toHaveCSS("position", "sticky");
  const index = await nav.boundingBox();
  // The sections that hold a heading of their own, so a venue's section, which wraps them, is not counted.
  const sections = await page.locator("main section[aria-labelledby]:has(> h3)").all();
  expect(sections.length).toBeGreaterThanOrEqual(6);
  const boxes = await Promise.all(sections.map((section) => section.boundingBox()));
  expect(index).not.toBeNull();
  for (const box of boxes) {
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThan(index!.x + index!.width - 1);
    expect(Math.abs(box!.x - boxes[0]!.x)).toBeLessThanOrEqual(1);
  }
  for (let i = 1; i < boxes.length; i++) expect(boxes[i]!.y).toBeGreaterThanOrEqual(boxes[i - 1]!.y + boxes[i - 1]!.height - 1);
});

test("report figures have readable annotations and signed bars match their values", async ({ page }) => {
  await page.goto("/world-cup-2026");
  const figures = page.locator("section[aria-labelledby=kalshi] figure");
  await expect(figures).toHaveCount(3);
  for (const figure of await figures.all()) {
    await expect(figure.locator("figcaption")).toBeVisible();
    expect(await figure.locator("[data-chart-text]").count()).toBeGreaterThan(0);
  }
  const bars = await page.locator("figure li span[data-bar]").evaluateAll((nodes) => nodes.map((bar) => ({
    tag: bar.tagName,
    text: bar.closest("li")?.textContent ?? "",
    colour: getComputedStyle(bar).backgroundColor,
  })));
  expect(bars.length).toBeGreaterThan(0);
  for (const bar of bars) {
    expect(bar.tag).toBe("SPAN");
    const signed = bar.text.match(/[+-]\d+(?:\.\d+)?%/);
    expect(signed, bar.text).not.toBeNull();
    expect(bar.colour, bar.text).toBe(signed![0].startsWith("-") ? DANGER : SUCCESS);
  }
  expect(await countPainted(page, AMBER)).toBe(0);
});

test("each venue's report has methods and data links before and after its findings", async ({ page }) => {
  await page.goto("/world-cup-2026");
  await expect(page.locator("details")).toHaveCount(0);
  const methodsHrefs = { kalshi: "/world-cup-2026/methods#kalshi", polymarket: "/world-cup-2026/methods#polymarket" };
  for (const venue of ["kalshi", "polymarket"] as const) {
    const section = page.locator(`section[aria-labelledby=${venue}]`);
    const methods = section.getByRole("link", { name: "Methods", exact: true });
    const data = section.getByRole("link", { name: "Download the data", exact: true });
    await expect(methods).toHaveCount(2);
    await expect(data).toHaveCount(2);
    for (const link of await methods.all()) await expect(link).toHaveAttribute("href", methodsHrefs[venue]);
    if (venue === "kalshi") for (const link of await data.all()) await checkDownload(page, link, downloadFile("json"));
    const money = (await page.locator(`h3#${venue}-money`).boundingBox())!;
    const price = (await page.locator(`h3#${venue}-price`).boundingBox())!;
    for (const links of [methods, data]) {
      expect((await links.first().boundingBox())!.y).toBeLessThan(money.y);
      expect((await links.last().boundingBox())!.y).toBeGreaterThan(price.y);
    }
  }
});

test("the report title colours only the word lost, in the danger colour", async ({ page }) => {
  await page.goto("/world-cup-2026");
  await expect(page.getByRole("heading", { level: 1 }).getByText("Lost", { exact: true })).toHaveCSS("color", DANGER);
});

test("the report does not show the removed day-by-day and matches findings", async ({ page }) => {
  await page.goto("/world-cup-2026");
  await expect(page.getByText("worst day", { exact: false })).toHaveCount(0);
  await expect(page.getByText("cost traders the most")).toHaveCount(0);
});

test("at 360px the chart text keeps at least 14px and the report does not scroll sideways", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/world-cup-2026");
  const sizes = await page.locator("[data-chart-text]").evaluateAll((nodes) =>
    nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)),
  );
  expect(sizes.length).toBeGreaterThan(0);
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(14);
  await noSidewaysScroll(page);
});

test("methods defines the terms, states the fee basis and coverage, and keeps limitations", async ({ page }) => {
  await page.goto("/world-cup-2026/methods");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Methods");
  const kalshi = page.locator("section[aria-labelledby=kalshi]");
  await expect(kalshi.getByRole("heading", { level: 3, name: "How to Read the Figures" })).toBeVisible();
  await expect(kalshi.getByText("holds each contract until the outcome is settled")).toBeVisible();
  await expect(kalshi.getByText("multiply by 100")).toBeVisible();
  await expect(kalshi.getByText("The $100 represents money spread across many small trades")).toBeVisible();
  await expect(kalshi.getByText("ages, experience or personal financial circumstances")).toBeVisible();
  await expect(kalshi.locator("dt")).toContainText(["Taker", "Stake", "Settlement", "Return after fees"]);
  await expect(kalshi.getByText("The trader who accepts a posted price.")).toBeVisible();
  await expect(kalshi.getByText("The result after fees divided by the amount staked, expressed as a percentage.")).toBeVisible();
  // Low and high taker fee estimates both round to $12.2M.
  await expect(kalshi.getByText("about $12.2M")).toBeVisible();
  await expect(kalshi.getByRole("link", { name: fixture.fees.source_title })).toHaveAttribute("href", fixture.fees.source_url);
  await expect(kalshi.getByRole("link", { name: "Kalshi fee changes" })).toHaveAttribute("href", fixture.fees.fee_changes_source_url);
  await expect(kalshi.getByText("189,160", { exact: true })).toBeVisible();
  await expect(kalshi.getByText("211", { exact: true })).toBeVisible();
  await expect(kalshi.getByText("1 May 2026 to 19 July 2026", { exact: true })).toBeVisible();
  await expect(kalshi.getByText("99.94% of reported contracts")).toBeVisible();
  await expect(kalshi.getByText(fixture.limitations[0])).toBeVisible();
  await expect(kalshi.getByRole("link", { name: "loss edition schema" })).toHaveAttribute(
    "href",
    "https://github.com/TrilemmaFoundation/oddsfox/blob/main/kalshi-sports/docs/loss-edition-v1.md",
  );
});

test("methods shows the People panel with the group average and the cited notes", async ({ page }) => {
  await page.goto("/world-cup-2026/methods");
  const kalshi = page.locator("section[aria-labelledby=kalshi]");
  const people = kalshi.locator("section[aria-labelledby=kalshi-people]");
  await expect(people).toContainText("reported 1,843 traders");
  await expect(people).toContainText("loss after fees ($20.6M)");
  await expect(people.getByTestId("avg-loss-per-trader")).toHaveText("$11.2K");
  await expect(kalshi.getByText("This group average cannot tell us how many people lost money.")).toBeVisible();
  const [first, second] = fixture.external_context.notes;
  await expect(kalshi.getByRole("link", { name: first.source_title })).toHaveAttribute("href", first.source_url);
  await expect(kalshi.getByText(first.text)).toBeVisible();
  await expect(kalshi.getByRole("link", { name: second.source_title })).toHaveAttribute("href", second.source_url);
});

test("methods links the edition JSON and its digest, with a checksum command and a format link", async ({ page }) => {
  await page.goto("/world-cup-2026/methods");
  const kalshi = page.locator("section[aria-labelledby=kalshi]");
  await checkDownload(page, kalshi.getByRole("link", { name: `${EDITION_FILE}.json` }), downloadFile("json"));
  await checkDownload(page, kalshi.getByRole("link", { name: "SHA-256 digest" }), downloadFile("sha256"));
  await expect(kalshi.getByText("Run these commands in the directory containing both files.")).toBeVisible();
  await expect(kalshi.locator("pre code")).toContainText("shasum -a 256 -c");
});

test("at 360px the methods page does not scroll sideways", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/world-cup-2026/methods");
  await noSidewaysScroll(page);
  const nav = page.getByRole("navigation", { name: "On this page" });
  await expect(nav).toBeVisible();
  const boxes = await nav.locator('a[href^="#"]').evaluateAll((links) => links.map((link) => {
    const box = link.getBoundingClientRect();
    return { top: box.top, left: box.left, right: box.right };
  }));
  expect(new Set(boxes.map((box) => box.top)).size).toBeGreaterThan(1);
  for (const box of boxes) {
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(360);
  }
});

test("the header nav has no Privacy link, and /privacy is not found", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".foundation-header").getByRole("link", { name: "Privacy", exact: true })).toHaveCount(0);
  const response = await page.goto("/privacy");
  expect(response?.status()).toBe(404);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: "Page Not Found" })).toBeVisible();
  const recovery = main.getByRole("navigation", { name: "Continue reading" });
  for (const [name, href] of [["2026 World Cup report", "/world-cup-2026"], ["Methods", "/world-cup-2026/methods"], ["OddsFox home", "/"]]) {
    const link = recovery.getByRole("link", { name, exact: true });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", href);
  }
});

test("every page, including the 404, tells Safari not to make phone links", async ({ page }) => {
  for (const path of [...PAGES, "/missing"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="format-detection"]'), path).toHaveAttribute("content", "telephone=no");
  }
});

test("on a short page the footer ends at the bottom of a tall window", async ({ page }) => {
  await page.setViewportSize({ width: 1536, height: 1200 });
  await page.goto("/missing");
  const bottom = await page.locator("footer").evaluate((el) => el.getBoundingClientRect().bottom);
  expect(Math.abs(bottom - 1200)).toBeLessThanOrEqual(1);
});

for (const [pointer, hasTouch, height] of [["touch", true, 44], ["mouse", false, 32]] as const) {
  test(`the wide methods index links are ${height}px tall for a ${pointer} pointer`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch, isMobile: hasTouch });
    const page = await context.newPage();
    try {
      await page.goto("/world-cup-2026/methods");
      const link = page.getByRole("navigation", { name: "On this page" }).locator("li a").first();
      expect((await link.boundingBox())!.height).toBe(height);
    } finally {
      await context.close();
    }
  });
}

// A plain "#section" link makes a history entry without the router's state, which Back used to ignore.
for (const { from, link, hash, via, title } of [
  { from: "/world-cup-2026/methods", link: "Coverage", hash: "#kalshi-coverage", via: "2026 World Cup", title: "Methods" },
  { from: "/world-cup-2026", link: "Polymarket", hash: "#polymarket", via: "Methods", title: REPORT_TITLE },
]) {
  // Tapping twice matters: the second tap on a link replaces the entry, dropping its state again.
  for (const taps of [1, 2]) {
    test(`Back returns to ${from}${hash} after its index link is used ${taps} time(s) and another page is opened`, async ({ page }) => {
      await page.goto(from);
      const index = page.getByRole("navigation", { name: "On this page" });
      for (let i = 0; i < taps; i++) await index.getByRole("link", { name: link, exact: true }).first().click();
      await page.locator(".foundation-header").getByRole("link", { name: via, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(title);
      await page.goBack();
      await expect(page).toHaveURL(`${from}${hash}`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      await expect(page.locator(hash)).toBeInViewport();
    });
  }
}

test("Back steps between two sections of one page, then to the page before it", async ({ page }) => {
  await page.goto("/world-cup-2026");
  await page.locator(".foundation-header").getByRole("link", { name: "Methods", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Methods");
  const index = page.getByRole("navigation", { name: "On this page" });
  await index.getByRole("link", { name: "Coverage", exact: true }).first().click();
  await index.getByRole("link", { name: "Fees", exact: false }).first().click();
  await page.goBack();
  await expect(page).toHaveURL("/world-cup-2026/methods#kalshi-coverage");
  await expect(page.locator("#kalshi-coverage")).toBeInViewport();
  await page.goBack();
  await expect(page).toHaveURL("/world-cup-2026/methods");
  await page.goBack();
  await expect(page).toHaveURL("/world-cup-2026");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(REPORT_TITLE);
});

test("going back to an entry made before the scripts had run shows its page", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/*.js", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/world-cup-2026/methods", { waitUntil: "commit" });
  const index = page.getByRole("navigation", { name: "On this page" });
  await index.getByRole("link", { name: "Coverage", exact: true }).first().click();
  release();
  await page.waitForFunction(() => window.history.state?.__NA);
  await page.locator(".foundation-header").getByRole("link", { name: "2026 World Cup", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(REPORT_TITLE);
  // Two entries back, as from the browser's history menu: the first one was never given the router's state.
  await page.evaluate(() => window.history.go(-2));
  await expect(page).toHaveURL("/world-cup-2026/methods");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Methods");
});

test("an in-page link used while another page is still loading keeps its own page for Back", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  let requested = false;
  await page.route("**/*", async (route) => {
    if (route.request().headers().rsc) {
      requested = true;
      await held;
    }
    await route.continue();
  });
  await page.goto("/world-cup-2026");
  await page.waitForFunction(() => window.history.state?.__NA);
  await page.locator(".foundation-header").getByRole("link", { name: "Methods", exact: true }).click();
  await expect.poll(() => requested).toBe(true);
  await page.getByRole("navigation", { name: "On this page" }).getByRole("link", { name: "Polymarket", exact: true }).click();
  await expect(page).toHaveURL("/world-cup-2026#polymarket");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(REPORT_TITLE);
  release();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Methods");
  await page.goBack();
  await expect(page).toHaveURL("/world-cup-2026#polymarket");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(REPORT_TITLE);
  await page.goForward();
  await expect(page).toHaveURL("/world-cup-2026/methods");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Methods");
});

test("the skip link is the first tab stop and moves focus into main", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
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
    await expectNoAxeViolations(page, path);
  });
}

for (const path of PAGES) {
  test(`${path} reflows at 320px with double-sized text`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(path);
    await page.addStyleTag({ content: "html { font-size: 200% !important }" });
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.getByRole("main").evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("report stat values stay on one line at 320px with double-sized text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/world-cup-2026");
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("html")).toHaveCSS("font-size", "32px");
  const kalshi = page.locator("section[aria-labelledby=kalshi]");
  for (const [id, text] of Object.entries(stats)) {
    const value = kalshi.getByTestId(id);
    await expect(value).toHaveText(text);
    const layout = await value.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const lines = [...range.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
      const box = element.getBoundingClientRect();
      return { lines: lines.length, left: lines[0]?.left ?? -1, right: lines[0]?.right ?? Infinity, boxLeft: box.left, boxRight: box.right };
    });
    expect(layout.lines, id).toBe(1);
    expect(layout.left, id).toBeGreaterThanOrEqual(layout.boxLeft - 1);
    expect(layout.right, id).toBeLessThanOrEqual(layout.boxRight + 1);
  }
  await noSidewaysScroll(page);
});

for (const path of PAGES.slice(1)) {
  test(`${path} keeps distinct headings on mobile and desktop`, async ({ page }) => {
    await page.goto(path);
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate(() => document.fonts.ready);
      const sizes = [];
      for (const tag of ["h1", "h2", "h3"]) {
        const heading = page.locator(`main ${tag}`).first();
        await expect(heading).toHaveCSS("font-family", /Roboto/);
        await expect(heading).toHaveCSS("font-weight", "700");
        sizes.push(await heading.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)));
      }
      expect(sizes[0]).toBeGreaterThan(sizes[1]);
      expect(sizes[1]).toBeGreaterThan(sizes[2]);
      expect(sizes[2]).toBeGreaterThanOrEqual(22);
    }
  });
}

test("the entire Methods index is keyboard accessible on a short desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.goto("/world-cup-2026/methods");
  const nav = page.getByRole("navigation", { name: "On this page" });
  const links = nav.getByRole("link");
  await links.first().focus();
  for (let i = 1; i < await links.count(); i++) await page.keyboard.press("Tab");
  await expect(links.last()).toBeFocused();
  await expect(links.last()).toBeInViewport({ ratio: 1 });
  expect(await nav.evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(480);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#polymarket-data$/);
});

for (const path of PAGES.slice(1)) {
  test(`${path} keeps venue names intact at 200% text on a narrow phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(path);
    await page.addStyleTag({ content: "html { font-size: 200% !important }" });
    await page.evaluate(() => document.fonts.ready);
    const venue = page.getByRole("heading", { name: "Polymarket", exact: true });
    const lines = await venue.evaluate((el) => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
    expect(lines).toBeLessThan(1.1);
    const sizes = await page.locator("main h1, main #polymarket, main h3").evaluateAll((els) =>
      els.map((el) => ({ level: el.tagName, size: parseFloat(getComputedStyle(el).fontSize) })),
    );
    const venueSize = sizes.find((heading) => heading.level === "H2")!.size;
    expect(sizes[0].size).toBeGreaterThan(venueSize);
    expect(sizes.filter((heading) => heading.level === "H3").every((heading) => heading.size < venueSize)).toBe(true);
  });
}

test("mobile menu restores focus and missing pages offer a working way home", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const response = await page.goto("/missing");
  expect(response?.status()).toBe(404);
  const menu = page.getByRole("button", { name: "Open Menu" });
  await menu.press("Enter");
  await expect(page.getByRole("button", { name: "Close Menu" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await page.getByRole("link", { name: "OddsFox home" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("link", { name: "Read the report", exact: true })).toBeVisible();
});

test("printing hides the site chrome and flattens the dark hero to black on white", async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  await page.goto("/");
  await expect(page.locator(".foundation-header")).toBeHidden();
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeHidden();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("color", "rgb(0, 0, 0)");
  await expect(page.locator(".foundation-copyright")).toHaveCSS("color", "rgb(0, 0, 0)");
  await expect(page.locator(".foundation-footer img")).toBeHidden();
  await expect(page.locator(".foundation-social")).toBeHidden();
  await page.goto("/world-cup-2026/methods");
  await expect(page.getByRole("navigation", { name: "On this page" }).first()).toBeHidden();
});
