import type { Metadata } from "next";
import { WorldCupMethods } from "@/components/world-cup-methods";
import { hasTradeSizeSection } from "@/lib/sections";
import { VENUES, venueEdition, venuesWithEditions } from "@/lib/venues";

// The description promises only what the page contains: fee estimation needs an edition,
// and the trade-size comparison needs an edition with size statistics.
export function generateMetadata(): Metadata {
  const editions = { kalshi: venueEdition("kalshi"), polymarket: venueEdition("polymarket") };
  const present = venuesWithEditions(editions);
  const clauses = ["measures returns per $100 staked"];
  if (present.length > 0) clauses.push("estimates the impact of fees");
  if (present.some((venue) => hasTradeSizeSection(editions[venue]))) clauses.push("compares trade sizes");
  const joined = clauses.length > 2 ? `${clauses.slice(0, -1).join(", ")} and ${clauses[clauses.length - 1]}` : clauses.join(" and ");
  const onVenues = present.length > 0 ? ` on ${present.map((venue) => VENUES[venue].name).join(" and ")}` : "";
  return {
    title: "Methods: 2026 FIFA World Cup",
    description: `How OddsFox ${joined}${onVenues} for the 2026 World Cup.`,
  };
}

export default function Methods() {
  return <WorldCupMethods kalshi={venueEdition("kalshi")} polymarket={venueEdition("polymarket")} />;
}
