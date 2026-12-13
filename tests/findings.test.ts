import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { currentEdition, type Edition, type Segment, WORLD_CUP_2026 } from "../src/lib/editions";
import {
  byAfterFeeLoss,
  dailyFinding,
  matchFinding,
  moneySplitFinding,
  priceFinding,
  returnAfterFees,
  returnRows,
  sizeFinding,
  worstBucket,
  worstReturn,
} from "../src/lib/findings";

// Only the fields the helpers read; the rest of a Segment does not affect them.
function segment(bucket: string, label: string, sort: number, cost: number, netAfterFees: number): Segment {
  return { bucket, label, sort, trades: 10, taker_cost: cost, taker_pnl_after_fees_high: netAfterFees } as Segment;
}

function day(date: string, periodStart: string, cost: number, pnl: number, fees: number, cumPnl: number, cumFees: number) {
  return {
    period_start: periodStart,
    date,
    trades: 1,
    taker_cost: cost,
    taker_pnl: pnl,
    taker_fees_low: fees,
    taker_fees_high: fees,
    cum_taker_pnl: cumPnl,
    cum_taker_fees_low: cumFees,
    cum_taker_fees_high: cumFees,
  } as Edition["daily"][number];
}

const summaryWithCost = (taker_cost: number) => ({ taker_cost }) as Edition["summary"];

describe("returnAfterFees", () => {
  it("divides the result after fees by what was staked, and is zero when nothing was staked", () => {
    expect(returnAfterFees({ taker_cost: 200, taker_pnl_after_fees_high: -50 })).toBeCloseTo(-0.25);
    expect(returnAfterFees({ taker_cost: 0, taker_pnl_after_fees_high: -50 })).toBe(0);
  });
});

describe("moneySplitFinding", () => {
  it("splits the after-fee loss into the other side's gross loss and the taker fees", () => {
    const { parts, title } = moneySplitFinding({
      taker_pnl: -209_430_331.2,
      taker_fees_low: 130_531_756.29,
      taker_pnl_after_fees_high: -339_962_087.5,
    } as Edition["summary"]);
    expect(parts.total).toBeCloseTo(339_962_087.5);
    // The stored figures round to the cent, so the parts agree with the total to within a cent.
    expect(parts.otherSide + parts.fees).toBeCloseTo(parts.total, 1);
    expect(title).toBe("$209M went to the other side of the trade, $131M to Kalshi in fees");
  });
});

describe("sizeFinding", () => {
  it("names the one size that came out ahead, and gold marks it", () => {
    const finding = sizeFinding([segment("lt_10", "Under $10", 0, 100, -5), segment("ge_10k", "$10,000 and over", 1, 1_000, 20)]);
    expect(finding.title).toBe("Only trades of $10,000 and over came out ahead");
    expect(finding.highlight).toBe("ge_10k");
  });

  it("says every size lost when none came out ahead, with no gold mark", () => {
    const finding = sizeFinding([segment("lt_10", "Under $10", 0, 100, -5), segment("10_100", "$10 to $100", 1, 100, -1)]);
    expect(finding.title).toBe("Every trade size lost money after fees");
    expect(finding.highlight).toBeNull();
  });

  it("gives a neutral title when several sizes came out ahead", () => {
    const finding = sizeFinding([segment("a", "A", 0, 100, 5), segment("b", "B", 1, 100, 1)]);
    expect(finding.title).toBe("Return after fees by trade size");
    expect(finding.highlight).toBeNull();
  });
});

describe("priceFinding", () => {
  it("calls the cheapest bucket longshots when it has the lowest return", () => {
    const finding = priceFinding([segment("41-50", "41-50 cents", 1, 100, -2), segment("01-05", "01-05 cents", 0, 100, -56.87)]);
    expect(finding.title).toBe("Longshots lost most: contracts at 1 to 5 cents returned -56.9%");
    expect(finding.highlight).toBe("01-05");
    expect(finding.rows.map((r) => r.bucket)).toEqual(["01-05", "41-50"]);
  });

  it("names the worst bucket by its own range when it is not the cheapest", () => {
    const finding = priceFinding([segment("01-05", "01-05 cents", 0, 100, 1), segment("41-50", "41-50 cents", 1, 100, -30)]);
    expect(finding.title).toBe("Contracts at 41 to 50 cents lost most: they returned -30%");
    expect(finding.highlight).toBe("41-50");
  });

  it("says no price lost money when every return is positive", () => {
    const finding = priceFinding([segment("01-05", "01-05 cents", 0, 100, 1), segment("06-10", "06-10 cents", 1, 100, 2)]);
    expect(finding.title).toBe("No entry price lost money after fees");
    expect(finding.highlight).toBeNull();
  });
});

describe("worstReturn and worstBucket", () => {
  it("ignores segments where nothing was staked", () => {
    const rows = [segment("empty", "Empty", 0, 0, -999), segment("a", "A", 1, 100, -10), segment("b", "B", 2, 100, -20)];
    expect(worstReturn(rows)?.bucket).toBe("b");
  });

  it("highlights nothing when the lowest return is not a loss", () => {
    expect(worstBucket([segment("a", "A", 0, 100, 5)])).toBeNull();
    expect(worstBucket([segment("a", "A", 0, 100, -5)])).toBe("a");
  });
});

describe("matchFinding", () => {
  it("lists up to five losing matches, most loss first, and gold marks the largest", () => {
    const rows = [
      segment("a", "A", 0, 1, -100),
      segment("b", "B", 1, 1, -50),
      segment("c", "C", 2, 1, 10),
      segment("d", "D", 3, 1, -300),
      segment("e", "E", 4, 1, -20),
      segment("f", "F", 5, 1, -1),
      segment("g", "G", 6, 1, -5),
      segment("h", "H", 7, 1, -7),
    ];
    const finding = matchFinding(rows);
    expect(finding.top.map((r) => r.bucket)).toEqual(["d", "a", "b", "e", "h"]);
    expect(finding.title).toBe("D cost traders the most");
    expect(finding.highlight).toBe("d");
  });

  it("says no match cost money when none lost", () => {
    const finding = matchFinding([segment("a", "A", 0, 1, 4)]);
    expect(finding.top).toEqual([]);
    expect(finding.title).toBe("No match cost traders money after fees");
    expect(finding.highlight).toBeNull();
  });
});

describe("byAfterFeeLoss and returnRows", () => {
  it("orders by the after-fee result, and keeps dimension order for returnRows", () => {
    const rows = [segment("a", "A", 1, 1, 5), segment("b", "B", 0, 1, -5)];
    expect(byAfterFeeLoss(rows).map((r) => r.bucket)).toEqual(["b", "a"]);
    expect(returnRows(rows).map((r) => r.bucket)).toEqual(["b", "a"]);
  });
});

describe("dailyFinding", () => {
  // Staked 1,000 means the chart starts once trading reaches 10 (1% of the total).
  const daily = [
    day("2026-01-01", "2026-01-01", 5, 1, 0.5, 1, 0.5),
    day("2026-01-03", "2026-01-02", 5, 0, 0, 1, 0.5),
    day("2026-01-04", "2026-01-04", 100, -50, 5, -49, 5.5),
    day("2026-01-05", "2026-01-05", 100, 20, 5, -29, 5.5),
  ];

  it("trims the chart to the first row where trading reaches 1% of the total staked", () => {
    const finding = dailyFinding(summaryWithCost(1_000), daily);
    expect(finding.days).toHaveLength(4);
    expect(finding.active.map((d) => d.date)).toEqual(["2026-01-03", "2026-01-04", "2026-01-05"]);
    expect(finding.startsOn).toBe("2026-01-02");
  });

  it("finds the worst day after fees within the charted period, and titles it", () => {
    const finding = dailyFinding(summaryWithCost(1_000), daily);
    expect(finding.worst?.date).toBe("2026-01-04");
    expect(finding.worst?.net).toBe(-55);
    expect(finding.title).toBe("The worst day was 4 January 2026");
  });

  it("does not trim or say a start date when trading reached 1% on the first row", () => {
    const finding = dailyFinding(summaryWithCost(10), daily);
    expect(finding.startsOn).toBeNull();
    expect(finding.active).toHaveLength(4);
  });

  it("reports no worst day when no day lost money after fees", () => {
    const winning = [day("2026-01-01", "2026-01-01", 10, 5, 1, 4, 1)];
    const finding = dailyFinding(summaryWithCost(10), winning);
    expect(finding.worst).toBeNull();
    expect(finding.title).toBe("No day lost money after fees");
  });
});

describe("findings on the fixture edition", () => {
  // Literal titles, worked out by hand from the fixture's raw numbers.
  const edition = currentEdition(WORLD_CUP_2026, join(process.cwd(), "tests/fixtures/editions"));

  it("reads the fixture's titles", () => {
    expect(edition).not.toBeNull();
    if (!edition) return;
    expect(moneySplitFinding(edition.summary).title).toBe("$8M went to the other side of the trade, $12M to Kalshi in fees");
    expect(sizeFinding(edition.segments.size_bucket).title).toBe("Every trade size lost money after fees");
    expect(priceFinding(edition.segments.price_bucket).title).toBe("Longshots lost most: contracts at 1 to 5 cents returned -103.3%");
    expect(matchFinding(edition.segments.match).title).toBe("Canada v Germany cost traders the most");
    const daily = dailyFinding(edition.summary, edition.daily);
    expect(daily.startsOn).toBe("2026-06-05");
    expect(daily.title).toBe("The worst day was 21 June 2026");
  });
});
