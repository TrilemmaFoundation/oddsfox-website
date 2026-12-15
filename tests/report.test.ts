import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import Home from "../src/app/page";
import { Bars } from "../src/components/charts";
import Report, { generateMetadata as reportMetadata } from "../src/app/world-cup-2026/page";
import Methods, { generateMetadata as methodsMetadata } from "../src/app/world-cup-2026/methods/page";
import * as editions from "../src/lib/editions";

const fixture = editions.currentEdition(editions.WORLD_CUP_2026, join(process.cwd(), "tests/fixtures/editions-stats"))!;
const both = join(process.cwd(), "tests/fixtures/editions");
const polymarket = editions.currentEdition(editions.WORLD_CUP_2026_POLYMARKET, both)!;

// Serves one Kalshi edition and, unless given, no Polymarket edition.
function serve(kalshi: editions.Edition | null, other: editions.Edition | null = null) {
  vi.spyOn(editions, "currentEdition").mockImplementation((id) => (id === editions.WORLD_CUP_2026 ? kalshi : other));
}

// The Polymarket section is the last on both shared pages, so the copy from its heading on is the Polymarket copy.
const fromPolymarket = (html: string) => html.slice(html.indexOf('aria-labelledby="polymarket"'));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

it("names only venues with editions in the report and methods descriptions", () => {
  serve(null, polymarket);
  expect(reportMetadata().description).toContain("Polymarket’s");
  expect(reportMetadata().description).not.toContain("Kalshi");
  expect(methodsMetadata().description).toContain("on Polymarket for the 2026 World Cup");
  expect(methodsMetadata().description).not.toContain("Kalshi");
  serve(null, null);
  expect(reportMetadata().description).not.toMatch(/Kalshi|Polymarket|fees affected/);
  expect(methodsMetadata().description).not.toMatch(/on Kalshi|on Polymarket/);
  expect(methodsMetadata().description).not.toMatch(/estimates the impact of fees|compares trade sizes/);
  serve(fixture, null);
  expect(reportMetadata().description).toContain("Kalshi’s");
  expect(reportMetadata().description).not.toContain("Polymarket");
  expect(methodsMetadata().description).toContain("on Kalshi for the 2026 World Cup");
  const noStats = { ...fixture, size_stats: undefined } as typeof fixture;
  serve(noStats, null);
  expect(methodsMetadata().description).toContain("estimates the impact of fees");
  expect(methodsMetadata().description).not.toContain("compares trade sizes");
  serve(fixture, polymarket);
  expect(reportMetadata().description).toContain("Kalshi’s and Polymarket’s");
  expect(methodsMetadata().description).toContain("on Kalshi and Polymarket for the 2026 World Cup");
});

it("links both published pages to the verified edition bytes and matching digest", () => {
  vi.stubEnv("ODDSFOX_EDITIONS_DIR", undefined);
  const edition = editions.currentEdition(editions.WORLD_CUP_2026);
  const report = renderToStaticMarkup(Report());
  const methods = renderToStaticMarkup(Methods());
  if (!edition) {
    expect(report + methods).not.toContain("/data/editions/");
    return;
  }
  const base = `/data/editions/${edition.competition.id}/${edition.edition_id}`;
  for (const page of [report, methods]) expect(page).toContain(`href="${base}.json"`);
  expect(methods).toContain(`href="${base}.sha256"`);
  const file = join(process.cwd(), "public", base);
  const bytes = readFileSync(`${file}.json`);
  expect(JSON.parse(bytes.toString("utf8"))).toEqual(edition);
  expect(readFileSync(`${file}.sha256`, "utf8")).toBe(createHash("sha256").update(bytes).digest("hex") + "\n");
});

it("keeps download bytes specific to the selected fixture when edition IDs coincide", () => {
  for (const name of ["editions", "editions-stats"]) {
    const dir = join(process.cwd(), "tests/fixtures", name);
    vi.stubEnv("ODDSFOX_EDITIONS_DIR", dir);
    const edition = editions.currentEdition(editions.WORLD_CUP_2026)!;
    for (const extension of ["json", "sha256"] as const) {
      const { href, download } = editions.editionDownload(edition, extension);
      expect(download).toBe(`${edition.edition_id}.${extension}`);
      expect(href.split(",")[1]).toBe(readFileSync(join(dir, edition.competition.id, download), "base64"));
    }
  }
});

it("offers the glossary but no data links or unavailable sections before publication", () => {
  vi.spyOn(editions, "currentEdition").mockReturnValue(null);
  const report = renderToStaticMarkup(Report());
  const methods = renderToStaticMarkup(Methods());
  expect(report).toContain("First edition pending");
  const home = renderToStaticMarkup(Home());
  expect(home).toContain("First edition pending");
  expect(home).not.toContain("Read the report");
  expect(methods).toContain('href="#kalshi-terms"');
  expect(methods).not.toContain('href="#kalshi-coverage"');
  expect(report + methods).not.toMatch(/<figure|<table|\/data\/editions\//);
  // Without an edition, Polymarket has no section and no links to one.
  expect(report + methods).not.toMatch(/id="polymarket"|#polymarket/);
});

it.each([[0, "Broke even"], [500, "Gained"]] as const)("handles a net result of %d without a loss split", (net, description) => {
  const edition = structuredClone(fixture);
  edition.summary.taker_pnl_after_fees_high = net;
  edition.summary.taker_pnl = net + edition.summary.taker_fees_low;
  serve(edition);
  const report = renderToStaticMarkup(Report());
  const home = renderToStaticMarkup(Home());
  expect(home).toContain(net === 0 ? "Takers broke even" : ">gained<");
  expect(home).toContain("After fees. We measure results");
  if (net === 0) expect(home).not.toMatch(/>gained<|>lost</);
  expect(report).toContain(description + " after estimated fees");
  expect(report).not.toContain("Where the Money Went");
  expect(report).not.toContain("Fees Turned a Profit into a Loss");
  expect(report).not.toContain("Taker losses after estimated fees");
});

it("says takers broke even on the landing page when the net result is zero", () => {
  const edition = structuredClone(fixture);
  edition.summary.taker_pnl_after_fees_high = 0;
  edition.summary.taker_pnl = edition.summary.taker_fees_low;
  serve(edition);
  const home = renderToStaticMarkup(Home());
  expect(home).toContain("Takers broke even");
  expect(home).not.toContain(">gained<");
  expect(home).not.toContain("$0");
});

it("keeps a 1px minimum on nonzero landing bars but not on zero bars", () => {
  const rows = [
    { key: "tiny", label: "Tiny gain", value: 0.001, text: "+0.1%" },
    { key: "zero", label: "Zero", value: 0, text: "0%" },
  ];
  const html = renderToStaticMarkup(Bars({ tone: "dark", rows }));
  expect(html.match(/min-width:1px/g)).toHaveLength(1);
});

it("gives empty source titles fallback link text on Methods", () => {
  const edition = structuredClone(fixture);
  edition.fees.source_title = "";
  if (edition.external_context.notes[0]) edition.external_context.notes[0].source_title = "";
  serve(edition);
  const html = renderToStaticMarkup(Methods());
  expect(html).not.toMatch(/<a href="[^"]*"><\/a>/);
  expect(html).toContain("The cited source");
});

it("removes chart and evidence links alongside empty sections", () => {
  const edition = structuredClone(fixture);
  edition.segments.size_bucket = [];
  edition.segments.price_bucket.forEach((row) => { row.taker_cost = 0; });
  edition.size_stats!.rows = [];
  serve(edition);
  const pages = renderToStaticMarkup(Report()) + renderToStaticMarkup(Methods());
  expect(pages).not.toMatch(/(#|id=")(kalshi-|polymarket-)?(size|price|size-stats|trade-size)"/);
});

it("keeps the observations but drops the group interpretation when there are too few events", () => {
  const edition = structuredClone(fixture);
  const top = edition.size_stats!.rows.at(-1)!;
  top.over_clusters = top.clusters = 29;
  serve(edition);
  const report = renderToStaticMarkup(Report());
  expect(report).toContain("Too few events");
  expect(report).toContain("Individual trade sizes");
  expect(report).not.toMatch(/retail|whales|statistically clear/i);
});

it("renders the Polymarket section and methods from venue copy, with the wallet count and its caveat", () => {
  vi.stubEnv("ODDSFOX_EDITIONS_DIR", both);
  const report = renderToStaticMarkup(Report());
  const methods = renderToStaticMarkup(Methods());
  expect(report).toContain('<h2 id="polymarket">Polymarket</h2>');
  expect(report).toContain("31,337 of 48,210 taker wallets (65%) lost on their taker trades.");
  expect(report).toContain("A wallet is not a person");
  expect(report).toContain("Only taker trades held to settlement are counted");
  expect(report).toContain("Lost after fees");
  expect(report).toContain("calculated from fee rates measured on chain</a>.");
  expect(report).toContain('href="/world-cup-2026/methods#polymarket-fees"');
  expect(report).toContain('href="/world-cup-2026/methods#polymarket-people"');
  expect(methods).toContain("How Fees Are Calculated");
  expect(methods).toContain("<code>sports_fees_v3</code>: fee rate 0.05, exponent 2, 61 markets");
  expect(methods).toContain("measured the rates charged during the tournament from on-chain trade receipts");
  // The fixture's fee bounds differ by a few hundred dollars, which is one figure at display precision.
  expect(methods).toContain("carries a low and a high fee. Total taker fees are about $12.2M. The report uses the lower figure.");
  expect(methods).toContain("that extra fee was 4.12% of total on-chain taker fees");
  expect(methods).toContain("never wallet addresses");
  expect(methods).toContain('href="/world-cup-2026#polymarket"');
  // Fees are computed, so nothing calls them an estimate, and no sentence in the Polymarket section names the other venue.
  expect(fromPolymarket(report) + fromPolymarket(methods)).not.toMatch(/Kalshi|estimated fees|fee range|\bpeople lost\b/);
  expect(fromPolymarket(report)).not.toMatch(/traders? lost|users? lost/i);
});

it("explains a fee reversal using this edition’s figures only when takers start ahead and finish behind", () => {
  const other = structuredClone(polymarket);
  Object.assign(other.summary, { taker_pnl: 14_841_337.85, taker_fees_low: 34_147_743.18, taker_fees_high: 34_559_045.70, taker_pnl_after_fees_high: -19_306_405.33 });
  serve(fixture, other);
  const report = renderToStaticMarkup(Report());
  expect(report.match(/Fees Turned a Profit into a Loss/g)).toHaveLength(1);
  expect(fromPolymarket(report)).toContain("Before fees, Polymarket takers were ahead by $14.8M. After $34.1M in fees, they were down $19.3M.");
  other.summary.taker_pnl = 0;
  other.summary.taker_pnl_after_fees_high = -other.summary.taker_fees_low;
  expect(renderToStaticMarkup(Report())).not.toContain("Fees Turned a Profit into a Loss");
});

it("shows one Polymarket fee figure when the bounds are equal and a range when they differ at display precision", () => {
  const withFees = (high: number) => {
    const edition = structuredClone(polymarket);
    edition.summary.taker_fees_high = high;
    serve(fixture, edition);
    return [fromPolymarket(renderToStaticMarkup(Report())), fromPolymarket(renderToStaticMarkup(Methods()))];
  };
  const low = polymarket.summary.taker_fees_low;
  const [oneReport, oneMethods] = withFees(low);
  expect(oneMethods).toContain("Total taker fees are $12.2M.");
  expect(oneReport + oneMethods).not.toMatch(/fee range|lower figure|a trade inside a window/);
  const [wideReport, wideMethods] = withFees(low + 400_000);
  expect(wideMethods).toContain("Total taker fees are $12.2M to $12.6M. The report uses the lower figure.");
  expect(wideReport).toContain("We use the lower end of the fee range.");
});

it("compares the venues side by side only when both have an edition, and sums them only in the landing hero", () => {
  vi.stubEnv("ODDSFOX_EDITIONS_DIR", both);
  const report = renderToStaticMarkup(Report());
  expect(report).toContain("The platforms differ in users, markets and fees");
  expect(report).toContain("The homepage adds up the results after fees");
  const methods = renderToStaticMarkup(Methods());
  expect(methods).toContain("lower end of each platform’s fee range");
  expect(methods).toContain("divide the combined result after fees by the combined amount staked");
  // Rows in order: contracts, staked, result after fees, return on stake, fees. Kalshi first.
  const cells = [...report.matchAll(/data-testid="compare-(kalshi|polymarket)">([^<]*)</g)].map((m) => m[2]);
  expect(cells).toEqual(["756,973,481", "1,513,946,962", "$363.7M", "$727.4M", "-$20.6M", "-$28.9M", "-5.7%", "-4%", "$12.2M", "$12.2M"]);
  // $20.6M + $28.9M: the report shows no combined figure. Only the landing hero adds the venues.
  expect(report).not.toMatch(/\$49(\.5)?M|\$50M|\$1\.1B/);
  const home = renderToStaticMarkup(Home());
  expect(home).toContain(">$49M<");
  expect(home).toContain("on 2026 World Cup prediction markets");
  expect(home).toContain("Kalshi and Polymarket combined, after fees");

  serve(fixture);
  const alone = renderToStaticMarkup(Report());
  expect(renderToStaticMarkup(Methods())).not.toContain('id="combined"');
  expect(alone).not.toMatch(/Polymarket|id="venues"|#venues|id="polymarket"/);
  expect(renderToStaticMarkup(Home())).not.toContain("Polymarket");
});

it.each([[500, "+$500"], [0, "$0"]] as const)("labels a venue result of %d alongside a loss", (net, label) => {
  const other = structuredClone(polymarket);
  other.summary.taker_pnl_after_fees_high = net;
  other.summary.taker_pnl = net + other.summary.taker_fees_low;
  serve(editions.currentEdition(editions.WORLD_CUP_2026, both), other);
  const report = renderToStaticMarkup(Report());
  const chart = report.slice(report.indexOf('id="venues"'), report.indexOf("<table"));
  expect(chart).toContain(">-$20.6M</span>");
  expect(chart).toContain(`>${label}</span>`);
});

it("keeps the combined headline but omits the chart when venue size ranges differ", () => {
  const other = structuredClone(polymarket);
  other.segments.size_bucket[0].bucket = "different-range";
  const kalshi = editions.currentEdition(editions.WORLD_CUP_2026, both)!;
  serve(kalshi, other);
  const home = renderToStaticMarkup(Home());
  expect(home).toContain(">$49M<");
  expect(home).not.toContain("<figure");
  expect(home).not.toContain("for every $100 staked");
});

it("keeps every id unique on the shared pages, with both venues present", () => {
  vi.stubEnv("ODDSFOX_EDITIONS_DIR", both);
  const pages = [[renderToStaticMarkup(Report()), "kalshi-money"], [renderToStaticMarkup(Methods()), "kalshi-terms"]] as const;
  for (const [html, part] of pages) {
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(expect.arrayContaining(["kalshi", "polymarket", part, part.replace("kalshi", "polymarket")]));
  }
});

it("stops when a venue's catalogue key holds the other venue's edition", () => {
  serve(fixture, fixture);
  expect(() => Report()).toThrow(/its venue is kalshi/);
  serve(polymarket);
  expect(() => Report()).toThrow(/its venue is polymarket/);
});
