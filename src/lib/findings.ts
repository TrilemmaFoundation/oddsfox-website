// Pure helpers behind the report's findings. Figures are after fees on the lower fee estimate (taker_pnl_after_fees_high, and
// daily cum_taker_pnl - cum_taker_fees_low), the same end as the landing headline. Each title states its finding from the
// edition's data, so it stays true for later editions and for the test fixture. No JSX here, so these are unit tested.
import type { Edition, Segment } from "@/lib/editions";
import { formatDate, formatMoneyWhole, formatSignedShare } from "@/lib/format";
import { chartTitle, sizeSplit } from "@/lib/size-split";

type Summary = Edition["summary"];
type DailyRow = Edition["daily"][number];

// Result after fees divided by what takers paid. Zero when nothing was paid.
export function returnAfterFees(row: Pick<Segment, "taker_cost" | "taker_pnl_after_fees_high">): number {
  return row.taker_cost > 0 ? row.taker_pnl_after_fees_high / row.taker_cost : 0;
}

export type ReturnRow = { bucket: string; label: string; trades: number; cost: number; net: number; rate: number };

// Segments in price or dimension order, with what was staked, the result after fees and the return.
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

// The segment with the lowest return after fees, among segments where something was staked.
export function worstReturn(segments: Segment[]): Segment | null {
  return segments
    .filter((s) => s.taker_cost > 0)
    .reduce<Segment | null>((low, s) => (!low || returnAfterFees(s) < returnAfterFees(low) ? s : low), null);
}

// The bucket to highlight in a breakdown: its lowest return after fees, when that return is a loss.
export function worstBucket(segments: Segment[]): string | null {
  const worst = worstReturn(segments);
  return worst && returnAfterFees(worst) < 0 ? worst.bucket : null;
}

// Segments with the largest after-fee loss first.
export function byAfterFeeLoss(rows: Segment[]): Segment[] {
  return [...rows].sort((a, b) => a.taker_pnl_after_fees_high - b.taker_pnl_after_fees_high);
}

// Where the after-fee loss went. The gross loss before fees goes to the other side of the trade, and the taker fees (low
// estimate) go to Kalshi. The two add up to the after-fee loss. Maker fees come out of the other side's share.
export function moneySplitFinding(summary: Summary) {
  const total = -summary.taker_pnl_after_fees_high;
  const otherSide = -summary.taker_pnl;
  const fees = summary.taker_fees_low;
  return {
    parts: { total, otherSide, fees },
    title: `${formatMoneyWhole(otherSide)} went to the other side of the trade, ${formatMoneyWhole(fees)} to Kalshi in fees`,
  };
}

export function sizeFinding(segments: Segment[]) {
  const split = sizeSplit(segments);
  return { rows: split.rows, title: chartTitle(split), highlight: split.winner?.bucket ?? null };
}

// "01-05" becomes "1 to 5 cents". A bucket key that is not two numbers falls back to its label.
function centsRange(row: Segment): string {
  const [low, high] = row.bucket.split("-").map(Number);
  return Number.isInteger(low) && Number.isInteger(high) ? `${low} to ${high} cents` : row.label.toLowerCase();
}

// Entry prices in price order. The worst is the price bucket with the lowest return after fees.
export function priceFinding(segments: Segment[]) {
  const rows = returnRows(segments);
  const worst = worstReturn(segments);
  if (!worst || returnAfterFees(worst) >= 0) {
    return { rows, title: "No entry price lost money after fees", highlight: null };
  }
  const cents = centsRange(worst);
  const pct = formatSignedShare(returnAfterFees(worst));
  const lowest = worst.sort === Math.min(...segments.map((s) => s.sort));
  const title = lowest
    ? `Longshots lost most: contracts at ${cents} returned ${pct}`
    : `Contracts at ${cents} lost most: they returned ${pct}`;
  return { rows, title, highlight: worst.bucket };
}

// Up to five matches with the largest loss after fees, most loss first.
export function matchFinding(segments: Segment[]) {
  const top = byAfterFeeLoss(segments)
    .filter((row) => row.taker_pnl_after_fees_high < 0)
    .slice(0, 5);
  const first = top[0];
  return {
    top,
    title: first ? `${first.label} cost traders the most` : "No match cost traders money after fees",
    highlight: first?.bucket ?? null,
  };
}

export type DayResult = { period_start: string; date: string; trades: number; cost: number; net: number; cum: number };

// Daily rows after fees. The chart starts at the first row where trading reaches 1% of the total staked, so the flat run of
// early trading is trimmed. The worst day is the day with the largest result after fees, within the charted period.
export function dailyFinding(summary: Summary, daily: DailyRow[]) {
  const days: DayResult[] = daily.map((row) => ({
    period_start: row.period_start,
    date: row.date,
    trades: row.trades,
    cost: row.taker_cost,
    net: row.taker_pnl - row.taker_fees_low,
    cum: row.cum_taker_pnl - row.cum_taker_fees_low,
  }));
  const target = 0.01 * summary.taker_cost;
  let running = 0;
  let first = 0;
  for (let i = 0; i < days.length; i++) {
    running += days[i].cost;
    if (running >= target) {
      first = i;
      break;
    }
  }
  const active = days.slice(first);
  const worst = active.reduce<DayResult | null>((low, day) => (!low || day.net < low.net ? day : low), null);
  const lost = worst !== null && worst.net < 0;
  return {
    days,
    active,
    // Set only when earlier rows were trimmed: the date the chart starts on.
    startsOn: first > 0 ? active[0].period_start : null,
    worst: lost ? worst : null,
    title: lost ? `The worst day was ${formatDate(worst.date)}` : "No day lost money after fees",
  };
}
