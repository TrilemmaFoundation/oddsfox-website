// Pure helpers behind the report's findings. Figures are after fees on the lower fee estimate (taker_pnl_after_fees_high), the
// same end as the landing headline. Each title states its finding from the edition's data, so it stays true for later editions
// and for the test fixture. No JSX here, so these are unit tested.
import type { Edition, Segment, Venue } from "./editions";
import { formatMoney, formatSignedShare } from "./format";
import { drawnRows, priceBucketRange, type DrawnRow, type SizeRow } from "./returns";
import { perHundred } from "./size-split";
import { VENUES } from "./venues";

type Summary = Edition["summary"];

// Whether takers lost after fees, and by how much (the amount is always positive).
export function afterFeesResult(summary: Pick<Summary, "taker_pnl_after_fees_high">): { lost: boolean; amount: number } {
  const result = summary.taker_pnl_after_fees_high;
  return { lost: result < 0, amount: Math.abs(result) };
}

// Where the after-fee loss went. The gross loss before fees goes to the other side of the trade, and the taker fees (low
// estimate) go to the venue. The two add up to the after-fee loss (to the cent, before rounding for display). When takers did not
// lose on both counts, there is no split to show. The kind names the case so callers switch on it
// instead of re-deriving which branch produced the title.
export type MoneySplitFinding =
  | { kind: "split"; parts: { otherSide: number; fees: number }; title: string }
  | { kind: "no-loss" | "ahead" | "broke-even" | "fees-zero"; parts: null; title: string };

export function moneySplitFinding(summary: Summary, venue: Venue): MoneySplitFinding {
  const { name, fees: feeWord } = VENUES[venue];
  const Fees = feeWord[0].toUpperCase() + feeWord.slice(1);
  const total = -summary.taker_pnl_after_fees_high;
  const otherSide = -summary.taker_pnl;
  const fees = summary.taker_fees_low;
  if (total <= 0) return { kind: "no-loss", parts: null, title: "Takers did not lose money after fees" };
  if (otherSide < 0) {
    return {
      kind: "ahead",
      parts: null,
      title: `Before fees, ${name} takers were ahead by ${formatMoney(-otherSide)}. After ${formatMoney(fees)} in ${feeWord}, they were down ${formatMoney(total)}`,
    };
  }
  if (otherSide === 0) return { kind: "broke-even", parts: null, title: `Takers broke even before fees. ${Fees} account for the entire loss` };
  if (fees === 0) return { kind: "fees-zero", parts: null, title: `The entire loss went to traders on the other side. ${Fees} were zero` };
  return {
    kind: "split",
    parts: { otherSide, fees },
    title: `${formatMoney(otherSide)} went to the other side of the trade, ${formatMoney(fees)} to ${name} in fees`,
  };
}

// Use the same unrounded, stake-weighted rate as the chart, even when it displays two larger groups.
export function sizeFinding(segments: SizeRow[]) {
  const rows = drawnRows(segments);
  const small = rows.find((row) => row.bucket === "lt_10");
  const example = small ? {
    headline: perHundred(small.rate),
    detail: `Across trades under $10, the return after fees was ${formatSignedShare(small.rate)}.`,
  } : null;
  return { rows, example };
}

// "01-05" becomes "1 to 5 cents". A bucket key that is not two numbers falls back to its label.
function centsRange(row: DrawnRow): string {
  const range = priceBucketRange(row.bucket);
  return range ? `${range[0]} to ${range[1]} cents` : row.label.toLowerCase();
}

// Entry prices in price order, from the rows that have a return. The title names the price with the lowest return after fees.
export function priceFinding(segments: Segment[]) {
  const rows = drawnRows(segments);
  if (rows.length === 0) return { rows, title: "Return after fees by entry price" };
  const worst = rows.reduce((low, row) => (row.rate < low.rate ? row : low), rows[0]);
  if (worst.rate >= 0) return { rows, title: "No entry price lost money after fees" };
  const cents = centsRange(worst);
  const pct = formatSignedShare(worst.rate);
  // The lowest populated bucket may be expensive when cheaper buckets have no stakes.
  const title = worst.bucket === "01-05"
    ? `Longshots lost the most. Contracts at ${cents} returned ${pct}`
    : `Contracts at ${cents} lost the most, returning ${pct}`;
  return { rows, title, worstBucket: worst.bucket };
}
