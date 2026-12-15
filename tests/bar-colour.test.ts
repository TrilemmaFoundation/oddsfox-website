import { describe, expect, it } from "vitest";
import { barColour, barScale } from "../src/lib/bar-colour";

describe("barColour", () => {
  it("colours a loss danger, a gain success, and exactly zero neutral", () => {
    expect(barColour(-0.184)).toBe("danger");
    expect(barColour(0.018)).toBe("success");
    expect(barColour(0)).toBe("neutral");
  });
});

describe("barScale", () => {
  it("places zero by the larger side and widths each bar against the full range", () => {
    const scale = barScale([-0.2, 0.1]);
    expect(scale.zero).toBeCloseTo((0.2 / 0.3) * 100, 10);
    expect(Number.parseFloat(scale.width(-0.2))).toBeCloseTo((0.2 / 0.3) * 100, 10);
    expect(scale.width(0)).toBe("0%");
  });

  it("falls back to a unit range when every value is zero or absent", () => {
    expect(barScale([]).zero).toBe(0);
    expect(barScale([0, 0]).width(0)).toBe("0%");
  });
});
