// Pure helpers behind the report's findings. Figures are after fees on the lower fee estimate (taker_pnl_after_fees_high), the
// same end as the landing headline. Each title states its finding from the edition's data, so it stays true for later editions
// and for the test fixture. No JSX here, so these are unit tested.
import type { Edition, Segment } from "./editions";
import { formatMoney, formatSignedShare } from "./format";
import { drawnRows, type DrawnRow } from "./returns";
import { chartTitle, sizeSplit } from "./size-split";
import { institutionsBeatRetail } from "./size-stats";

type Summary = Edition["summary"];

// Whether takers lost after fees, and by how much (the amount is always positive).
export function afterFeesResult(summary: Summary): { lost: boolean; amount: number } {
  const result = summary.taker_pnl_after_fees_high;
  return { lost: result < 0, amount: Math.abs(result) };
}

// Where the after-fee loss went. The gross loss before fees goes to the other side of the trade, and the taker fees (low
// estimate) go to Kalshi. The two add up to the after-fee loss (to the cent, before rounding for display). When takers did not
// lose on both counts, there is no split to show.
export function moneySplitFinding(summary: Summary) {
  const total = -summary.taker_pnl_after_fees_high;
  const otherSide = -summary.taker_pnl;
  const fees = summary.taker_fees_low;
  if (total <= 0) return { parts: null, title: "Takers did not lose money after fees" };
  if (otherSide <= 0) return { parts: null, title: "Takers gained before fees and lost after them" };
  return {
    parts: { otherSide, fees },
    title: `${formatMoney(otherSide)} went to the other side of the trade, ${formatMoney(fees)} to Kalshi in fees`,
  };
}

export function sizeFinding(segments: Segment[], stats?: Edition["size_stats"]) {
  const split = sizeSplit(segments);
  return { rows: split.rows, title: chartTitle(split, institutionsBeatRetail(stats)) };
}

// "01-05" becomes "1 to 5 cents". A bucket key that is not two numbers falls back to its label.
function centsRange(row: DrawnRow): string {
  const [low, high] = row.bucket.split("-").map(Number);
  return Number.isInteger(low) && Number.isInteger(high) ? `${low} to ${high} cents` : row.label.toLowerCase();
}

// Entry prices in price order, from the rows that have a return. The title names the price with the lowest return after fees.
export function priceFinding(segments: Segment[]) {
  const rows = drawnRows(segments);
  if (rows.length === 0) return { rows, title: "Return after fees by entry price" };
  const worst = rows.reduce((low, row) => (row.rate < low.rate ? row : low), rows[0]);
  if (worst.rate >= 0) return { rows, title: "No entry price lost money after fees" };
  const cents = centsRange(worst);
  const pct = formatSignedShare(worst.rate);
  const cheapest = worst.bucket === rows[0].bucket;
  const title = cheapest
    ? `Longshots lost most: contracts at ${cents} returned ${pct}`
    : `Contracts at ${cents} lost most: they returned ${pct}`;
  return { rows, title };
}
