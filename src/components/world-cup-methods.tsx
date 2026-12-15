import type { ReactNode } from "react";
import Link from "next/link";
import { Page, VenueHeader } from "@/components/page";
import { editionDownload, type Edition, type Venue } from "@/lib/editions";
import { afterFeesResult } from "@/lib/findings";
import { formatCount, formatDate, formatMoney, formatMoneyRange, formatShare, formatShareTwo } from "@/lib/format";
import { feeSectionId, hasLimitationsSection, hasTradeSizeSection, methodsAnchor, venueAnchor } from "@/lib/sections";
import { MIN_CLUSTERS } from "@/lib/size-stats";
import { ROUTES } from "@/lib/routes";
import { shownVenues, VENUES } from "@/lib/venues";
import styles from "@/app/world-cup-2026/methods/methods.module.css";

const sections = {
  terms: { link: "Key terms", title: "How to Read the Figures" },
  coverage: { link: "Coverage", title: "What the Data Covers" },
  fees: { link: "Fee estimates", title: "How Fees Are Estimated" },
  "fees-computed": { link: "Fees", title: "How Fees Are Calculated" },
  "trade-size": { link: "Trade size", title: "How Trade Size Is Used" },
  limitations: { link: "Limitations", title: "Limits of the Data" },
  people: { link: "Who is counted", title: "What We Know About People" },
  data: { link: "Data files", title: "Download and Verify the Data" },
};

type SectionId = keyof typeof sections;

function Section({ id, venue, children }: { id: SectionId; venue: Venue; children: ReactNode }) {
  return (
    <section className={styles.section} aria-labelledby={methodsAnchor(venue, id)}>
      <h3 id={methodsAnchor(venue, id)}>{sections[id].title}</h3>
      {children}
    </section>
  );
}

// Editions supply free text. Keep every statement verbatim, including unfamiliar subjects.
function Limitations({ items, venue }: { items: string[]; venue: Venue }) {
  const groups = Object.groupBy(items, (item) => {
    if (/\bfees?\b/i.test(item)) return "Fees and Rounding";
    if (/\b(accounts?|makers?|takers?|traders?|wallets?)\b/i.test(item)) return "Who Traded";
    return "Scope and Interpretation";
  });
  return (
    <Section id="limitations" venue={venue}>
      {Object.entries(groups).map(([topic, notes]) => (
        <div key={topic} className="mt-6">
          <h4>{topic}</h4>
          <ul className={styles.list}>{notes.map((item, index) => <li key={index}>{item}</li>)}</ul>
        </div>
      ))}
    </Section>
  );
}

type Props = { edition: Edition; venue: Venue };

function People({ edition, venue }: Props) {
  const { people, notes } = edition.external_context;
  const { traders } = edition;
  const result = afterFeesResult(edition.summary);
  return (
    <Section id="people" venue={venue}>
      {people ? (
        <p>
          <a href={people.source_url}>{people.source_title || "The cited source"}</a> reported {formatCount(people.traders)} traders.
          Dividing the takers&apos; {result.amount === 0 ? "net result" : result.lost ? "loss" : "gain"} after fees
          ({formatMoney(result.amount)}) by that figure gives{" "}
          <span data-testid="avg-loss-per-trader">{formatMoney(Math.abs(people.avg_net_taker_loss_per_trader))}</span> per trader.
          This group average cannot tell us how many people lost money.
        </p>
      ) : (
        <p>{VENUES[venue].noPeopleCount} No credible published figure exists for this edition.</p>
      )}
      {traders && (
        <>
          <h4>Wallet Counts</h4>
          <p>
            {formatCount(traders.taker_wallets)} wallets made at least one taker trade in these markets.{" "}
            <span data-testid="wallets-lost">{formatCount(traders.losing_taker_wallets)}</span> of them
            ({formatShare(traders.losing_share)}) lost on their taker trades. Only taker trades held to settlement are counted.
            A wallet&apos;s maker trades and positions sold before settlement are left out, so this is not its whole result.
            The edition holds the two counts only, never wallet addresses.
          </p>
          <p>The edition states the basis of the count as: {traders.basis}</p>
        </>
      )}
      {notes.length > 0 && (
        <>
          <h4>Other Cited Figures</h4>
          <ul className={styles.list}>
            {notes.map((note, i) => <li key={i}>{note.text} <a href={note.source_url}>{note.source_title || "The cited source"}</a></li>)}
          </ul>
        </>
      )}
    </Section>
  );
}

function EditionFiles({ edition, venue }: Props) {
  const file = editionDownload(edition, "json");
  return (
    <Section id="data" venue={venue}>
      <p>The report uses a JSON file in the <a href={VENUES[venue].schemaUrl}>loss edition schema</a>. Download both files to verify your copy.</p>
      <ul className={styles.downloads}>
        <li><a {...file}>{file.download}</a></li>
        <li><a {...editionDownload(edition, "sha256")}>SHA-256 digest</a></li>
      </ul>
      <p>Run these commands in the directory containing both files. A matching download prints the filename followed by “OK”.</p>
      <pre tabIndex={0}><code>{`file=${edition.edition_id}
h=$(cat "$file.sha256") &&
echo "$h  $file.json" |
  shasum -a 256 -c`}</code></pre>
      <Link href={VENUES[venue].report} className="mt-5 inline-flex min-h-11 items-center">Return to the World Cup report</Link>
    </Section>
  );
}

function Fees({ edition, venue }: Props) {
  const { fees, summary } = edition;
  if ("model" in fees) {
    return (
      <Section id="fees-computed" venue={venue}>
        <p>
          A fill is the part of an order that trades at a given price. {VENUES[venue].name}&apos;s API publishes only the current fee rate
          for a market, so we measured the rates charged during the tournament from on-chain trade receipts and apply them
          to each taker fill. In this formula, P is the price of the traded contract in dollars.
        </p>
        <p className={styles.formula}>Fee rate × contracts × (P × (1 − P))<sup>exponent</sup></p>
        <ul className={`${styles.list} my-4`}>
          {fees.schedules.map((schedule) => (
            <li key={JSON.stringify([schedule.fee_type, schedule.rate, schedule.exponent])}>
              <code>{schedule.fee_type}</code>: fee rate {schedule.rate}, exponent {schedule.exponent},{" "}
              {formatCount(schedule.markets)} markets
            </li>
          ))}
        </ul>
        {summary.taker_fees_low === summary.taker_fees_high ? (
          <p>Total taker fees are {formatMoney(summary.taker_fees_low)}.</p>
        ) : (
          <p>
            The time of a rate change is known only to within a short window, so a trade inside a window carries a low and
            a high fee. Total taker fees are {formatMoneyRange(summary.taker_fees_low, summary.taker_fees_high)}. The report
            uses the lower figure.
          </p>
        )}
        <p>
          Orders routed through third-party apps can carry an extra fee, which these totals leave out. In an unweighted
          sample of {formatCount(fees.builder_fee_share.sample_trades)} fills read from on-chain receipts, that extra fee
          was {formatShareTwo(fees.builder_fee_share.estimate)} of total on-chain taker fees.
        </p>
        <p className={styles.source}>We use the <a href={fees.source_url}>{fees.source_title || "The cited source"}</a>.</p>
      </Section>
    );
  }
  return (
    <Section id="fees" venue={venue}>
      <p>
        A fill is the part of an order that trades at a given price. We apply the fee rules in effect at the time of each fill.
        In this formula, P is the price of a Yes contract in dollars.
      </p>
      <p className={styles.formula}>Fee rate × fee multiplier × contracts × P × (1 − P)</p>
      <p>
        {VENUES[venue].name} rounds fees per order. The public record only shows individual fills, so we estimate total taker fees
        at {formatMoneyRange(summary.taker_fees_low, summary.taker_fees_high)}. The report uses the lower estimate.
      </p>
      <p className={styles.source}>
        We use the <a href={fees.source_url}>{fees.source_title || "The cited source"}</a> and the history of{" "}
        <a href={fees.fee_changes_source_url}>{VENUES[venue].name} fee changes</a>.
      </p>
    </Section>
  );
}

function EditionMethods({ edition, venue }: Props) {
  const { data, size_stats: stats } = edition;
  const { records } = VENUES[venue];
  const hasSizes = edition.segments.size_bucket.some((row) => row.taker_cost > 0);
  return (
    <>
      <Section id="coverage" venue={venue}>
        <p>{data.source}</p>
        <dl className={styles.facts}>
          <div><dt>Trades</dt><dd>{formatCount(data.trades)}</dd></div>
          <div><dt>Markets</dt><dd>{formatCount(data.markets)}</dd></div>
          <div><dt>Trade dates, UTC</dt><dd>{formatDate(data.first_trade_at)} to {formatDate(data.last_trade_at)}</dd></div>
          <div><dt>Coverage</dt><dd>{formatShareTwo(data.coverage_ratio)} of reported contracts</dd></div>
        </dl>
      </Section>

      <Fees edition={edition} venue={venue} />

      {stats && hasTradeSizeSection(edition) && (
        <Section id="trade-size" venue={venue}>
          <p>
            Trade size is the amount the taker paid for a single fill. {records}{" "}
            Smaller trades can reflect the smaller budgets of everyday investors, sometimes called retail traders.
            Traders who deal in large amounts are sometimes called whales. Trade size is an imperfect proxy for these
            groups because one large order can produce many small fills.
          </p>
          <h4>Choosing the Cutoff</h4>
          <p>
            We start with the smallest size group that earned a positive return after fees. Every larger group must
            also be profitable, and there must be smaller trades to compare it with.
            We compare the combined return at or above that cutoff with the return below it.
            We highlight the comparison only when the entire 95% confidence interval for that gap is above zero.
            A difference between groups cannot tell us whether increasing a bet would improve the result.
          </p>
          <h4>Measuring Uncertainty</h4>
          <p>
            Trades on the same event are related. We group them by the {formatCount(stats.clusters)} matches and tournament
            events when calculating standard errors. Each 95% interval extends 1.96 standard errors either side of the estimate.
            We omit the interval if there are fewer than {MIN_CLUSTERS} events or the standard error is unavailable.
          </p>
          <p>
            The expected return gives each trade the average return for its entry price. Subtracting that benchmark from the
            actual return shows how much the mix of entry prices leaves unexplained.
          </p>
          <div className="mt-4 flex flex-wrap gap-x-6 text-base">
            {hasSizes && <Link className="inline-flex min-h-11 items-center" href={`${ROUTES.report}#${venueAnchor(venue, "size")}`}>See trade sizes</Link>}
            <Link className="inline-flex min-h-11 items-center" href={`${ROUTES.report}#${venueAnchor(venue, "size-stats")}`}>See statistical evidence</Link>
          </div>
        </Section>
      )}

      {hasLimitationsSection(edition) && <Limitations items={edition.limitations} venue={venue} />}
      <People edition={edition} venue={venue} />
      <EditionFiles edition={edition} venue={venue} />
    </>
  );
}

// The parts a venue's methods list, in order. Its fee part is the one its edition's fee model calls for.
function listedSections(edition: Edition | null): [SectionId, (typeof sections)[SectionId]][] {
  return (Object.entries(sections) as [SectionId, (typeof sections)[SectionId]][]).filter(([id]) => {
    if (!edition) return id === "terms";
    if (id === "fees") return feeSectionId(edition) === "fees";
    if (id === "fees-computed") return feeSectionId(edition) === "fees-computed";
    if (id === "trade-size") return hasTradeSizeSection(edition);
    if (id === "limitations") return hasLimitationsSection(edition);
    return true;
  });
}

// One page for both venues. Polymarket's section exists only once it has an edition.
export function WorldCupMethods({ kalshi, polymarket }: { kalshi: Edition | null; polymarket: Edition | null }) {
  const editions: Record<Venue, Edition | null> = { kalshi, polymarket };
  const venues = shownVenues(editions).map((venue) => [venue, editions[venue]] as [Venue, Edition | null]);
  const bothVenues = kalshi !== null && polymarket !== null;
  return (
    <Page title="Methods">
      <div className={styles.layout}>
        <nav className={styles.index} aria-label="On this page">
          <p>On this page</p>
          {venues.map(([venue, edition]) => (
            <div key={venue}>
              <a href={`#${venue}`}>{VENUES[venue].name}</a>
              <ul>
                {listedSections(edition).map(([id, section]) => <li key={id}><a href={`#${methodsAnchor(venue, id)}`}>{section.link}</a></li>)}
              </ul>
            </div>
          ))}
        </nav>

        <div className={styles.reading}>
          {venues.map(([venue, edition]) => (
            <section key={venue} aria-labelledby={venue}>
              <VenueHeader edition={edition} venue={venue} methods />
              <Section id="terms" venue={venue}>
                <p>
                  The World Cup report follows the taker’s side of each trade on {VENUES[venue].name}.
                  We assume the taker holds each contract until the outcome is settled, even if they sold it earlier.
                  The records don’t tell us traders’ ages, experience or personal financial circumstances.
                </p>
                <h4 id={venueAnchor(venue, "per-100")} className={styles.calculation}>What the Result per $100 Means</h4>
                <p>
                  Trade size is the amount paid for one trade, also called a fill. For trades under $10, we divide
                  the total gain or loss after fees by the total amount staked, then multiply by 100. We calculate
                  this from the published totals before rounding the result for display.
                  {edition && edition.summary.taker_fees_low !== edition.summary.taker_fees_high &&
                    " When the data gives two possible fee amounts, we use the smaller one."}
                </p>
                <p>
                  The $100 represents money spread across many small trades. This figure can’t tell you what one person
                  lost or predict your own result.
                </p>
                {edition?.segments.size_bucket.some((row) => row.taker_cost > 0) && (
                  <Link className="mt-2 inline-flex min-h-11 items-center" href={`${ROUTES.report}#${venueAnchor(venue, "size")}`}>
                    Back to {VENUES[venue].name} returns by trade size
                  </Link>
                )}
                {venue === "kalshi" && bothVenues && (
                  <div id="combined" className={styles.combined}>
                    <h4>How the Homepage Combines Both Platforms</h4>
                    <p>
                      We use the lower end of each platform’s fee range, add the two after-fee results and round the total
                      for display. Adding the rounded figures in the report can give a slightly different answer.
                    </p>
                    <p>
                      For each matching trade size, we divide the combined result after fees by the combined amount staked.
                      This gives more weight to the platform with more money staked in that range.
                      We calculate confidence intervals separately for each platform.
                    </p>
                    <Link className="mt-3 inline-flex min-h-11 items-center" href={`${ROUTES.report}#venues`}>Back to the comparison</Link>
                  </div>
                )}
                <dl className={styles.glossary}>
                  <div><dt>Taker</dt><dd>The trader who accepts a posted price.</dd></div>
                  <div><dt>Maker</dt><dd>The trader whose order was already available at that price.</dd></div>
                  <div><dt>Stake</dt><dd>The amount a trader pays for a contract or group of contracts, before fees.</dd></div>
                  <div><dt>Settlement</dt><dd>When the market resolves and the final payout for each contract is determined.</dd></div>
                  <div><dt>Result after fees</dt><dd>The final payout minus the amount staked and {VENUES[venue].fees.replace("fees", "taker fees")}.</dd></div>
                  <div><dt>Return after fees</dt><dd>The result after fees divided by the amount staked, expressed as a percentage.</dd></div>
                </dl>
                {edition && <Link className="mt-3 inline-flex min-h-11 items-center" href={`${ROUTES.report}#${venueAnchor(venue, "money")}`}>See the result after fees</Link>}
              </Section>
              {edition ? <EditionMethods edition={edition} venue={venue} /> : <p>Coverage, fees and other details will appear with the first edition.</p>}
            </section>
          ))}
        </div>
      </div>
    </Page>
  );
}
