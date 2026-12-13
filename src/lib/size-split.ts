import type { Segment } from "@/lib/editions";

export type SizeRow = { bucket: string; label: string; trades: number; cost: number; net: number; rate: number };
export type SizeSplit = {
  rows: SizeRow[];
  // Set when exactly one trade size came out ahead after fees.
  winner: SizeRow | null;
};

// Result after fees for each trade size, using the lower fee estimate (the same end the report's headline loss uses).
// `rate` is that result divided by what takers paid.
export function sizeSplit(segments: Segment[]): SizeSplit {
  const rows = [...segments]
    .sort((a, b) => a.sort - b.sort)
    .map((s) => ({
      bucket: s.bucket,
      label: s.label,
      trades: s.trades,
      cost: s.taker_cost,
      net: s.taker_pnl_after_fees_high,
      rate: s.taker_cost > 0 ? s.taker_pnl_after_fees_high / s.taker_cost : 0,
    }));
  const ahead = rows.filter((r) => r.net > 0);
  return { rows, winner: ahead.length === 1 ? ahead[0] : null };
}

// The chart's title states its finding. Segment labels start with a capital ("Under $10"), so the first letter is lowered.
export function chartTitle(split: SizeSplit): string {
  if (split.winner) {
    const label = split.winner.label;
    return `Only trades of ${label.charAt(0).toLowerCase()}${label.slice(1)} came out ahead`;
  }
  if (split.rows.every((row) => row.net < 0)) return "Every trade size lost money after fees";
  return "Return after fees by trade size";
}
