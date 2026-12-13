import { drawnRows, type DrawnRow } from "./returns";
import type { Segment } from "./editions";

type SizeSplit = {
  rows: DrawnRow[];
  // Set when exactly one trade size came out ahead after fees. Only a return above zero counts as ahead.
  winner: DrawnRow | null;
};

// Result after fees for each trade size, using the lower fee estimate (the same end the report's headline loss uses).
export function sizeSplit(segments: Segment[]): SizeSplit {
  const rows = drawnRows(segments);
  const ahead = rows.filter((row) => row.rate > 0);
  return { rows, winner: ahead.length === 1 ? ahead[0] : null };
}

// The chart's title states its finding. Segment labels start with a capital ("Under $10"), so the first letter is lowered.
export function chartTitle(split: SizeSplit): string {
  if (split.rows.length === 0) return "Return after fees by trade size";
  if (split.winner) {
    const label = split.winner.label;
    return `Only trades of ${label.charAt(0).toLowerCase()}${label.slice(1)} came out ahead`;
  }
  // Every size from some point up came out ahead and none below it did. The edition has trade sizes, not who traded, so trade
  // size stands in for retail and institutions here.
  const first = split.rows.findIndex((row) => row.rate > 0);
  if (first > 0 && split.rows.slice(first).every((row) => row.rate > 0)) {
    return "Institutions beat retail";
  }
  if (split.rows.every((row) => row.rate < 0)) return "Every trade size lost money after fees";
  return "Return after fees by trade size";
}
