// Pure helpers behind the report's findings. Figures are after fees on the lower fee estimate (taker_pnl_after_fees_high, and
// daily cum_taker_pnl - cum_taker_fees_low), the same end as the landing headline. Each title states its finding from the
// edition's data, so it stays true for later editions and for the test fixture. No JSX here, so these are unit tested.
import type { Edition, Segment } from "./editions";
import { formatDate, formatMoney, formatSignedShare } from "./format";
import { returnAfterFees, returnRows } from "./returns";
import { chartTitle, sizeSplit } from "./size-split";

type Summary = Edition["summary"];
type DailyRow = Edition["daily"][number];

// Whether takers lost after fees, and by how much (the amount is always positive).
export function afterFeesResult(summary: Summary): { lost: boolean; amount: number } {
  const result = summary.taker_pnl_after_fees_high;
  return { lost: result < 0, amount: Math.abs(result) };
}

// Segments with the largest after-fee loss first.
export function byAfterFeeLoss(rows: Segment[]): Segment[] {
  return [...rows].sort((a, b) => a.taker_pnl_after_fees_high - b.taker_pnl_after_fees_high);
}

// The segment with the lowest return after fees, among segments where something was staked.
export function worstReturn(segments: Segment[]): { segment: Segment; rate: number } | null {
  let worst: { segment: Segment; rate: number } | null = null;
  for (const segment of segments) {
    const rate = returnAfterFees(segment);
    if (rate === null) continue;
    if (!worst || rate < worst.rate) worst = { segment, rate };
  }
  return worst;
}

// Where the after-fee loss went. The gross loss before fees goes to the other side of the trade, and the taker fees (low
// estimate) go to Kalshi. The two add up to the after-fee loss (to the cent, before rounding for display). Maker fees come
// out of the other side's share. When takers did not lose on both counts, there is no split to show.
export function moneySplitFinding(summary: Summary) {
  const total = -summary.taker_pnl_after_fees_high;
  const otherSide = -summary.taker_pnl;
  const fees = summary.taker_fees_low;
  if (total <= 0) return { parts: null, title: "Takers came out ahead after fees" };
  if (otherSide <= 0) return { parts: null, title: "Takers gained before fees and lost after them" };
  return {
    parts: { total, otherSide, fees },
    title: `${formatMoney(otherSide)} went to the other side of the trade, ${formatMoney(fees)} to Kalshi in fees`,
  };
}

// The trade-size chart is marked in gold on the size that came out ahead, or on the lowest return when none did.
export function sizeFinding(segments: Segment[]) {
  const split = sizeSplit(segments);
  return { rows: split.rows, title: chartTitle(split), highlight: split.highlight };
}

// "01-05" becomes "1 to 5 cents". A bucket key that is not two numbers falls back to its label.
function centsRange(row: Segment): string {
  const [low, high] = row.bucket.split("-").map(Number);
  return Number.isInteger(low) && Number.isInteger(high) ? `${low} to ${high} cents` : row.label.toLowerCase();
}

// Entry prices in price order. The worst is the price bucket with the lowest return after fees, and it is marked in gold.
export function priceFinding(segments: Segment[]) {
  const rows = returnRows(segments);
  const worst = worstReturn(segments);
  if (!worst) return { rows, title: "Return after fees by entry price", highlight: null };
  if (worst.rate >= 0) return { rows, title: "No entry price lost money after fees", highlight: worst.segment.bucket };
  const cents = centsRange(worst.segment);
  const pct = formatSignedShare(worst.rate);
  const lowest = worst.segment.sort === Math.min(...segments.map((s) => s.sort));
  const title = lowest
    ? `Longshots lost most: contracts at ${cents} returned ${pct}`
    : `Contracts at ${cents} lost most: they returned ${pct}`;
  return { rows, title, highlight: worst.segment.bucket };
}

// Up to five matches with the largest loss after fees, most loss first. With no match rows at all, there is no finding
// (title null); with rows but no loss, the finding says so and has no chart.
export function matchFinding(segments: Segment[]) {
  if (segments.length === 0) return { top: [] as Segment[], title: null, highlight: null };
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

type DayResult = { period_start: string; date: string; trades: number; cost: number; net: number; cum: number };

// A single day, or a merged period written as "2 to 4 May 2026" when both ends share a month. Dates are YYYY-MM-DD.
export function periodText(start: string, end: string): string {
  if (start === end) return formatDate(end);
  const [startYear, startMonth] = start.split("-");
  const [endYear, endMonth] = end.split("-");
  if (startYear === endYear && startMonth === endMonth) return `${Number(start.slice(8, 10))} to ${formatDate(end)}`;
  return `${formatDate(start)} to ${formatDate(end)}`;
}

// Daily rows after fees. The chart starts at the first row where trading reaches 1% of the total staked, so the flat run of
// early trading is trimmed. The worst day or period is the one with the largest result after fees over all the rows; the
// chart marks it only when it falls inside the charted period. The label summarises the chart for screen readers, and the
// final figure is printed under it.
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
  const worstIndex = days.reduce((low, day, i) => (low < 0 || day.net < days[low].net ? i : low), -1);
  const worst = worstIndex >= 0 ? days[worstIndex] : null;
  const lost = worst !== null && worst.net < 0;
  const merged = lost && worst.period_start !== worst.date;
  const when = lost ? periodText(worst.period_start, worst.date) : "";
  const start = active[0];
  const end = active[active.length - 1];
  const lowest = active.reduce((low, day) => (day.cum < low.cum ? day : low), active[0]);
  return {
    days,
    active,
    // Set only when earlier rows were trimmed: the period the chart starts on.
    startsOn: first > 0 ? start.period_start : null,
    worst: lost ? worst : null,
    // The worst row, but only when it is charted (the gold dot).
    worstCharted: lost && worstIndex >= first ? worst : null,
    title: lost ? `The worst ${merged ? "period" : "day"} was ${when}` : "No day lost money after fees",
    final: `Ends at ${formatMoney(end.cum)}`,
    label: `Cumulative result after fees from ${formatDate(start.period_start)} to ${formatDate(end.date)}. It ends at ${formatMoney(end.cum)}; its lowest point is ${formatMoney(lowest.cum)} on ${formatDate(lowest.date)}.`,
  };
}
