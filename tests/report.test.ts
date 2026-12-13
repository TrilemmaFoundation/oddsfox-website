import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import WorldCupReport from "../src/app/world-cup-2026/page";
import Methods from "../src/app/world-cup-2026/methods/page";
import * as editions from "../src/lib/editions";

const fixture = editions.currentEdition(editions.WORLD_CUP_2026, join(process.cwd(), "tests/fixtures/editions-stats"))!;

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
  vi.spyOn(editions, "currentEdition").mockReturnValue(edition);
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
  vi.spyOn(editions, "currentEdition").mockReturnValue(edition);
  const pages = renderToStaticMarkup(WorldCupReport()) + renderToStaticMarkup(Methods());
  expect(pages).not.toMatch(/(#|id=")(size|price|size-stats|trade-size)"/);
});

it("keeps the observations but drops the group interpretation when there are too few events", () => {
  const edition = structuredClone(fixture);
  const top = edition.size_stats!.rows.at(-1)!;
  top.over_clusters = top.clusters = 29;
  vi.spyOn(editions, "currentEdition").mockReturnValue(edition);
  const report = renderToStaticMarkup(WorldCupReport());
  expect(report).toContain("Too few events");
  expect(report).toContain("Individual trade sizes");
  expect(report).not.toMatch(/retail|institutions|statistically clear/i);
});
