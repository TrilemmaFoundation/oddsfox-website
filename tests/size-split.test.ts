import { describe, expect, it } from "vitest";
import { firstAllPositiveIndex, lowerEdge, perHundred, sameEdge, upperEdge } from "../src/lib/size-split";

describe("firstAllPositiveIndex", () => {
  it("finds the first index from which every remaining rate is positive", () => {
    expect(firstAllPositiveIndex([-0.2, -0.1, 0.05, 0.1])).toBe(2);
    expect(firstAllPositiveIndex([0.05, 0.1])).toBe(-1);
    expect(firstAllPositiveIndex([-0.2, 0.05, -0.1, 0.1])).toBe(-1);
    // Nulls before the first positive rate are skipped, as in the callers this replaces.
    expect(firstAllPositiveIndex([-0.2, null, 0.1])).toBe(2);
    expect(firstAllPositiveIndex([-0.2, null, 0.1, -0.1])).toBe(-1);
    expect(firstAllPositiveIndex([])).toBe(-1);
  });
});

describe("lowerEdge", () => {
  it.each([
    ["$10-$100", "$10"],
    ["$100–$1k", "$100"],
    ["$1k - $10k", "$1k"],
    ["$25,000 to $50,000", "$25,000"],
    ["$100,000 and over", "$100,000"],
    ["$10k and up", "$10k"],
  ])("gets the cutoff from %s", (label, edge) => {
    expect(lowerEdge(label)).toBe(edge);
  });
});

describe("upperEdge", () => {
  it.each([
    ["Under $10", "Under $10"],
    ["$10 to $25,000", "$25,000"],
    ["$10-$100", "$100"],
    ["$100–$1k", "$1k"],
    ["$25,000 and over", "$25,000"],
    ["$10k and up", "$10k"],
  ])("gets the upper edge from %s", (label, edge) => {
    expect(upperEdge(label)).toBe(edge);
  });
});

describe("sameEdge", () => {
  it("equates amount formats for the same numeric edge and keeps different prefixes apart", () => {
    expect(sameEdge("$1k", "$1,000")).toBe(true);
    expect(sameEdge("Under $10", "Under $10")).toBe(true);
    expect(sameEdge("Under $10", "$10")).toBe(false);
    expect(sameEdge("$25,000", "$25k")).toBe(true);
    expect(sameEdge("$10", "$20")).toBe(false);
  });
});

describe("perHundred", () => {
  it.each([
    [-0.1685849, "About $17 lost for every $100 staked"],
    [-0.16499, "About $16 lost for every $100 staked"],
    [-0.145, "About $15 lost for every $100 staked"],
    [0.285, "About $29 gained for every $100 staked"],
    [0.28499999, "About $28 gained for every $100 staked"],
    [0.025, "About $3 gained for every $100 staked"],
    [0, "Trades under $10 broke even"],
    [-0.001, "Less than $1 lost for every $100 staked"],
    [0.002, "Less than $1 gained for every $100 staked"],
  ] as const)("describes a rate of %d without rounding it first", (rate, expected) => {
    expect(perHundred(rate)).toBe(expected);
  });
});
