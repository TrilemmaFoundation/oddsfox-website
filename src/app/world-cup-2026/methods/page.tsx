import type { Metadata } from "next";
import { WorldCupMethods } from "@/components/world-cup-methods";
import { venueEdition } from "@/lib/venues";

export function generateMetadata(): Metadata {
  const venues = venueEdition("polymarket") ? "Kalshi and Polymarket" : "Kalshi";
  return {
    title: "Methods: 2026 FIFA World Cup",
    description: `How OddsFox measures returns per $100 staked, estimates the impact of fees and compares trade sizes on ${venues} for the 2026 World Cup.`,
  };
}

export default function Methods() {
  return <WorldCupMethods kalshi={venueEdition("kalshi")} polymarket={venueEdition("polymarket")} />;
}
