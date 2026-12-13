import type { Metadata } from "next";
import { WorldCupMethods } from "@/components/world-cup-methods";
import { venueEdition } from "@/lib/venues";

export const metadata: Metadata = {
  title: "Polymarket methods: 2026 FIFA World Cup",
  description: "How OddsFox calculates trading results and Polymarket fees, counts wallets and compares trade sizes for the 2026 World Cup.",
};

export default function PolymarketMethods() {
  return <WorldCupMethods edition={venueEdition("polymarket")} venue="polymarket" />;
}
