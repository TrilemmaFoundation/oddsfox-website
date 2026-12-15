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
    const { kind, parts, title } = moneySplitFinding({
      taker_pnl: -209_430_331.2,
      taker_fees_low: 130_531_756.29,
      taker_pnl_after_fees_high: -339_962_087.5,
    } as Edition["summary"], "kalshi");
    expect(kind).toBe("split");
    // The stored figures round to the cent, so the parts agree with the total to within a cent.
    expect((parts?.otherSide ?? 0) + (parts?.fees ?? 0)).toBeCloseTo(339_962_087.5, 1);
    expect(title).toBe("$209.4M went to the other side of the trade, $130.5M to Kalshi in fees");
  });

  it("gives no split when takers did not lose money after fees", () => {
    const { kind, parts, title } = moneySplitFinding({ taker_pnl: 100, taker_fees_low: 10, taker_pnl_after_fees_high: 90 } as Edition["summary"], "kalshi");
    expect(kind).toBe("no-loss");
    expect(parts).toBeNull();
    expect(title).toBe("Takers did not lose money after fees");
  });

  it("gives no split when takers gained before fees and lost after them", () => {
    const { kind, parts, title } = moneySplitFinding({ taker_pnl: 5, taker_fees_low: 10, taker_pnl_after_fees_high: -5 } as Edition["summary"], "kalshi");
    expect(kind).toBe("ahead");
    expect(parts).toBeNull();
    expect(title).toBe("Before fees, Kalshi takers were ahead by $5. After $10 in estimated fees, they were down $5");
  });

  it("explains a single source of loss without drawing an empty second segment", () => {
    const feesOnly = moneySplitFinding({ taker_pnl: 0, taker_fees_low: 10, taker_pnl_after_fees_high: -10 } as Edition["summary"], "kalshi");
    expect(feesOnly.kind).toBe("broke-even");
    expect(feesOnly.parts).toBeNull();
    expect(feesOnly.title).toContain("broke even before fees");
    const noFees = moneySplitFinding({ taker_pnl: -10, taker_fees_low: 0, taker_pnl_after_fees_high: -10 } as Edition["summary"], "kalshi");
    expect(noFees.kind).toBe("fees-zero");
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
  it("uses the under-$10 bucket regardless of row order or other profitable sizes", () => {
    const finding = sizeFinding([segment("ge_100k", "$100,000 and over", 1, 1000, 20), segment("lt_10", "Under $10", 0, 200, -32.99)]);
    expect(finding.rows.map((r) => r.bucket)).toEqual(["lt_10", "ge_100k"]);
    expect(finding.example).toEqual({
      headline: "About $16 lost for every $100 staked",
      detail: "Across trades under $10, the return after fees was -16.5%.",
    });
  });

  it.each([[-4, "lost", "-0.04%"], [4, "gained", "+0.04%"]] as const)(
    "keeps the direction of a $%d result on $10,000 staked", (net, verb, share) => {
      const { example } = sizeFinding([segment("lt_10", "Under $10", 0, 10000, net)]);
      expect(example?.headline).toBe(`Less than $1 ${verb} for every $100 staked`);
      expect(example?.detail).toContain(share);
    },
  );

  it("does not mistake absent or zero-stake buckets for breaking even", () => {
    const other = segment("10_100", "$10 to $100", 1, 100, -5);
    expect(sizeFinding([])).toEqual({ rows: [], example: null });
    expect(sizeFinding([other]).example).toBeNull();
    const finding = sizeFinding([segment("lt_10", "Under $10", 0, 0, 0), other]);
    expect(finding.example).toBeNull();
    expect(finding.rows.map((r) => r.bucket)).toEqual(["10_100"]);
  });

  it.each([[0, "Trades under $10 broke even"], [10, "About $5 gained for every $100 staked"]] as const)(
    "reports a non-negative result of %d without a loss claim", (net, title) => {
      const finding = sizeFinding([segment("lt_10", "Under $10", 0, 200, net)]);
      expect(finding.example?.headline).toBe(title);
    },
  );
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

  it("falls back to the bucket label for a malformed bucket key instead of inventing a range", () => {
    const finding = priceFinding([segment("05-", "05- Cents", 0, 100, -10), segment("06-10", "06-10 cents", 1, 100, -1)]);
    expect(finding.title).toBe("Contracts at 05- cents lost the most, returning -10%");
  });
});

describe("findings on the fixture edition", () => {
  // Literal titles, worked out by hand from the fixture's raw numbers.
  const edition = currentEdition(WORLD_CUP_2026, join(process.cwd(), "tests/fixtures/editions"));

  it("reads the fixture's titles and labels", () => {
    expect(edition).not.toBeNull();
    if (!edition) return;
    expect(moneySplitFinding(edition.summary, "kalshi").title).toBe("$8.4M went to the other side of the trade, $12.2M to Kalshi in fees");
    expect(sizeFinding(edition.segments.size_bucket).example?.headline).toBe("About $45 lost for every $100 staked");
    expect(priceFinding(edition.segments.price_bucket).title).toBe("Longshots lost the most. Contracts at 1 to 5 cents returned -103.3%");
  });
});
