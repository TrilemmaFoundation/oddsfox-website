import type { Edition, Venue } from "./editions";

// Anchor and visibility rules shared by the report and methods pages. Both pages prefix a
// venue's parts with its key (kalshi-fees, polymarket-per-100), and links between the pages
// must resolve to the sections the other page actually renders, so the rules live here once.
export function venueAnchor(venue: Venue, part: string): string {
  return `${venue}-${part}`;
}

// Both fee sections answer the fees part, so links from the report do not depend on the
// venue's fee model: the computed-fees section anchors as plain "fees".
export function methodsAnchor(venue: Venue, sectionId: string): string {
  return venueAnchor(venue, sectionId === "fees-computed" ? "fees" : sectionId);
}

// Which of the two fee sections an edition's methods page lists.
export function feeSectionId(edition: Edition | null): "fees" | "fees-computed" {
  return edition && "model" in edition.fees ? "fees-computed" : "fees";
}

export function hasTradeSizeSection(edition: Edition | null): boolean {
  return !!edition?.size_stats?.rows.length;
}

export function hasLimitationsSection(edition: Edition | null): boolean {
  return (edition?.limitations.length ?? 0) > 0;
}
