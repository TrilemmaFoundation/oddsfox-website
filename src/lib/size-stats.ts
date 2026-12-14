// Pure helpers behind the report's statistics on return by trade size. The pipeline supplies each return with a standard error
// clustered on events (trades on one match or event are correlated); the 95% interval and the wording are derived here.
import type { Edition } from "./editions";
import type { DrawnRow } from "./returns";
import { lowerEdge } from "./size-split";

type SizeStats = NonNullable<Edition["size_stats"]>;

// Normal 95%.
const Z = 1.96;
// Below this many events the normal interval is too narrow to trust, so none is shown.
export const MIN_CLUSTERS = 30;

export type Estimate = {
  clusters: number;
  rate: number;
  // Null when there were too few events for an interval.
  low: number | null;
  high: number | null;
  // The interval excludes zero, so the sign of the return is not explained by chance.
  clear: boolean;
};

// A size used as the cutoff between large and small trades: the return at or over it and below it, and the gap between the
// two sides with its interval. The smallest size has nothing below it, so it has no cutoff.
export type Cutoff = { edge: string; label: string; over: number; under: number; gap: Estimate };

export type SizeStatRow = {
  bucket: string;
  label: string;
  own: Estimate;
  andOver: Estimate;
  priceMix: number;
  excess: number;
  cutoff: Cutoff | null;
};

export function estimate(clusters: number, rate: number, stdError: number | null): Estimate {
  if (stdError === null || clusters < MIN_CLUSTERS) return { clusters, rate, low: null, high: null, clear: false };
  const low = rate - Z * stdError;
  const high = rate + Z * stdError;
  return { clusters, rate, low, high, clear: low > 0 || high < 0 };
}

export function sizeStatRows(stats: SizeStats): SizeStatRow[] {
  return [...stats.rows]
    .sort((a, b) => a.sort - b.sort)
    .map((row) => ({
      bucket: row.bucket,
      label: row.label,
      own: estimate(row.clusters, row.return, row.std_error),
      andOver: estimate(row.over_clusters, row.over_return, row.over_std_error),
      priceMix: row.price_mix_return,
      excess: row.return - row.price_mix_return,
      // "$25,000 to $50,000" names the cutoff "$25,000 and over". The gap rests on the events that had large trades.
      cutoff:
        row.under_return === null || row.gap === null
          ? null
          : {
              edge: lowerEdge(row.label),
              label: `${lowerEdge(row.label)} and over`,
              over: row.over_return,
              under: row.under_return,
              gap: estimate(row.over_clusters, row.gap, row.gap_std_error),
            },
    }));
}

// The cutoff between retail and whales: the smallest size from which every size came out ahead, when no smaller size
// did. It counts only when large trades beat small ones by a gap whose 95% interval is clear of zero. The landing title, its
// two bars and the statistics title all use this one test.
export function headlineCutoff(rows: SizeStatRow[]): Cutoff | null {
  const first = rows.findIndex((row) => row.own.rate > 0);
  if (first <= 0 || !rows.slice(first).every((row) => row.own.rate > 0)) return null;
  const cutoff = rows[first].cutoff;
  return cutoff && cutoff.gap.clear && cutoff.gap.rate > 0 ? cutoff : null;
}

// Whether the edition supports the retail and whale reading. False for an edition with no statistics.
export function whalesBeatRetail(stats: SizeStats | undefined): boolean {
  return stats !== undefined && headlineCutoff(sizeStatRows(stats)) !== null;
}

// The landing chart's two bars: every trade under the headline cutoff as retail, every trade at or over it as whales.
// Null when the edition has no statistics or no such cutoff, and the landing page then draws one bar per size.
export type GroupRow = DrawnRow & { detail: string };

// A group's name with what its trades did after fees: "Retail lost", "Whales won".
function named(group: string, rate: number): string {
  return `${group} ${rate < 0 ? "lost" : rate > 0 ? "won" : "broke even"}`;
}

export function retailWhaleBars(stats: SizeStats | undefined): GroupRow[] | null {
  const cutoff = stats ? headlineCutoff(sizeStatRows(stats)) : null;
  if (!cutoff) return null;
  return groupBars(cutoff.edge, cutoff.under, cutoff.over);
}

export function groupBars(edge: string, under: number, over: number): GroupRow[] {
  return [
    { bucket: "retail", label: named("Retail", under), detail: `Trades under ${edge}`, rate: under },
    { bucket: "whales", label: named("Whales", over), detail: `Trades of ${edge} and over`, rate: over },
  ];
}

const points = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const signedPoints = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero" });

// A difference between two returns, in percentage points, e.g. +12.1 pts.
export function formatPoints(value: number): string {
  return `${signedPoints.format(value * 100)} pts`;
}

// The title states the gap between large and small trades only when its interval is clear of zero.
export function statsTitle(rows: SizeStatRow[]): string {
  const cutoff = headlineCutoff(rows);
  if (cutoff) return `Trades of ${cutoff.label} beat smaller trades by ${points.format(cutoff.gap.rate * 100)} points`;
  return "Return by trade size, with margins of error";
}

// What the single-size intervals show, or null when the picture is mixed. Each wording applies only when true of every row.
export function certaintyNote(rows: SizeStatRow[]): string | null {
  const losers = rows.filter((row) => row.own.rate < 0);
  const winners = rows.filter((row) => row.own.rate > 0);
  // A size with too few events has no interval, so nothing can be said about every size.
  if (rows.some((row) => row.own.low === null)) return null;
  if (losers.length === 0 || winners.length === 0 || !losers.every((row) => row.own.clear)) return null;
  if (winners.every((row) => !row.own.clear)) {
    return "For individual trade sizes, the losses are statistically clear and the gains are not. Every size with a gain has a 95% interval that includes zero.";
  }
  if (winners.every((row) => row.own.clear)) return "Taken one size at a time, both the losses and the gains are statistically clear.";
  return null;
}

const twoDecimals = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: "exceptZero" });

// A correlation coefficient, e.g. +0.21. Null (too little data) reads as "not available".
export function formatCorrelation(value: number | null): string {
  return value === null ? "not available" : twoDecimals.format(value);
}
