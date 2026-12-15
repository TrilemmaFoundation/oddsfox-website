// The landing hero's figures for every venue together. Results and stakes are added across venues and returns are recomputed
// from the totals. Only the landing hero does this: the report keeps each venue's figures apart.
import type { Edition } from "./editions";
import { returnAfterFees, type DrawnRow, type SizeRow } from "./returns";
import { firstAllPositiveIndex, lowerEdge, sameEdge, upperEdge } from "./size-split";
import { groupBars, headlineCutoff, sizeStatRows } from "./size-stats";

type Money = Pick<SizeRow, "taker_cost" | "taker_pnl_after_fees_high">;

function total(rows: Money[]): Money {
  return {
    taker_cost: rows.reduce((sum, row) => sum + row.taker_cost, 0),
    taker_pnl_after_fees_high: rows.reduce((sum, row) => sum + row.taker_pnl_after_fees_high, 0),
  };
}

const inOrder = (edition: Edition) => [...edition.segments.size_bucket].sort((a, b) => a.sort - b.sort);

// Takers' result after fees on every venue, on the lower fee estimate.
export function combinedSummary(editions: Edition[]): Money {
  return total(editions.map((edition) => edition.summary));
}

// One row per trade size, summed across venues. Empty when the venues do not use the same sizes with the same edges,
// since different sizes cannot be added.
export function combinedSizes(editions: Edition[]): SizeRow[] {
  const [first, ...rest] = editions.map(inOrder);
  if (!first || rest.some((rows) => rows.length !== first.length || rows.some((row, i) => row.bucket !== first[i].bucket || !sameEdge(lowerEdge(row.label), lowerEdge(first[i].label)) || !sameEdge(upperEdge(row.label), upperEdge(first[i].label))))) return [];
  return first.map((row, i) => ({ bucket: row.bucket, label: row.label, sort: row.sort, ...total([row, ...rest.map((rows) => rows[i])]) }));
}

// Two size groups across venues, split at the smallest size from which every combined size came out ahead. Drawn only
// when every venue's own statistics support that same cutoff (a gap whose 95% interval is clear of zero) and every venue on
// its own lost below it and won at or above it. There is no combined interval, because the venues' events are not one sample.
export function combinedGroups(editions: Edition[]): DrawnRow[] | null {
  const sizes = combinedSizes(editions);
  const rates = sizes.map(returnAfterFees);
  const cut = firstAllPositiveIndex(rates);
  if (cut < 0) return null;
  const edge = lowerEdge(sizes[cut].label);
  const supported = editions.every((edition) => edition.size_stats && headlineCutoff(sizeStatRows(edition.size_stats))?.edge === edge);
  if (!supported) return null;
  const sides = (rows: Money[]) => [returnAfterFees(total(rows.slice(0, cut))), returnAfterFees(total(rows.slice(cut)))];
  const agrees = ([under, over]: (number | null)[]) => under !== null && over !== null && under < 0 && over > 0;
  if (!editions.every((edition) => agrees(sides(inOrder(edition))))) return null;
  const [under, over] = sides(sizes);
  return groupBars(edge, under!, over!);
}
