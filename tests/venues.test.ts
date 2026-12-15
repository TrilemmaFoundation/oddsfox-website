import { describe, expect, it, vi } from "vitest";

vi.mock("../src/lib/editions", async (importOriginal) => {
  const original = await importOriginal<typeof import("../src/lib/editions")>();
  return { ...original, currentEdition: vi.fn() };
});

import { currentEdition, type Edition, type Venue } from "../src/lib/editions";
import { shownVenues, venueEdition, venuesWithEditions } from "../src/lib/venues";

const mockedCurrentEdition = vi.mocked(currentEdition);
const editionOf = (venue: Venue): Edition => ({ venue, edition_id: `${venue}-2026-01-01` }) as Edition;

describe("venueEdition", () => {
  it("returns the edition catalogued under the venue's own key", () => {
    mockedCurrentEdition.mockReturnValue(editionOf("kalshi"));
    expect(venueEdition("kalshi")?.venue).toBe("kalshi");
  });

  it("passes through no current edition", () => {
    mockedCurrentEdition.mockReturnValue(null);
    expect(venueEdition("kalshi")).toBeNull();
    expect(venueEdition("polymarket")).toBeNull();
  });

  it("refuses an edition whose venue disagrees with its catalogue key", () => {
    mockedCurrentEdition.mockReturnValue(editionOf("polymarket"));
    expect(() => venueEdition("kalshi")).toThrow(/listed under .* but its venue is polymarket/);
  });
});

describe("venuesWithEditions", () => {
  it("lists only venues that have an edition, unlike shownVenues", () => {
    const kalshi = editionOf("kalshi");
    const polymarket = editionOf("polymarket");
    expect(venuesWithEditions({ kalshi: null, polymarket: null })).toEqual([]);
    expect(venuesWithEditions({ kalshi, polymarket: null })).toEqual(["kalshi"]);
    expect(venuesWithEditions({ kalshi: null, polymarket })).toEqual(["polymarket"]);
    expect(venuesWithEditions({ kalshi, polymarket })).toEqual(["kalshi", "polymarket"]);
  });
});

describe("shownVenues", () => {
  it("always shows Kalshi and shows Polymarket only with an edition", () => {
    const kalshi = editionOf("kalshi");
    const polymarket = editionOf("polymarket");
    expect(shownVenues({ kalshi: null, polymarket: null })).toEqual(["kalshi"]);
    expect(shownVenues({ kalshi, polymarket: null })).toEqual(["kalshi"]);
    expect(shownVenues({ kalshi: null, polymarket })).toEqual(["kalshi", "polymarket"]);
    expect(shownVenues({ kalshi, polymarket })).toEqual(["kalshi", "polymarket"]);
  });
});
