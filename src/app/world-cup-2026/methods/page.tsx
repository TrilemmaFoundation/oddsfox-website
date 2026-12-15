import type { Metadata } from "next";
import { WorldCupMethods } from "@/components/world-cup-methods";
import { VENUES, venueEdition, venuesWithEditions } from "@/lib/venues";

export function generateMetadata(): Metadata {
  const present = venuesWithEditions({ kalshi: venueEdition("kalshi"), polymarket: venueEdition("polymarket") })
    .map((venue) => VENUES[venue].name)
    .join(" and ");
  return {
    title: "Methods: 2026 FIFA World Cup",
    description: `How OddsFox measures returns per $100 staked, estimates the impact of fees and compares trade sizes${present ? ` on ${present}` : ""} for the 2026 World Cup.`,
  };
}

export default function Methods() {
  return <WorldCupMethods kalshi={venueEdition("kalshi")} polymarket={venueEdition("polymarket")} />;
}
