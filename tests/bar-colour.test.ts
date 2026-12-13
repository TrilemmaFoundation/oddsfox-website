import { describe, expect, it } from "vitest";
import { barColour } from "../src/lib/bar-colour";

describe("barColour", () => {
  it("colours a loss danger, a gain success, and exactly zero neutral", () => {
    expect(barColour(-0.184)).toBe("danger");
    expect(barColour(0.018)).toBe("success");
    expect(barColour(0)).toBe("neutral");
  });
});
