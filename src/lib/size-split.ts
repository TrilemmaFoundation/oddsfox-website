import type { Segment } from "@/lib/editions";

export type SizeRow = { bucket: string; label: string; trades: number; net: number; rate: number };
export type SizeSplit = {
  rows: SizeRow[];
  // Set when exactly one trade size came out ahead after fees.
  winner: SizeRow | null;
  // Trades and net result of every size that did not come out ahead.
  rest: { trades: number; net: number };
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
      net: s.taker_pnl_after_fees_high,
      rate: s.taker_cost > 0 ? s.taker_pnl_after_fees_high / s.taker_cost : 0,
    }));
  const ahead = rows.filter((r) => r.net > 0);
  const behind = rows.filter((r) => r.net <= 0);
  return {
    rows,
    winner: ahead.length === 1 ? ahead[0] : null,
    rest: { trades: behind.reduce((n, r) => n + r.trades, 0), net: behind.reduce((n, r) => n + r.net, 0) },
  };
}
