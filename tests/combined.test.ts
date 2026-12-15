import { describe, expect, it } from "vitest";
import { combinedGroups, combinedSizes, combinedSummary } from "@/lib/combined";
import { sizeFinding } from "@/lib/findings";
import type { Edition } from "@/lib/editions";

type Size = [bucket: string, label: string, cost: number, result: number];

// Only the fields the combined figures read. With statistics, every size's gap to the sizes below it is clear of zero, so
// the headline cutoff is the smallest size from which every size came out ahead.
function edition(result: number, sizes: Size[], withStats = false): Edition {
  const size_bucket = sizes.map(([bucket, label, taker_cost, taker_pnl_after_fees_high], i) => ({ bucket, label, sort: i + 1, taker_cost, taker_pnl_after_fees_high }));
  const rows = sizes.map(([bucket, label, cost, pnl], i) => ({
    bucket, label, sort: i + 1, clusters: 100, return: pnl / cost, std_error: 0.01, price_mix_return: 0,
    over_clusters: 100, over_return: 0.05, over_std_error: 0.01,
    under_return: i === 0 ? null : -0.05, gap: i === 0 ? null : 0.1, gap_std_error: i === 0 ? null : 0.01,
  }));
  return { summary: { taker_pnl_after_fees_high: result }, segments: { size_bucket }, size_stats: withStats ? { rows } : undefined } as unknown as Edition;
}

const KALSHI: Size[] = [["lt_10", "Under $10", 1000, -200], ["10_25k", "$10 to $25,000", 2000, -150], ["ge_25k", "$25,000 and over", 1000, 50]];
const POLYMARKET: Size[] = [["lt_10", "Under $10", 500, -40], ["10_25k", "$10 to $25,000", 1500, -30], ["ge_25k", "$25,000 and over", 3000, 50]];
const kalshi = edition(-300, KALSHI, true);
const polymarket = edition(-20, POLYMARKET, true);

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

  it("does not add sizes whose upper edges differ even when buckets and lower edges match", () => {
    const gapped = edition(-20, [["lt_10", "Under $10", 500, -40], ["10_25k", "$10 to $50,000", 1500, -30], ["ge_25k", "$25,000 and over", 3000, 50]], true);
    expect(combinedSizes([kalshi, gapped])).toEqual([]);
    expect(combinedGroups([kalshi, gapped])).toBeNull();
  });

  it("adds sizes whose edges match numerically even when the amount format differs", () => {
    const reformatted = edition(-20, [["lt_10", "Under $10", 500, -40], ["10_25k", "$10-$25k", 1500, -30], ["ge_25k", "$25k and up", 3000, 50]], true);
    expect(combinedSizes([kalshi, reformatted])).toHaveLength(3);
  });

  it("does not add sizes that share a key but not an edge", () => {
    const other = edition(-20, [["lt_10", "Under $10", 500, -40], ["10_25k", "$10 to $50,000", 1500, -30], ["ge_25k", "$50,000 and over", 3000, 50]], true);
    expect(combinedSizes([kalshi, other])).toEqual([]);
  });

  it("weights each venue by stake when expressing the combined result per $100", () => {
    // -$240 on $1,500 is -16%. Averaging the two rates of -20% and -8% would give -14%.
    expect(sizeFinding(combinedSizes([kalshi, polymarket])).example?.headline).toBe("About $16 lost for every $100 staked");
  });

  it("uses the cutoff every venue's statistics support", () => {
    const groups = combinedGroups([kalshi, polymarket])!;
    expect(groups.map((g) => g.label)).toEqual(["Under $25,000", "$25,000 and over"]);
    expect(groups[0].rate).toBeCloseTo(-420 / 5000);
    expect(groups[1].rate).toBeCloseTo(100 / 4000);
  });

  it("draws no groups when one venue has no statistics", () => {
    expect(combinedGroups([kalshi, edition(-20, POLYMARKET)])).toBeNull();
    expect(combinedGroups([edition(-300, KALSHI), polymarket])).toBeNull();
  });

  it("draws no groups when one venue's statistics put the cutoff at a different size", () => {
    // This venue came out ahead from $10, so its own cutoff is $10, while the combined sizes turn positive at $25,000.
    const lower = edition(40, [["lt_10", "Under $10", 500, -40], ["10_25k", "$10 to $25,000", 1500, 30], ["ge_25k", "$25,000 and over", 3000, 50]], true);
    expect(combinedSizes([kalshi, lower])[1].taker_pnl_after_fees_high).toBe(-120);
    expect(combinedGroups([kalshi, lower])).toBeNull();
  });

  it("draws no groups when the combined sizes do not split cleanly", () => {
    // Combined results by size: ahead, behind, ahead.
    const mixed = edition(300, [["lt_10", "Under $10", 500, 300], ["10_25k", "$10 to $25,000", 1500, -30], ["ge_25k", "$25,000 and over", 3000, 50]], true);
    expect(combinedGroups([kalshi, mixed])).toBeNull();
    // Every combined size ahead: there is no losing group.
    const ahead = edition(600, [["lt_10", "Under $10", 500, 300], ["10_25k", "$10 to $25,000", 1500, 250], ["ge_25k", "$25,000 and over", 3000, 50]], true);
    expect(combinedGroups([kalshi, ahead])).toBeNull();
  });
});
