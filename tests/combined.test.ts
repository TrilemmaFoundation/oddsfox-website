import { describe, expect, it } from "vitest";
import { combinedGroups, combinedSizes, combinedSummary } from "@/lib/combined";
import type { Edition } from "@/lib/editions";

type Size = [bucket: string, label: string, cost: number, result: number];

// Only the fields the combined figures read. The cutoff row of the statistics is the size named by cutoffBucket.
function edition(result: number, sizes: Size[], cutoffBucket?: string): Edition {
  const size_bucket = sizes.map(([bucket, label, taker_cost, taker_pnl_after_fees_high], i) => ({ bucket, label, sort: i + 1, taker_cost, taker_pnl_after_fees_high }));
  const rows = sizes.map(([bucket, label, cost, pnl], i) => ({
    bucket, label, sort: i + 1, clusters: 100, return: pnl / cost, std_error: 0.01, price_mix_return: 0,
    over_clusters: 100, over_return: 0.05, over_std_error: 0.01,
    under_return: i === 0 ? null : -0.05, gap: i === 0 ? null : 0.1, gap_std_error: i === 0 ? null : 0.01,
  }));
  return { summary: { taker_pnl_after_fees_high: result }, segments: { size_bucket }, size_stats: cutoffBucket ? { rows } : undefined } as unknown as Edition;
}

const kalshi = edition(-300, [["lt_10", "Under $10", 1000, -200], ["10_25k", "$10 to $25,000", 2000, -150], ["ge_25k", "$25,000 and over", 1000, 50]], "ge_25k");
const polymarket = edition(-20, [["lt_10", "Under $10", 500, -40], ["10_25k", "$10 to $25,000", 1500, -30], ["ge_25k", "$25,000 and over", 3000, 50]]);

describe("combined landing figures", () => {
  it("adds the venues' results", () => {
    expect(combinedSummary([kalshi, polymarket]).taker_pnl_after_fees_high).toBe(-320);
  });

  it("adds each size's stake and result, so returns come from the totals", () => {
    expect(combinedSizes([kalshi, polymarket])).toEqual([
      { bucket: "lt_10", label: "Under $10", sort: 1, taker_cost: 1500, taker_pnl_after_fees_high: -240 },
      { bucket: "10_25k", label: "$10 to $25,000", sort: 2, taker_cost: 3500, taker_pnl_after_fees_high: -180 },
      { bucket: "ge_25k", label: "$25,000 and over", sort: 3, taker_cost: 4000, taker_pnl_after_fees_high: 100 },
    ]);
  });

  it("does not add sizes with different edges", () => {
    const other = edition(-20, [["lt_10", "Under $10", 500, -40], ["ge_10", "$10 and over", 4500, 20]]);
    expect(combinedSizes([kalshi, other])).toEqual([]);
    expect(combinedGroups([kalshi, other])).toBeNull();
  });

  it("splits retail and whales at the cutoff one venue's statistics support", () => {
    const groups = combinedGroups([kalshi, polymarket])!;
    expect(groups.map((g) => [g.label, g.detail])).toEqual([["Retail lost", "Trades under $25,000"], ["Whales won", "Trades of $25,000 and over"]]);
    expect(groups[0].rate).toBeCloseTo(-420 / 5000);
    expect(groups[1].rate).toBeCloseTo(100 / 4000);
  });

  it("draws no groups when no venue's statistics support the cutoff", () => {
    const plain = edition(-300, [["lt_10", "Under $10", 1000, -200], ["10_25k", "$10 to $25,000", 2000, -150], ["ge_25k", "$25,000 and over", 1000, 50]]);
    expect(combinedGroups([plain, polymarket])).toBeNull();
  });

  it("draws no groups when one venue's large trades lost", () => {
    const against = edition(-80, [["lt_10", "Under $10", 500, -40], ["10_25k", "$10 to $25,000", 1500, -30], ["ge_25k", "$25,000 and over", 3000, -10]]);
    expect(combinedGroups([kalshi, against])).toBeNull();
  });
});
