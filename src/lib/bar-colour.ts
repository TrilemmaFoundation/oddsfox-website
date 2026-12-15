// The colour of a bar by its sign: a loss is danger, a gain is success, and exactly zero is neutral. Each caller maps the name to
// its surface's token.
export type SignColour = "danger" | "success" | "neutral";

export function barColour(value: number): SignColour {
  if (value < 0) return "danger";
  if (value > 0) return "success";
  return "neutral";
}

// One linear scale for signed bars drawn from a zero line: where zero sits as a percentage of
// the track, and each value's bar width as a percentage of the full negative-to-positive range.
export function barScale(values: readonly number[]): { zero: number; width: (value: number) => string } {
  const down = Math.max(0, ...values.map((value) => -value));
  const up = Math.max(0, ...values.map((value) => value));
  const range = down + up || 1;
  return { zero: (down / range) * 100, width: (value) => `${(Math.abs(value) / range) * 100}%` };
}
