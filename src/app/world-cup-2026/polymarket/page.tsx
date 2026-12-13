import type { Metadata } from "next";
import { WorldCupReport } from "@/components/world-cup-report";
import { venueEdition } from "@/lib/venues";

export const metadata: Metadata = {
  title: "2026 FIFA World Cup report: Polymarket",
  description: "Where the money went on Polymarket’s 2026 World Cup markets, with returns by trade size and entry price.",
};

export default function PolymarketWorldCupReport() {
  return <WorldCupReport edition={venueEdition("polymarket")} venue="polymarket" />;
}
