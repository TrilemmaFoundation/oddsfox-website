import type { Segment } from "./editions";

// One row of a return chart: what was staked, the result after fees (lower fee estimate) and the return on it. The return is
// null when nothing was staked, so that row gets no bar (a zero return would read as break-even).
export type ReturnRow = { bucket: string; label: string; trades: number; cost: number; net: number; rate: number | null };

// Result after fees divided by what takers paid, or null when nothing was paid.
export function returnAfterFees(row: Pick<Segment, "taker_cost" | "taker_pnl_after_fees_high">): number | null {
  return row.taker_cost > 0 ? row.taker_pnl_after_fees_high / row.taker_cost : null;
}

// Segments in dimension order, one return row each.
export function returnRows(segments: Segment[]): ReturnRow[] {
  return [...segments]
    .sort((a, b) => a.sort - b.sort)
    .map((s) => ({
      bucket: s.bucket,
      label: s.label,
      trades: s.trades,
      cost: s.taker_cost,
      net: s.taker_pnl_after_fees_high,
      rate: returnAfterFees(s),
    }));
}
