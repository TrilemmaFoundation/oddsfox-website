import { describe, expect, it } from "vitest";
import { scanTitleCase, toChicagoTitleCase } from "../scripts/check-title-case.mjs";

describe("Chicago title case", () => {
  it("capitalizes major words and lowercases minor words", () => {
    expect(toChicagoTitleCase("How to read the figures")).toBe("How to Read the Figures");
    expect(toChicagoTitleCase("Download and verify the data")).toBe("Download and Verify the Data");
    expect(toChicagoTitleCase("Who loses money on prediction markets")).toBe(
      "Who Loses Money on Prediction Markets",
    );
    expect(toChicagoTitleCase("Returns by trade size")).toBe("Returns by Trade Size");
  });

  it("capitalizes auxiliary verbs and four-plus-letter prepositions", () => {
    expect(toChicagoTitleCase("How fees are estimated")).toBe("How Fees Are Estimated");
    expect(toChicagoTitleCase("How trade size is used")).toBe("How Trade Size Is Used");
    expect(toChicagoTitleCase("What we know about people")).toBe("What We Know About People");
    expect(toChicagoTitleCase("Limits of the data")).toBe("Limits of the Data");
    expect(toChicagoTitleCase("Fees turned a profit into a loss")).toBe(
      "Fees Turned a Profit into a Loss",
    );
  });

  it("always capitalizes the first and last word", () => {
    expect(toChicagoTitleCase("the price per")).toBe("The Price Per");
    expect(toChicagoTitleCase("Page not found")).toBe("Page Not Found");
    expect(toChicagoTitleCase("methods")).toBe("Methods");
  });

  it("capitalizes the first word after a colon", () => {
    expect(toChicagoTitleCase("methods: the data by venue")).toBe("Methods: The Data by Venue");
    expect(toChicagoTitleCase("Methods: 2026 FIFA World Cup")).toBe("Methods: 2026 FIFA World Cup");
  });

  it("preserves proper nouns, acronyms, digits, and amounts", () => {
    expect(toChicagoTitleCase("Why OddsFox exists")).toBe("Why OddsFox Exists");
    expect(toChicagoTitleCase("2026 FIFA World Cup report")).toBe("2026 FIFA World Cup Report");
    expect(toChicagoTitleCase("What the result per $100 means")).toBe(
      "What the Result per $100 Means",
    );
    expect(toChicagoTitleCase("OddsFox by Trilemma Foundation")).toBe(
      "OddsFox by Trilemma Foundation",
    );
  });

  it("lowercases wrongly capitalized minor words", () => {
    expect(toChicagoTitleCase("Returns By Trade Size")).toBe("Returns by Trade Size");
    expect(toChicagoTitleCase("Code Of Conduct")).toBe("Code of Conduct");
  });

  it("handles hyphenated compounds part by part", () => {
    expect(toChicagoTitleCase("a state-of-the-art method")).toBe("A State-of-the-Art Method");
  });

  it("leaves compliant titles unchanged", () => {
    for (const title of ["Statistical Evidence", "Correlations", "Wallet Counts", "Set Up"]) {
      expect(toChicagoTitleCase(title)).toBe(title);
    }
  });
});

describe("title case scan", () => {
  it("finds no violations in the repository", () => {
    expect(scanTitleCase(process.cwd())).toEqual([]);
  });
});
