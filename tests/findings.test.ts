import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { currentEdition, type Edition, type Segment, WORLD_CUP_2026 } from "../src/lib/editions";
import {
  afterFeesResult,
  byAfterFeeLoss,
  dailyFinding,
  matchFinding,
  moneySplitFinding,
  periodText,
  priceFinding,
  sizeFinding,
  worstReturn,
} from "../src/lib/findings";
import { returnAfterFees, returnRows } from "../src/lib/returns";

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

describe("returnAfterFees and returnRows", () => {
  it("divides the result after fees by what was staked, and is null when nothing was staked", () => {
    expect(returnAfterFees({ taker_cost: 200, taker_pnl_after_fees_high: -50 })).toBeCloseTo(-0.25);
    expect(returnAfterFees({ taker_cost: 0, taker_pnl_after_fees_high: -50 })).toBeNull();
  });

  it("keeps dimension order and gives a zero-stake row no return", () => {
    const rows = returnRows([segment("b", "B", 1, 0, -5), segment("a", "A", 0, 100, -5)]);
    expect(rows.map((r) => r.bucket)).toEqual(["a", "b"]);
    expect(rows[1].rate).toBeNull();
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
    } as Edition["summary"]);
    expect(parts?.total).toBeCloseTo(339_962_087.5);
    // The stored figures round to the cent, so the parts agree with the total to within a cent.
    expect((parts?.otherSide ?? 0) + (parts?.fees ?? 0)).toBeCloseTo(parts?.total ?? 0, 1);
    expect(title).toBe("$209.4M went to the other side of the trade, $130.5M to Kalshi in fees");
  });

  it("gives no split when takers came out ahead after fees", () => {
    const { parts, title } = moneySplitFinding({ taker_pnl: 100, taker_fees_low: 10, taker_pnl_after_fees_high: 90 } as Edition["summary"]);
    expect(parts).toBeNull();
    expect(title).toBe("Takers came out ahead after fees");
  });

  it("gives no split when takers gained before fees and lost after them", () => {
    const { parts, title } = moneySplitFinding({ taker_pnl: 5, taker_fees_low: 10, taker_pnl_after_fees_high: -5 } as Edition["summary"]);
    expect(parts).toBeNull();
    expect(title).toBe("Takers gained before fees and lost after them");
  });
});

describe("sizeFinding", () => {
  it("names the one size that came out ahead, and gold marks it", () => {
    const finding = sizeFinding([segment("lt_10", "Under $10", 0, 100, -5), segment("ge_10k", "$10,000 and over", 1, 1_000, 20)]);
    expect(finding.title).toBe("Only trades of $10,000 and over came out ahead");
    expect(finding.highlight).toBe("ge_10k");
  });

  it("says every size lost when none came out ahead, and marks the lowest return in gold", () => {
    const finding = sizeFinding([segment("lt_10", "Under $10", 0, 100, -5), segment("10_100", "$10 to $100", 1, 100, -1)]);
    expect(finding.title).toBe("Every trade size lost money after fees");
    expect(finding.highlight).toBe("lt_10");
  });

  it("gives a neutral title when several sizes came out ahead, and marks the lowest return", () => {
    const finding = sizeFinding([segment("a", "A", 0, 100, 5), segment("b", "B", 1, 100, 1)]);
    expect(finding.title).toBe("Return after fees by trade size");
    expect(finding.highlight).toBe("b");
  });

  it("gives a neutral title and no rows when there are no sizes", () => {
    const finding = sizeFinding([]);
    expect(finding.rows).toEqual([]);
    expect(finding.title).toBe("Return after fees by trade size");
    expect(finding.highlight).toBeNull();
  });

  it("gives a zero-stake size no return, so it has no bar", () => {
    const finding = sizeFinding([segment("a", "A", 0, 0, 0), segment("b", "B", 1, 100, -5)]);
    expect(finding.rows.map((r) => r.rate)).toEqual([null, -0.05]);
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

  it("says no price lost money when every return is positive, and marks the lowest", () => {
    const finding = priceFinding([segment("01-05", "01-05 cents", 0, 100, 1), segment("06-10", "06-10 cents", 1, 100, 2)]);
    expect(finding.title).toBe("No entry price lost money after fees");
    expect(finding.highlight).toBe("01-05");
  });

  it("gives a neutral title and no rows when there are no prices", () => {
    const finding = priceFinding([]);
    expect(finding.rows).toEqual([]);
    expect(finding.title).toBe("Return after fees by entry price");
    expect(finding.highlight).toBeNull();
  });

  it("ignores a zero-stake price when looking for the worst", () => {
    const finding = priceFinding([segment("01-05", "01-05 cents", 0, 0, -999), segment("06-10", "06-10 cents", 1, 100, 4)]);
    expect(finding.title).toBe("No entry price lost money after fees");
  });
});

describe("worstReturn", () => {
  it("ignores segments where nothing was staked", () => {
    const rows = [segment("empty", "Empty", 0, 0, -999), segment("a", "A", 1, 100, -10), segment("b", "B", 2, 100, -20)];
    expect(worstReturn(rows)?.segment.bucket).toBe("b");
    expect(worstReturn([])).toBeNull();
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

  it("lists fewer than five when fewer lost", () => {
    const finding = matchFinding([segment("a", "A", 0, 1, -100), segment("b", "B", 1, 1, -50), segment("c", "C", 2, 1, 10)]);
    expect(finding.top.map((r) => r.bucket)).toEqual(["a", "b"]);
    expect(finding.title).toBe("A cost traders the most");
  });

  it("says no match cost money when rows exist but none lost", () => {
    const finding = matchFinding([segment("a", "A", 0, 1, 4)]);
    expect(finding.top).toEqual([]);
    expect(finding.title).toBe("No match cost traders money after fees");
    expect(finding.highlight).toBeNull();
  });

  it("has no finding at all when there are no match rows", () => {
    const finding = matchFinding([]);
    expect(finding.top).toEqual([]);
    expect(finding.title).toBeNull();
    expect(finding.highlight).toBeNull();
  });

  it("orders by the after-fee result", () => {
    expect(byAfterFeeLoss([segment("a", "A", 1, 1, 5), segment("b", "B", 0, 1, -5)]).map((r) => r.bucket)).toEqual(["b", "a"]);
  });
});

describe("periodText", () => {
  it("writes a single day, a period within one month, and a period across two months", () => {
    expect(periodText("2026-07-19", "2026-07-19")).toBe("19 July 2026");
    expect(periodText("2026-05-02", "2026-05-04")).toBe("2 to 4 May 2026");
    expect(periodText("2026-04-30", "2026-05-02")).toBe("30 April 2026 to 2 May 2026");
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

  it("finds the worst day after fees and titles it", () => {
    const finding = dailyFinding(summaryWithCost(1_000), daily);
    expect(finding.worst?.date).toBe("2026-01-04");
    expect(finding.worst?.net).toBe(-55);
    expect(finding.worstCharted?.date).toBe("2026-01-04");
    expect(finding.title).toBe("The worst day was 4 January 2026");
  });

  it("titles a merged worst row as a period", () => {
    const merged = [
      day("2026-01-01", "2026-01-01", 5, 1, 0.5, 1, 0.5),
      day("2026-01-04", "2026-01-02", 100, -50, 5, -49, 5.5),
    ];
    const finding = dailyFinding(summaryWithCost(1_000), merged);
    expect(finding.startsOn).toBe("2026-01-02");
    expect(finding.worstCharted?.period_start).toBe("2026-01-02");
    expect(finding.title).toBe("The worst period was 2 to 4 January 2026");
  });

  it("names a worst day that falls before the chart's start, but does not chart it", () => {
    const early = [
      day("2026-01-01", "2026-01-01", 5, -50, 0, -50, 0),
      day("2026-01-02", "2026-01-02", 100, -1, 0, -51, 0),
    ];
    const finding = dailyFinding(summaryWithCost(1_000), early);
    expect(finding.worst?.date).toBe("2026-01-01");
    expect(finding.worstCharted).toBeNull();
    expect(finding.active.map((d) => d.date)).toEqual(["2026-01-02"]);
    expect(finding.title).toBe("The worst day was 1 January 2026");
  });

  it("does not trim or say a start date when trading reached 1% on the first row", () => {
    const finding = dailyFinding(summaryWithCost(10), daily);
    expect(finding.startsOn).toBeNull();
    expect(finding.active).toHaveLength(4);
  });

  it("handles a one-row daily array", () => {
    const finding = dailyFinding(summaryWithCost(100), [day("2026-01-01", "2026-01-01", 100, -20, 1, -20, 1)]);
    expect(finding.days).toHaveLength(1);
    expect(finding.active).toHaveLength(1);
    expect(finding.startsOn).toBeNull();
    expect(finding.worstCharted?.date).toBe("2026-01-01");
    expect(finding.title).toBe("The worst day was 1 January 2026");
  });

  it("reports no worst day when no day lost money after fees", () => {
    const winning = [day("2026-01-01", "2026-01-01", 10, 5, 1, 4, 1)];
    const finding = dailyFinding(summaryWithCost(10), winning);
    expect(finding.worst).toBeNull();
    expect(finding.worstCharted).toBeNull();
    expect(finding.title).toBe("No day lost money after fees");
  });
});

describe("findings on the fixture edition", () => {
  // Literal titles, worked out by hand from the fixture's raw numbers.
  const edition = currentEdition(WORLD_CUP_2026, join(process.cwd(), "tests/fixtures/editions"));

  it("reads the fixture's titles", () => {
    expect(edition).not.toBeNull();
    if (!edition) return;
    expect(moneySplitFinding(edition.summary).title).toBe("$8.4M went to the other side of the trade, $12.2M to Kalshi in fees");
    expect(sizeFinding(edition.segments.size_bucket).title).toBe("Every trade size lost money after fees");
    expect(priceFinding(edition.segments.price_bucket).title).toBe("Longshots lost most: contracts at 1 to 5 cents returned -103.3%");
    expect(matchFinding(edition.segments.match).title).toBe("Canada v Germany cost traders the most");
    const daily = dailyFinding(edition.summary, edition.daily);
    expect(daily.startsOn).toBe("2026-06-05");
    expect(daily.title).toBe("The worst day was 21 June 2026");
    expect(daily.worstCharted?.date).toBe("2026-06-21");
    expect(daily.final).toBe("Ends at -$20.6M");
    expect(daily.label).toBe(
      "Cumulative result after fees from 5 June 2026 to 19 July 2026. It ends at -$20.6M; its lowest point is -$20.6M on 19 July 2026.",
    );
  });

  it("marks one row in each chart in gold", () => {
    expect(edition).not.toBeNull();
    if (!edition) return;
    expect(sizeFinding(edition.segments.size_bucket).highlight).toBe("lt_10");
    expect(priceFinding(edition.segments.price_bucket).highlight).toBe("01-05");
    expect(matchFinding(edition.segments.match).highlight).toBe("49");
  });
});
