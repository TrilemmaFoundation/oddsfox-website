import { describe, expect, it } from "vitest";
import type { Segment } from "../src/lib/editions";
import { chartTitle, sizeSplit } from "../src/lib/size-split";

// Only the fields sizeSplit reads; the rest of a Segment does not affect it.
function segment(bucket: string, sort: number, trades: number, taker_cost: number, net: number): Segment {
  return { bucket, label: bucket, sort, trades, taker_cost, taker_pnl_after_fees_high: net } as Segment;
}

describe("sizeSplit", () => {
  it("orders rows by sort and divides the result after fees by taker cost", () => {
    const split = sizeSplit([segment("big", 1, 10, 1_000, 20), segment("small", 0, 90, 200, -50)]);
    expect(split.rows.map((r) => r.bucket)).toEqual(["small", "big"]);
    expect(split.rows[0].rate).toBeCloseTo(-0.25);
    expect(split.rows[1].rate).toBeCloseTo(0.02);
  });

  it("names the single size that came out ahead", () => {
    const split = sizeSplit([segment("a", 0, 90, 200, -50), segment("b", 1, 30, 400, -10), segment("c", 2, 10, 1_000, 20)]);
    expect(split.winner?.bucket).toBe("c");
  });

  it("names no winner when none or several sizes came out ahead", () => {
    expect(sizeSplit([segment("a", 0, 90, 200, -50), segment("b", 1, 10, 100, -1)]).winner).toBeNull();
    expect(sizeSplit([segment("a", 0, 90, 200, 5), segment("b", 1, 10, 100, 1)]).winner).toBeNull();
  });

  it("gives no return when nothing was paid, so the row has no bar", () => {
    expect(sizeSplit([segment("a", 0, 10, 0, 0)]).rows[0].rate).toBeNull();
  });

  it("has no rows when there are no segments", () => {
    expect(sizeSplit([])).toEqual({ rows: [], winner: null, highlight: null });
  });
});

describe("sizeSplit highlight", () => {
  it("marks the one size that came out ahead", () => {
    expect(sizeSplit([segment("a", 0, 90, 200, -50), segment("b", 1, 10, 100, 20)]).highlight).toBe("b");
  });

  it("marks the lowest return when no size came out ahead, and nothing when none was staked", () => {
    expect(sizeSplit([segment("a", 0, 90, 200, -50), segment("b", 1, 10, 100, -1)]).highlight).toBe("a");
    expect(sizeSplit([segment("a", 0, 0, 0, 0)]).highlight).toBeNull();
  });
});

describe("chartTitle", () => {
  it("gives the neutral title for no rows, rather than claiming every size lost", () => {
    expect(chartTitle(sizeSplit([]))).toBe("Return after fees by trade size");
  });
});
