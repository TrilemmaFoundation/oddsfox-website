import { returnRows, type ReturnRow } from "./returns";
import type { Segment } from "./editions";

type SizeSplit = {
  rows: ReturnRow[];
  // Set when exactly one trade size came out ahead after fees.
  winner: ReturnRow | null;
  // The one row to mark in gold: the winner, or when none came out ahead, the size with the lowest return.
  highlight: string | null;
};

// Result after fees for each trade size, using the lower fee estimate (the same end the report's headline loss uses).
export function sizeSplit(segments: Segment[]): SizeSplit {
  const rows = returnRows(segments);
  const ahead = rows.filter((r) => r.net > 0);
  const winner = ahead.length === 1 ? ahead[0] : null;
  const lowest = rows.reduce<ReturnRow | null>(
    (low, row) => (row.rate !== null && (low?.rate == null || row.rate < low.rate) ? row : low),
    null,
  );
  return { rows, winner, highlight: winner?.bucket ?? lowest?.bucket ?? null };
}

// The chart's title states its finding. Segment labels start with a capital ("Under $10"), so the first letter is lowered.
export function chartTitle(split: SizeSplit): string {
  if (split.rows.length === 0) return "Return after fees by trade size";
  if (split.winner) {
    const label = split.winner.label;
    return `Only trades of ${label.charAt(0).toLowerCase()}${label.slice(1)} came out ahead`;
  }
  if (split.rows.every((row) => row.net < 0)) return "Every trade size lost money after fees";
  return "Return after fees by trade size";
}
