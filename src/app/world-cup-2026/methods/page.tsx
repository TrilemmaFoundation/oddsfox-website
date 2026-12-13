import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Page, REPORT } from "@/components/page";
import { currentEdition, editionDownload, WORLD_CUP_2026, type Edition } from "@/lib/editions";
import { afterFeesResult } from "@/lib/findings";
import { formatCount, formatDate, formatMoney, formatMoneyRange, formatShareTwo } from "@/lib/format";
import { MIN_CLUSTERS } from "@/lib/size-stats";
import styles from "./methods.module.css";

export const metadata: Metadata = {
  title: "Methods: 2026 FIFA World Cup",
  description: "How OddsFox calculates trading results, estimates Kalshi fees and compares trade sizes for the 2026 World Cup.",
};

const SCHEMA_URL = "https://github.com/TrilemmaFoundation/oddsfox/blob/main/kalshi-sports/docs/loss-edition-v1.md";

const sections = {
  terms: { link: "Key terms", title: "How to read the figures" },
  coverage: { link: "Coverage", title: "What the data covers" },
  fees: { link: "Fee estimates", title: "How fees are estimated" },
  "trade-size": { link: "Trade size", title: "How trade size is used" },
  limitations: { link: "Limitations", title: "Limits of the data" },
  people: { link: "Trader counts", title: "What we know about people" },
  data: { link: "Data files", title: "Download and verify the data" },
};

function Section({ id, children }: { id: keyof typeof sections; children: ReactNode }) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <h2 id={id}>{sections[id].title}</h2>
      {children}
    </section>
  );
}

// Editions supply free text. Keep every statement verbatim, including unfamiliar subjects.
function Limitations({ items }: { items: string[] }) {
  const groups = Object.groupBy(items, (item) => {
    if (/\bfees?\b/i.test(item)) return "Fees and rounding";
    if (/\b(accounts?|makers?|takers?|traders?)\b/i.test(item)) return "Who traded";
    return "Scope and interpretation";
  });
  return (
    <Section id="limitations">
      {Object.entries(groups).map(([topic, notes]) => (
        <div key={topic} className="mt-6">
          <h3>{topic}</h3>
          <ul className={styles.list}>{notes.map((item, index) => <li key={index}>{item}</li>)}</ul>
        </div>
      ))}
    </Section>
  );
}

function People({ edition }: { edition: Edition }) {
  const { people, notes } = edition.external_context;
  const result = afterFeesResult(edition.summary);
  return (
    <Section id="people">
      {people ? (
        <p>
          <a href={people.source_url}>{people.source_title || "The cited source"}</a> reported {formatCount(people.traders)} traders.
          Dividing the takers&apos; {result.amount === 0 ? "net result" : result.lost ? "loss" : "gain"} after fees
          ({formatMoney(result.amount)}) by that figure gives{" "}
          <strong data-testid="avg-loss-per-trader">{formatMoney(Math.abs(people.avg_net_taker_loss_per_trader))}</strong> per trader.
          This group average cannot tell us how many people lost money.
        </p>
      ) : (
        <p>
          Kalshi&apos;s public data has no account IDs, so the number of people who lost money cannot be counted.
          No credible published figure exists for this edition.
        </p>
      )}
      {notes.length > 0 && (
        <>
          <h3>Other cited figures</h3>
          <ul className={styles.list}>
            {notes.map((note, i) => <li key={i}>{note.text} <a href={note.source_url}>{note.source_title}</a></li>)}
          </ul>
        </>
      )}
    </Section>
  );
}

function EditionFiles({ edition }: { edition: Edition }) {
  const file = editionDownload(edition, "json");
  return (
    <Section id="data">
      <p>The report uses a JSON file in the <a href={SCHEMA_URL}>loss edition schema</a>. Download both files to verify your copy.</p>
      <ul className={styles.downloads}>
        <li><a {...file}>{file.download}</a></li>
        <li><a {...editionDownload(edition, "sha256")}>SHA-256 digest</a></li>
      </ul>
      <p>Run these commands in the directory containing both files. A matching download prints the filename followed by “OK”.</p>
      <pre tabIndex={0}><code>{`file=${edition.edition_id}
h=$(cat "$file.sha256") &&
echo "$h  $file.json" |
  shasum -a 256 -c`}</code></pre>
      <Link href={REPORT} className="mt-5 inline-flex min-h-11 items-center">Return to the World Cup report</Link>
    </Section>
  );
}

function EditionMethods({ edition }: { edition: Edition }) {
  const { data, fees, summary, size_stats: stats } = edition;
  const hasSizes = edition.segments.size_bucket.some((row) => row.taker_cost > 0);
  return (
    <>
      <Section id="coverage">
        <p>{data.source}</p>
        <dl className={styles.facts}>
          <div><dt>Trades</dt><dd>{formatCount(data.trades)}</dd></div>
          <div><dt>Markets</dt><dd>{formatCount(data.markets)}</dd></div>
          <div><dt>Trade dates, UTC</dt><dd>{formatDate(data.first_trade_at)} to {formatDate(data.last_trade_at)}</dd></div>
          <div><dt>Coverage</dt><dd>{formatShareTwo(data.coverage_ratio)} of reported contracts</dd></div>
        </dl>
      </Section>

      <Section id="fees">
        <p>
          A fill is the part of an order that trades at a given price. We apply the fee rules in effect at the time of each fill.
          In this formula, P is the price of a Yes contract in dollars.
        </p>
        <p className={styles.formula}>Fee rate × fee multiplier × contracts × P × (1 − P)</p>
        <p>
          Kalshi rounds fees per order. The public record only shows individual fills, so we estimate total taker fees
          at {formatMoneyRange(summary.taker_fees_low, summary.taker_fees_high)}. The report uses the lower estimate.
        </p>
        <p className={styles.source}>
          We use the <a href={fees.source_url}>{fees.source_title}</a> and the history of{" "}
          <a href={fees.fee_changes_source_url}>Kalshi fee changes</a>.
        </p>
      </Section>

      {stats && stats.rows.length > 0 && (
        <Section id="trade-size">
          <p>
            Trade size is the amount the taker paid for a single fill. Public records do not identify accounts.
            We use smaller trades as a proxy for retail activity and trades at or above the cutoff as a proxy for institutions.
            Individuals can place large trades, and one large order can produce many small fills.
          </p>
          <h3>Choosing the cutoff</h3>
          <p>
            We start with the smallest size group that earned a positive return after fees. Every larger group must
            also be profitable, and there must be smaller trades to compare it with.
            We compare the combined return at or above that cutoff with the return below it.
            We use the retail and institutional labels only when the entire 95% confidence interval for that gap is above zero.
          </p>
          <h3>Measuring uncertainty</h3>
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
            {hasSizes && <Link className="inline-flex min-h-11 items-center" href={`${REPORT}#size`}>See trade sizes</Link>}
            <Link className="inline-flex min-h-11 items-center" href={`${REPORT}#size-stats`}>See statistical evidence</Link>
          </div>
        </Section>
      )}

      {edition.limitations.length > 0 && <Limitations items={edition.limitations} />}
      <People edition={edition} />
      <EditionFiles edition={edition} />
    </>
  );
}

export default function Methods() {
  const edition = currentEdition(WORLD_CUP_2026);
  const links = Object.entries(sections).filter(([id]) => {
    if (!edition) return id === "terms";
    if (id === "trade-size") return !!edition.size_stats?.rows.length;
    if (id === "limitations") return edition.limitations.length > 0;
    return true;
  });
  return (
    <Page title="Methods" edition={edition} methods>
      <div className={styles.layout}>
        <nav className={styles.index} aria-label="On this page">
          <p>On this page</p>
          <ul>
            {links.map(([id, section]) => <li key={id}><a href={`#${id}`}>{section.link}</a></li>)}
          </ul>
        </nav>

        <div className={styles.reading}>
          <Section id="terms">
            <p>
              The World Cup report follows the taker&apos;s side of every trade on Kalshi. We assume each contract is held to
              settlement and subtract the amount paid from the final payout to calculate the result before fees.
            </p>
            <dl className={styles.glossary}>
              <div><dt>Taker</dt><dd>The trader who accepts a posted price.</dd></div>
              <div><dt>Maker</dt><dd>The trader whose order was already available at that price.</dd></div>
              <div><dt>Staked</dt><dd>The amount takers paid for their contracts.</dd></div>
              <div><dt>Result after fees</dt><dd>The settlement payout minus the amount staked and estimated taker fees.</dd></div>
              <div><dt>Return after fees</dt><dd>The result after fees divided by the amount staked, expressed as a percentage.</dd></div>
            </dl>
            {edition && <Link className="mt-3 inline-flex min-h-11 items-center" href={`${REPORT}#money`}>See the result after fees</Link>}
          </Section>
          {edition ? <EditionMethods edition={edition} /> : <p>Coverage, fees and other details will appear with the first edition.</p>}
        </div>
      </div>
    </Page>
  );
}
