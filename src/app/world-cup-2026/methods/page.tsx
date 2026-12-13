import type { Metadata } from "next";
import { WorldCupMethods } from "@/components/world-cup-methods";
import { venueEdition } from "@/lib/venues";

export const metadata: Metadata = {
  title: "Methods: 2026 FIFA World Cup",
  description: "How OddsFox calculates trading results, estimates Kalshi fees and compares trade sizes for the 2026 World Cup.",
};

export default function Methods() {
  return <WorldCupMethods edition={venueEdition("kalshi")} venue="kalshi" />;
}
