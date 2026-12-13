import { describe, expect, it } from "vitest";
import type { Edition } from "../src/lib/editions";
import { certaintyNote, estimate, formatCorrelation, formatPoints, headlineCutoff, institutionsBeatRetail, retailInstitutionBars, sizeStatRows, statsTitle } from "../src/lib/size-stats";

type Stats = NonNullable<Edition["size_stats"]>;

// gap is [gap, its standard error] against the smaller sizes; the smallest size has none.
function row(bucket: string, sort: number, ret: number, se: number | null, gap: [number, number] | null = null): Stats["rows"][number] {
  return {
    bucket, label: bucket, sort, clusters: 50, return: ret, std_error: se, price_mix_return: -0.02,
    over_clusters: 60, over_return: ret, over_std_error: se,
    under_return: gap ? -0.07 : null, gap: gap ? gap[0] : null, gap_std_error: gap ? gap[1] : null,
  };
}

function stats(rows: Stats["rows"]): Stats {
  return { clusters: 100, correlations: { bucket_rank: 1, trade_size_return: 0.03, trade_size_win: 0.2 }, rows };
}

describe("estimate", () => {
  it("puts the 95% interval at 1.96 standard errors either side", () => {
    const e = estimate(30, 0.05, 0.01);
    expect(e.low).toBeCloseTo(0.0304);
    expect(e.high).toBeCloseTo(0.0696);
    expect(e.clear).toBe(true);
  });

  it("is not clear when the interval contains zero, or when there is no standard error", () => {
    expect(estimate(30, 0.05, 0.05).clear).toBe(false);
    expect(estimate(1, 0.05, null)).toEqual({ clusters: 1, rate: 0.05, low: null, high: null, clear: false });
  });

  it("gives no interval below 30 events, where the normal interval is too narrow", () => {
    expect(estimate(29, -0.18, 0.03)).toEqual({ clusters: 29, rate: -0.18, low: null, high: null, clear: false });
  });
});

describe("sizeStatRows", () => {
  it("orders by sort and gives the return over what the prices paid would explain", () => {
    const rows = sizeStatRows(stats([row("big", 1, 0.08, 0.09), row("small", 0, -0.18, 0.03)]));
    expect(rows.map((r) => r.bucket)).toEqual(["small", "big"]);
    expect(rows[1].excess).toBeCloseTo(0.1);
  });
});

describe("statsTitle and headlineCutoff", () => {
  const small = row("Under $10", 0, -0.18, 0.03);
  const mid = { ...row("mid", 1, 0.03, 0.02, [0.1215, 0.0487]), label: "$25,000 to $50,000" };
  const top = { ...row("top", 2, 0.08, 0.09, [0.15, 0.09]), label: "$100,000 and over" };

  it("states the gap at the smallest size from which every size came out ahead, when it is clear of zero", () => {
    const rows = sizeStatRows(stats([small, mid, top]));
    expect(headlineCutoff(rows)?.label).toBe("$25,000 and over");
    expect(statsTitle(rows)).toBe("Trades of $25,000 and over beat smaller trades by 12.2 points");
  });

  it("draws retail under the cutoff and institutions at or over it, or nothing without a cutoff", () => {
    const bars = retailInstitutionBars(stats([small, mid, top]));
    expect(bars?.map((b) => `${b.label}: ${b.detail}`)).toEqual([
      "Retail: Trades under $25,000 lost money on average",
      "Institutions: Trades of $25,000 and over made money on average",
    ]);
    expect(bars?.[0].rate).toBeCloseTo(-0.07);
    expect(bars?.[1].rate).toBeCloseTo(0.03);
    expect(retailInstitutionBars(stats([small]))).toBeNull();
    expect(retailInstitutionBars(undefined)).toBeNull();
  });

  it("does not repeat 'and over' or 'and up' for the top size", () => {
    const clearTop = { ...top, gap_std_error: 0.02 };
    expect(headlineCutoff(sizeStatRows(stats([small, clearTop])))?.label).toBe("$100,000 and over");
    expect(headlineCutoff(sizeStatRows(stats([small, { ...clearTop, label: "$10k and up" }])))?.label).toBe("$10k and over");
  });

  const NEUTRAL = "Return by trade size, with margins of error";

  it("has no cutoff, bars or claim when the gap is not clear of zero, is negative, or rests on too few events", () => {
    for (const unclear of [top, { ...top, gap: -0.15, gap_std_error: 0.02 }, { ...top, gap_std_error: 0.02, over_clusters: 29 }]) {
      const block = stats([small, unclear]);
      expect(headlineCutoff(sizeStatRows(block))).toBeNull();
      expect(retailInstitutionBars(block)).toBeNull();
      expect(institutionsBeatRetail(block)).toBe(false);
      expect(statsTitle(sizeStatRows(block))).toBe(NEUTRAL);
    }
    expect(institutionsBeatRetail(stats([small, mid, top]))).toBe(true);
    expect(institutionsBeatRetail(undefined)).toBe(false);
  });

  it("stays neutral when the sizes that came out ahead are not all the largest, or there is one size", () => {
    const split = sizeStatRows(stats([small, mid, { ...top, return: -0.01 }]));
    expect(headlineCutoff(split)).toBeNull();
    expect(statsTitle(split)).toBe(NEUTRAL);
    expect(statsTitle(sizeStatRows(stats([small])))).toBe(NEUTRAL);
  });
});

describe("certaintyNote", () => {
  it("says the gains are not clear when every loss is and no gain is, wherever the gain sits", () => {
    expect(certaintyNote(sizeStatRows(stats([row("small", 0, -0.18, 0.03), row("big", 1, 0.08, 0.09)])))).toMatch(/gains are not/);
    expect(certaintyNote(sizeStatRows(stats([row("small", 0, 0.02, 0.05), row("big", 1, -0.1, 0.02)])))).toMatch(/gains are not/);
  });

  it("says both are clear when they are, and nothing for a mixed picture", () => {
    expect(certaintyNote(sizeStatRows(stats([row("small", 0, -0.18, 0.03), row("big", 1, 0.08, 0.01)])))).toMatch(/both the losses and the gains/);
    expect(certaintyNote(sizeStatRows(stats([row("a", 0, -0.18, 0.03), row("b", 1, 0.08, 0.01), row("c", 2, 0.08, 0.09)])))).toBeNull();
    expect(certaintyNote(sizeStatRows(stats([row("a", 0, -0.18, 0.03)])))).toBeNull();
  });

  it("says nothing when a size has too few events for an interval", () => {
    const few = { ...row("big", 1, 0.08, 0.09), clusters: 20 };
    expect(certaintyNote(sizeStatRows(stats([row("small", 0, -0.18, 0.03), few])))).toBeNull();
  });
});

describe("formatPoints", () => {
  it("shows a difference of returns in signed percentage points", () => {
    expect(formatPoints(0.1215)).toBe("+12.2 pts");
    expect(formatPoints(-0.005)).toBe("-0.5 pts");
  });
});

describe("formatCorrelation", () => {
  it("shows a sign and two decimals, and words for a missing value", () => {
    expect(formatCorrelation(0.2146)).toBe("+0.21");
    expect(formatCorrelation(-1)).toBe("-1.00");
    expect(formatCorrelation(null)).toBe("not available");
  });
});
