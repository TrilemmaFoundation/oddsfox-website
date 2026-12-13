import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { currentEdition, type Edition, type Segment, WORLD_CUP_2026 } from "../src/lib/editions";
import { afterFeesResult, moneySplitFinding, priceFinding, sizeFinding } from "../src/lib/findings";
import { drawnRows, returnAfterFees } from "../src/lib/returns";

// Only the fields the helpers read; the rest of a Segment does not affect them.
function segment(bucket: string, label: string, sort: number, cost: number, netAfterFees: number): Segment {
  return { bucket, label, sort, trades: 10, taker_cost: cost, taker_pnl_after_fees_high: netAfterFees } as Segment;
}

describe("returnAfterFees and drawnRows", () => {
  it("divides the result after fees by what was staked, and is null when nothing was staked", () => {
    expect(returnAfterFees({ taker_cost: 200, taker_pnl_after_fees_high: -50 })).toBeCloseTo(-0.25);
    expect(returnAfterFees({ taker_cost: 0, taker_pnl_after_fees_high: -50 })).toBeNull();
  });

  it("keeps dimension order and leaves out a zero-stake row, so only drawn rows remain", () => {
    const rows = drawnRows([segment("b", "B", 1, 100, -5), segment("a", "A", 0, 100, -5), segment("c", "C", 2, 0, -5)]);
    expect(rows.map((r) => r.bucket)).toEqual(["a", "b"]);
    expect(rows.map((r) => r.rate)).toEqual([-0.05, -0.05]);
  });
});

describe("afterFeesResult", () => {
  it("reports a loss with a positive amount, or a gain with its amount", () => {
    expect(afterFeesResult({ taker_pnl_after_fees_high: -20 } as Edition["summary"])).toEqual({ lost: true, amount: 20 });
    expect(afterFeesResult({ taker_pnl_after_fees_high: 7 } as Edition["summary"])).toEqual({ lost: false, amount: 7 });
  });
});

describe("moneySplitFinding", () => {
  it("splits the after-fee loss into the other side's gross loss and the taker fees, to one decimal", () => {
    const { parts, title } = moneySplitFinding({
      taker_pnl: -209_430_331.2,
      taker_fees_low: 130_531_756.29,
      taker_pnl_after_fees_high: -339_962_087.5,
    } as Edition["summary"], "kalshi");
    // The stored figures round to the cent, so the parts agree with the total to within a cent.
    expect((parts?.otherSide ?? 0) + (parts?.fees ?? 0)).toBeCloseTo(339_962_087.5, 1);
    expect(title).toBe("$209.4M went to the other side of the trade, $130.5M to Kalshi in fees");
  });

  it("gives no split when takers did not lose money after fees", () => {
    const { parts, title } = moneySplitFinding({ taker_pnl: 100, taker_fees_low: 10, taker_pnl_after_fees_high: 90 } as Edition["summary"], "kalshi");
    expect(parts).toBeNull();
    expect(title).toBe("Takers did not lose money after fees");
  });

  it("gives no split when takers gained before fees and lost after them", () => {
    const { parts, title } = moneySplitFinding({ taker_pnl: 5, taker_fees_low: 10, taker_pnl_after_fees_high: -5 } as Edition["summary"], "kalshi");
    expect(parts).toBeNull();
    expect(title).toBe("Takers gained before fees and lost after them");
  });

  it("explains a single source of loss without drawing an empty second segment", () => {
    const feesOnly = moneySplitFinding({ taker_pnl: 0, taker_fees_low: 10, taker_pnl_after_fees_high: -10 } as Edition["summary"], "kalshi");
    expect(feesOnly.parts).toBeNull();
    expect(feesOnly.title).toContain("broke even before fees");
    const noFees = moneySplitFinding({ taker_pnl: -10, taker_fees_low: 0, taker_pnl_after_fees_high: -10 } as Edition["summary"], "kalshi");
    expect(noFees.parts).toBeNull();
    expect(noFees.title).toContain("Estimated fees were zero");
  });

  it("names the venue and calls Polymarket's computed fees fees, not estimates", () => {
    const split = { taker_pnl: -8_400_000, taker_fees_low: 12_200_000, taker_pnl_after_fees_high: -20_600_000 } as Edition["summary"];
    expect(moneySplitFinding(split, "polymarket").title).toBe("$8.4M went to the other side of the trade, $12.2M to Polymarket in fees");
    const feesOnly = { taker_pnl: 0, taker_fees_low: 10, taker_pnl_after_fees_high: -10 } as Edition["summary"];
    expect(moneySplitFinding(feesOnly, "polymarket").title).toBe("Takers broke even before fees. Fees account for the entire loss");
    expect(moneySplitFinding(feesOnly, "kalshi").title).toBe("Takers broke even before fees. Estimated fees account for the entire loss");
  });
});

describe("sizeFinding", () => {
  it("names the one size that came out ahead", () => {
    const finding = sizeFinding([segment("lt_10", "Under $10", 0, 100, -5), segment("ge_100k", "$100,000 and over", 1, 1_000, 20)]);
    expect(finding.title).toBe("Only trades of $100,000 and over came out ahead");
    expect(finding.rows.map((r) => r.bucket)).toEqual(["lt_10", "ge_100k"]);
  });

  it("says every size lost when none came out ahead", () => {
    const finding = sizeFinding([segment("lt_10", "Under $10", 0, 100, -5), segment("10_100", "$10 to $100", 1, 100, -1)]);
    expect(finding.title).toBe("Every trade size lost money after fees");
  });

  const ahead = [
    segment("10k_25k", "$10,000 to $25,000", 0, 100, -5),
    segment("25k_50k", "$25,000 to $50,000", 1, 100, 3),
    segment("ge_100k", "$100,000 and over", 2, 100, 8),
  ];
  // Statistics for those three sizes, with the gap at $25,000 and its standard error.
  const statsWithGap = (gapStdError: number) => ({
    clusters: 100,
    correlations: { bucket_rank: 1, trade_size_return: 0.03, trade_size_win: 0.2 },
    rows: ahead.map((s, i) => ({
      bucket: s.bucket, label: s.label, sort: s.sort, clusters: 50, return: [-0.05, 0.03, 0.08][i], std_error: 0.02,
      price_mix_return: -0.02, over_clusters: 50, over_return: 0.05, over_std_error: 0.02,
      under_return: i === 0 ? null : -0.05, gap: i === 0 ? null : 0.1, gap_std_error: i === 0 ? null : gapStdError,
    })),
  });

  it("names the point from which every size came out ahead when there are no statistics", () => {
    expect(sizeFinding(ahead).title).toBe("Only trades of $25,000 and over came out ahead");
  });

  it("says retail loses and whales win only when the gap is statistically clear", () => {
    expect(sizeFinding(ahead, statsWithGap(0.02)).title).toBe("Retail loses, whales win");
    expect(sizeFinding(ahead, statsWithGap(0.09)).title).toBe("Only trades of $25,000 and over came out ahead");
  });

  it("gives a neutral title when the sizes that came out ahead are not all the largest", () => {
    const finding = sizeFinding([segment("a", "A", 0, 100, -5), segment("b", "B", 1, 100, 3), segment("c", "C", 2, 100, -1), segment("d", "D", 3, 100, 2)]);
    expect(finding.title).toBe("Return after fees by trade size");
  });

  it("gives a neutral title when several sizes came out ahead", () => {
    const finding = sizeFinding([segment("a", "A", 0, 100, 5), segment("b", "B", 1, 100, 1)]);
    expect(finding.title).toBe("Return after fees by trade size");
  });

  it("does not count a return of exactly zero as ahead", () => {
    const finding = sizeFinding([segment("a", "A", 0, 100, 0), segment("b", "B", 1, 100, 0)]);
    expect(finding.title).toBe("Return after fees by trade size");
  });

  it("gives a neutral title and no rows when there are no sizes", () => {
    const finding = sizeFinding([]);
    expect(finding.rows).toEqual([]);
    expect(finding.title).toBe("Return after fees by trade size");
  });

  it("gives a zero-stake size no row, so it has no bar", () => {
    const finding = sizeFinding([segment("a", "A", 0, 0, 0), segment("b", "B", 1, 100, -5)]);
    expect(finding.rows.map((r) => r.bucket)).toEqual(["b"]);
  });
});

describe("priceFinding", () => {
  it("calls the cheapest bucket longshots when it has the lowest return", () => {
    const finding = priceFinding([segment("41-50", "41-50 cents", 1, 100, -2), segment("01-05", "01-05 cents", 0, 100, -56.87)]);
    expect(finding.title).toBe("Longshots lost the most. Contracts at 1 to 5 cents returned -56.9%");
    expect(finding.rows.map((r) => r.bucket)).toEqual(["01-05", "41-50"]);
    expect(finding.worstBucket).toBe("01-05");
  });

  it("names the worst bucket by its own range when it is not the cheapest", () => {
    const finding = priceFinding([segment("01-05", "01-05 cents", 0, 100, 1), segment("41-50", "41-50 cents", 1, 100, -30)]);
    expect(finding.title).toBe("Contracts at 41 to 50 cents lost the most, returning -30%");
  });

  it("does not describe expensive contracts as longshots when cheaper prices have no stake", () => {
    const finding = priceFinding([
      segment("01-05", "01-05 cents", 0, 0, 0),
      segment("91-94", "91-94 cents", 1, 100, -2),
      segment("95-99", "95-99 cents", 2, 100, 1),
    ]);
    expect(finding.title).toBe("Contracts at 91 to 94 cents lost the most, returning -2%");
    expect(finding.worstBucket).toBe("91-94");
  });

  it("says no price lost money when every return is positive", () => {
    const finding = priceFinding([segment("01-05", "01-05 cents", 0, 100, 1), segment("06-10", "06-10 cents", 1, 100, 2)]);
    expect(finding.title).toBe("No entry price lost money after fees");
    expect(finding.worstBucket).toBeUndefined();
  });

  it("gives a neutral title and no rows when there are no prices", () => {
    const finding = priceFinding([]);
    expect(finding.rows).toEqual([]);
    expect(finding.title).toBe("Return after fees by entry price");
  });

  it("ignores a zero-stake price when looking for the worst", () => {
    const finding = priceFinding([segment("01-05", "01-05 cents", 0, 0, -999), segment("06-10", "06-10 cents", 1, 100, 4)]);
    expect(finding.title).toBe("No entry price lost money after fees");
    expect(finding.worstBucket).toBeUndefined();
  });
});

describe("findings on the fixture edition", () => {
  // Literal titles, worked out by hand from the fixture's raw numbers.
  const edition = currentEdition(WORLD_CUP_2026, join(process.cwd(), "tests/fixtures/editions"));

  it("reads the fixture's titles and labels", () => {
    expect(edition).not.toBeNull();
    if (!edition) return;
    expect(moneySplitFinding(edition.summary, "kalshi").title).toBe("$8.4M went to the other side of the trade, $12.2M to Kalshi in fees");
    expect(sizeFinding(edition.segments.size_bucket).title).toBe("Every trade size lost money after fees");
    expect(priceFinding(edition.segments.price_bucket).title).toBe("Longshots lost the most. Contracts at 1 to 5 cents returned -103.3%");
  });
});
