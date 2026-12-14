import type { Metadata } from "next";
import { Page } from "@/components/page";
import { WorldCupReport } from "@/components/world-cup-report";
import type { Edition, Venue } from "@/lib/editions";
import { formatCount, formatMoney, formatSignedShare } from "@/lib/format";
import { returnAfterFees } from "@/lib/returns";
import Link from "next/link";
import { ROUTES, VENUES, venueEdition } from "@/lib/venues";
import styles from "@/components/report.module.css";

// Polymarket is named only once it has an edition, so the description never promises a section the page lacks.
export function generateMetadata(): Metadata {
  const venues = venueEdition("polymarket") ? "Kalshi’s and Polymarket’s" : "Kalshi’s";
  return {
    title: "2026 FIFA World Cup report",
    description: `Where the money went on ${venues} 2026 World Cup markets, with returns by trade size and entry price.`,
  };
}

const VENUE_ORDER: Venue[] = ["kalshi", "polymarket"];

// Each venue's own figures, side by side. Nothing is summed: the venues have different users, fee models and market lists.
function Comparison({ editions }: { editions: Record<Venue, Edition> }) {
  const rows: [string, (summary: Edition["summary"]) => string][] = [
    ["Contracts", (s) => formatCount(Math.round(s.contracts))],
    ["Amount staked", (s) => formatMoney(s.taker_cost)],
    ["Taker result after fees", (s) => formatMoney(s.taker_pnl_after_fees_high)],
    ["Return on stake", (s) => { const rate = returnAfterFees(s); return rate === null ? "n/a" : formatSignedShare(rate); }],
    ["Taker fees", (s) => formatMoney(s.taker_fees_low)],
  ];
  return (
    <section aria-labelledby="venues" className={styles.venues}>
      <h2 id="venues">Kalshi and Polymarket</h2>
      <p>
        The homepage adds up the results after fees for traders who accepted a posted price (takers).
        Here we show each platform separately. They differ in users, fee models and market lists.
      </p>
      <p className={styles.comparisonHint}>Scroll sideways to compare both platforms.</p>
      <div className={styles.comparison} role="region" aria-label="Compare venues" tabIndex={0}>
        <table>
          <caption><span>Taker results by venue</span></caption>
          <thead>
            <tr>
              <td />
              {VENUE_ORDER.map((venue) => <th scope="col" key={venue}>{VENUES[venue].name}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {VENUE_ORDER.map((venue) => <td key={venue} data-testid={`compare-${venue}`}>{value(editions[venue].summary)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-slate">
        Each fee figure is the lower end of that venue’s range. Kalshi’s range is estimated. Polymarket’s comes from fee rates measured on chain.{" "}
        <Link href={`${ROUTES.methods}#combined`}>How the homepage total is calculated</Link>
      </p>
    </section>
  );
}

export default function WorldCupReportPage() {
  const kalshi = venueEdition("kalshi");
  const polymarket = venueEdition("polymarket");
  return (
    <Page title={<>Who <span className="text-danger">lost</span> money on 2026 World Cup prediction markets</>}>
      {/* Polymarket's section only exists once it has an edition, so the links to it do too. */}
      {polymarket && (
        <nav className={styles.contents} aria-label="On this page">
          {kalshi && <a href="#venues">Venues</a>}
          <a href="#kalshi">Kalshi</a>
          <a href="#polymarket">Polymarket</a>
        </nav>
      )}
      {kalshi && polymarket && <Comparison editions={{ kalshi, polymarket }} />}
      <WorldCupReport edition={kalshi} venue="kalshi" />
      {polymarket && <WorldCupReport edition={polymarket} venue="polymarket" />}
    </Page>
  );
}
