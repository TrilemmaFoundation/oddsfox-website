import { describe, expect, it } from "vitest";
import {
  compactTradeSize,
  formatCount,
  formatDate,
  formatMoney,
  formatMoneyRange,
  formatMoneyWhole,
  formatShare,
  formatShareTwo,
  formatSignedShare,
} from "../src/lib/format";

describe("formatting", () => {
  it("shortens trade sizes without rounding the boundaries", () => {
    expect(compactTradeSize("$25,000 to $50,000")).toBe("$25k–$50k");
    expect(compactTradeSize("$100,000 and over")).toBe("$100k+");
    expect(compactTradeSize("$10k and up")).toBe("$10k+");
    expect(compactTradeSize("$1,250 to $1,000,000")).toBe("$1,250–$1,000,000");
    expect(compactTradeSize("Under $10")).toBe("Under $10");
  });

  it("formats money in compact units", () => {
    expect(formatMoney(209_412_000)).toBe("$209.4M");
    expect(formatMoney(1_234)).toBe("$1.2K");
    expect(formatMoney(-215_200_000)).toBe("-$215.2M");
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

  it("formats a share to two decimals, so 99.99% does not round to 100%", () => {
    expect(formatShareTwo(0.999877)).toBe("99.99%");
    expect(formatShareTwo(0.9994)).toBe("99.94%");
    expect(formatShareTwo(0.99996)).toBe("99.99%");
    expect(formatShareTwo(1)).toBe("100.00%");
  });

  it("formats a signed rate with its sign", () => {
    expect(formatSignedShare(0.01752)).toBe("+1.8%");
    expect(formatSignedShare(-0.1847)).toBe("-18.5%");
    expect(formatSignedShare(0)).toBe("0%");
  });

  it("formats headline money in compact units with no decimals", () => {
    expect(formatMoneyWhole(339_962_087.5)).toBe("$340M");
    expect(formatMoneyWhole(20_557_707.46)).toBe("$21M");
  });

  it("groups counts", () => {
    expect(formatCount(1_234_567)).toBe("1,234,567");
  });

  it("formats a UTC calendar date in words, from a date or an ISO timestamp", () => {
    expect(formatDate("2026-07-19")).toBe("19 July 2026");
    expect(formatDate("2026-05-01T01:02:45Z")).toBe("1 May 2026");
    expect(formatDate("2026-12-12T23:59:59Z")).toBe("12 December 2026");
  });

  it("converts an offset timestamp to its UTC date instead of keeping the writer's local date", () => {
    expect(formatDate("2026-07-20T01:00:00+05:00")).toBe("19 July 2026");
    expect(formatDate("2026-07-20T01:00:00+05")).toBe("19 July 2026");
    expect(formatDate("2026-07-19T23:30:00-02:00")).toBe("20 July 2026");
    expect(formatDate("2026-07-20T01:00:00")).toBe("20 July 2026");
  });
});
