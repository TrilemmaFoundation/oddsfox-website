import { describe, expect, it } from "vitest";
import { formatCount, formatDollars, formatMoney, formatMoneyRange, formatShare } from "../src/lib/format";

describe("formatting", () => {
  it("formats money in compact units", () => {
    expect(formatMoney(209_412_000)).toBe("$209.4M");
    expect(formatMoney(1_234)).toBe("$1.2K");
    expect(formatMoney(-215_200_000)).toBe("-$215.2M");
  });

  it("formats whole dollars for tables", () => {
    expect(formatDollars(-8_359_659.06)).toBe("-$8,359,659");
  });

  it("formats a money range, or says about when both ends round alike", () => {
    expect(formatMoneyRange(-220_100_000, -215_200_000)).toBe("-$220.1M to -$215.2M");
    expect(formatMoneyRange(12_202_695, 12_203_643)).toBe("about $12.2M");
    expect(formatMoneyRange(-340_300_000, -340_010_000)).toBe("-$340.3M to -$340.0M");
    expect(formatMoneyRange(-340_010_000, -339_990_000)).toBe("about -$340M");
  });

  it("formats shares as percentages with one decimal", () => {
    expect(formatShare(0.523456)).toBe("52.3%");
  });

  it("groups counts", () => {
    expect(formatCount(1_234_567)).toBe("1,234,567");
  });
});
