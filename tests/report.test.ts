import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import Home from "../src/app/page";
import WorldCupReport from "../src/app/world-cup-2026/page";
import Methods from "../src/app/world-cup-2026/methods/page";
import PolymarketReport from "../src/app/world-cup-2026/polymarket/page";
import PolymarketMethods from "../src/app/world-cup-2026/polymarket/methods/page";
import * as editions from "../src/lib/editions";

const fixture = editions.currentEdition(editions.WORLD_CUP_2026, join(process.cwd(), "tests/fixtures/editions-stats"))!;
const both = join(process.cwd(), "tests/fixtures/editions");
const polymarket = editions.currentEdition(editions.WORLD_CUP_2026_POLYMARKET, both)!;

// Serves one Kalshi edition and, unless given, no Polymarket edition.
function serve(kalshi: editions.Edition | null, other: editions.Edition | null = null) {
  vi.spyOn(editions, "currentEdition").mockImplementation((id) => (id === editions.WORLD_CUP_2026 ? kalshi : other));
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

it("links both published pages to the verified edition bytes and matching digest", () => {
  vi.stubEnv("ODDSFOX_EDITIONS_DIR", undefined);
  const edition = editions.currentEdition(editions.WORLD_CUP_2026);
  const report = renderToStaticMarkup(WorldCupReport());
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
  const report = renderToStaticMarkup(WorldCupReport());
  const methods = renderToStaticMarkup(Methods());
  expect(report).toContain("First edition pending");
  expect(methods).toContain('href="#terms"');
  expect(methods).not.toContain('href="#coverage"');
  expect(report + methods).not.toMatch(/<figure|<table|\/data\/editions\//);
});

it.each([[0, "Broke even"], [500, "Gained"]] as const)("handles a net result of %d without a loss split", (net, description) => {
  const edition = structuredClone(fixture);
  edition.summary.taker_pnl_after_fees_high = net;
  edition.summary.taker_pnl = net + edition.summary.taker_fees_low;
  serve(edition);
  const report = renderToStaticMarkup(WorldCupReport());
  expect(report).toContain(description + " after estimated fees");
  expect(report).not.toContain("Where the money went");
  expect(report).not.toContain("Taker losses after estimated fees");
});

it("removes chart and evidence links alongside empty sections", () => {
  const edition = structuredClone(fixture);
  edition.segments.size_bucket = [];
  edition.segments.price_bucket.forEach((row) => { row.taker_cost = 0; });
  edition.size_stats!.rows = [];
  serve(edition);
  const pages = renderToStaticMarkup(WorldCupReport()) + renderToStaticMarkup(Methods());
  expect(pages).not.toMatch(/(#|id=")(size|price|size-stats|trade-size)"/);
});

it("keeps the observations but drops the group interpretation when there are too few events", () => {
  const edition = structuredClone(fixture);
  const top = edition.size_stats!.rows.at(-1)!;
  top.over_clusters = top.clusters = 29;
  serve(edition);
  const report = renderToStaticMarkup(WorldCupReport());
  expect(report).toContain("Too few events");
  expect(report).toContain("Individual trade sizes");
  expect(report).not.toMatch(/retail|whales|statistically clear/i);
});

it("renders the Polymarket report and methods from venue copy, with the wallet count and its caveat", () => {
  vi.stubEnv("ODDSFOX_EDITIONS_DIR", both);
  const report = renderToStaticMarkup(PolymarketReport());
  const methods = renderToStaticMarkup(PolymarketMethods());
  expect(report).toContain("money on Polymarket&#x27;s 2026 World Cup markets");
  expect(report).toContain("<strong>31,337 of 48,210</strong> taker wallets (65%) lost on their taker trades.");
  expect(report).toContain("A wallet is not a person");
  expect(report).toContain("Only taker trades held to settlement are counted");
  expect(report).toContain("Lost after fees");
  expect(report).toContain("calculated from fee rates measured on chain</a>.");
  expect(methods).toContain("How fees are calculated");
  expect(methods).toContain("<code>sports_fees_v3</code>: fee rate 0.05, exponent 2, 61 markets");
  expect(methods).toContain("measured the rates charged during the tournament from on-chain trade receipts");
  // The fixture's fee bounds differ by a few hundred dollars, which is one figure at display precision.
  expect(methods).toContain("carries a low and a high fee. Total taker fees are about $12.2M. The report uses the lower figure.");
  expect(methods).toContain("that extra fee was 4.12% of total on-chain taker fees");
  expect(methods).toContain("never wallet addresses");
  expect(methods).toContain('href="/world-cup-2026/polymarket"');
  // Fees are computed, so nothing calls them an estimate, and no sentence names the other venue.
  expect(report + methods).not.toMatch(/Kalshi|estimated fees|fee range|\bpeople lost\b/);
  expect(report).not.toMatch(/traders? lost|users? lost/i);
});

it("shows one Polymarket fee figure when the bounds are equal and a range when they differ at display precision", () => {
  const withFees = (high: number) => {
    const edition = structuredClone(polymarket);
    edition.summary.taker_fees_high = high;
    serve(fixture, edition);
    return [renderToStaticMarkup(PolymarketReport()), renderToStaticMarkup(PolymarketMethods())];
  };
  const low = polymarket.summary.taker_fees_low;
  const [oneReport, oneMethods] = withFees(low);
  expect(oneMethods).toContain("Total taker fees are $12.2M.");
  expect(oneReport + oneMethods).not.toMatch(/fee range|lower figure|a trade inside a window/);
  const [wideReport, wideMethods] = withFees(low + 400_000);
  expect(wideMethods).toContain("Total taker fees are $12.2M to $12.6M. The report uses the lower figure.");
  expect(wideReport).toContain("We use the lower end of the fee range.");
});

it("compares the venues side by side only when both have an edition, and never sums them", () => {
  vi.stubEnv("ODDSFOX_EDITIONS_DIR", both);
  const report = renderToStaticMarkup(WorldCupReport());
  expect(report).toContain("They differ in users, fee models and market lists");
  // Rows in order: contracts, staked, result after fees, return on stake, fees. Kalshi first.
  const cells = [...report.matchAll(/data-testid="compare-(kalshi|polymarket)">([^<]*)</g)].map((m) => m[2]);
  expect(cells).toEqual(["756,973,481", "1,513,946,962", "$363.7M", "$727.4M", "-$20.6M", "-$28.9M", "-5.7%", "-4%", "$12.2M", "$12.2M"]);
  // $20.6M + $28.9M: no combined figure anywhere on the report or the landing page.
  expect(report + renderToStaticMarkup(Home())).not.toMatch(/\$49(\.5)?M|\$50M|\$1\.1B/);
  expect(renderToStaticMarkup(Home())).toContain('href="/world-cup-2026/polymarket"');

  serve(fixture);
  const alone = renderToStaticMarkup(WorldCupReport());
  expect(alone).not.toMatch(/Polymarket|id="venues"|#venues/);
  expect(renderToStaticMarkup(Home())).not.toContain("Polymarket");
  expect(renderToStaticMarkup(PolymarketReport())).toContain("First edition pending");
});

it("stops when a venue's catalogue key holds the other venue's edition", () => {
  serve(fixture, fixture);
  expect(() => WorldCupReport()).toThrow(/its venue is kalshi/);
  serve(polymarket);
  expect(() => WorldCupReport()).toThrow(/its venue is polymarket/);
});
