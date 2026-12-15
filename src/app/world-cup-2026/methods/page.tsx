import type { Metadata } from "next";
import { WorldCupMethods } from "@/components/world-cup-methods";
import { shownVenues, VENUES, venueEdition } from "@/lib/venues";

export function generateMetadata(): Metadata {
  const venues = shownVenues({ kalshi: venueEdition("kalshi"), polymarket: venueEdition("polymarket") })
    .map((venue) => VENUES[venue].name)
    .join(" and ");
  return {
    title: "Methods: 2026 FIFA World Cup",
    description: `How OddsFox measures returns per $100 staked, estimates the impact of fees and compares trade sizes on ${venues} for the 2026 World Cup.`,
  };
}

export default function Methods() {
  return <WorldCupMethods kalshi={venueEdition("kalshi")} polymarket={venueEdition("polymarket")} />;
}
