import type { Segment } from "./editions";

// One row of a return chart: a segment's label and its result after fees divided by what was staked, on the lower fee estimate.
export type DrawnRow = { bucket: string; label: string; rate: number };

// Result after fees divided by what takers paid, or null when nothing was paid (such a row gets no bar: a zero return would
// read as break-even).
export function returnAfterFees(row: Pick<Segment, "taker_cost" | "taker_pnl_after_fees_high">): number | null {
  return row.taker_cost > 0 ? row.taker_pnl_after_fees_high / row.taker_cost : null;
}

// The fields a return chart reads. An edition's segments have them, and so do rows summed across venues.
export type SizeRow = Pick<Segment, "bucket" | "label" | "sort" | "taker_cost" | "taker_pnl_after_fees_high">;

// Entry-price bucket keys are the cent range they cover, "01-05" for 1 to 5 cents. Anything
// else is not a numeric range.
export function priceBucketRange(bucket: string): [number, number] | null {
  const match = /^(\d+)-(\d+)$/.exec(bucket);
  return match ? [Number(match[1]), Number(match[2])] : null;
}

// Segments that have a return, in dimension order. These are the rows a chart draws.
export function drawnRows(segments: SizeRow[]): DrawnRow[] {
  return [...segments]
    .sort((a, b) => a.sort - b.sort)
    .flatMap((s) => {
      const rate = returnAfterFees(s);
      return rate === null ? [] : [{ bucket: s.bucket, label: s.label, rate }];
    });
}
