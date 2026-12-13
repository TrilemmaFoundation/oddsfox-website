// The colour of a bar by its sign: a loss is danger, a gain is success, and exactly zero is neutral. Each caller maps the name to
// its surface's token.
export type SignColour = "danger" | "success" | "neutral";

export function barColour(value: number): SignColour {
  if (value < 0) return "danger";
  if (value > 0) return "success";
  return "neutral";
}
