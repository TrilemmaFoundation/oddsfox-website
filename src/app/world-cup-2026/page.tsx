import type { Metadata } from "next";
import Link from "next/link";
import { Bars } from "@/components/charts";
import { Page } from "@/components/page";
import { WorldCupReport } from "@/components/world-cup-report";
import type { Edition, Venue } from "@/lib/editions";
import { formatCount, formatMoney, formatSignedShare } from "@/lib/format";
import { returnAfterFees } from "@/lib/returns";
import { ROUTES, VENUE_ORDER } from "@/lib/routes";
import { shownVenues, VENUES, venueEdition, venuesWithEditions } from "@/lib/venues";
import styles from "@/components/report.module.css";

// A venue is named only once it has an edition, so the description never promises findings
// from a section that is still a "first edition pending" placeholder.
export function generateMetadata(): Metadata {
  const present = venuesWithEditions({ kalshi: venueEdition("kalshi"), polymarket: venueEdition("polymarket") });
  const venues = present.map((venue) => `${VENUES[venue].name}’s`).join(" and ");
  return {
    title: "2026 FIFA World Cup Report",
    description: present.length > 0
      ? `Explore the risks of betting on ${venues} 2026 World Cup markets, including how fees affected returns and how smaller trades performed.`
      : "Explore the risks of betting on 2026 World Cup prediction markets.",
  };
}

// Each venue's own figures, side by side. Nothing is summed: the venues have different users, fee models and market lists.
function Comparison({ editions }: { editions: Record<Venue, Edition> }) {
  const results = VENUE_ORDER.map((venue) => {
    const value = editions[venue].summary.taker_pnl_after_fees_high;
    return { key: venue, label: VENUES[venue].name, value, text: value > 0 ? `+${formatMoney(value)}` : formatMoney(value) };
  });
  const rows: [string, (summary: Edition["summary"]) => string][] = [
    ["Contracts", (s) => formatCount(Math.round(s.contracts))],
    ["Amount staked", (s) => formatMoney(s.taker_cost)],
    ["Taker result after fees", (s) => formatMoney(s.taker_pnl_after_fees_high)],
    ["Return on stake", (s) => { const rate = returnAfterFees(s); return rate === null ? "n/a" : formatSignedShare(rate); }],
    ["Taker fees", (s) => formatMoney(s.taker_fees_low)],
  ];
  return (
    <section aria-labelledby="venues" className={styles.venues}>
      <div className={styles.overview}>
        <h2 id="venues">Results After Fees</h2>
        <p>Takers accept a posted price. We calculate their results as if they held each trade to settlement.</p>
        <Bars rows={results} tone="light" />
        <p className={styles.explanation}>
          The homepage adds up the results after fees.{" "}
          <Link href={`${ROUTES.methods}#combined`}>How the homepage total is calculated</Link>
        </p>
      </div>
      <div className={styles.breakdown}>
        <p className={styles.comparisonHint}>Scroll sideways to compare both platforms.</p>
        <div className={styles.comparison} role="region" aria-label="Compare venues" tabIndex={0}>
          <table>
            <caption className="sr-only">Taker results by venue</caption>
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
        <p className={styles.feeNote}>
          The platforms differ in users, markets and fees. We use the lower end of each fee range, based on {VENUES.kalshi.name} estimates and measured on-chain rates for {VENUES.polymarket.name}.
        </p>
      </div>
    </section>
  );
}

export default function WorldCupReportPage() {
  const kalshi = venueEdition("kalshi");
  const polymarket = venueEdition("polymarket");
  const trades = (kalshi?.data.trades ?? 0) + (polymarket?.data.trades ?? 0);
  return (
    <Page
      title={<>Who <span className="text-danger">Lost</span> Money on <span className="sm:whitespace-nowrap">2026 World Cup</span> Prediction Markets</>}
      intro={trades > 0 && (
        <>
          What happens when people bet on sports through prediction markets? We examined {trades >= 2_000_000 && "millions of "}
          World Cup trades to see where the money went, how fees affected returns and how smaller trades performed.
        </>
      )}
    >
      {/* Polymarket's section only exists once it has an edition, so the links to it do too. */}
      {polymarket && (
        <nav className={styles.contents} aria-label="On this page">
          {kalshi && <a href="#venues">Overview</a>}
          <a href="#kalshi">{VENUES.kalshi.name}</a>
          <a href="#polymarket">{VENUES.polymarket.name}</a>
        </nav>
      )}
      {kalshi && polymarket && <Comparison editions={{ kalshi, polymarket }} />}
      {shownVenues({ kalshi, polymarket }).map((venue) => (
        <WorldCupReport key={venue} edition={venue === "kalshi" ? kalshi : polymarket} venue={venue} />
      ))}
    </Page>
  );
}
