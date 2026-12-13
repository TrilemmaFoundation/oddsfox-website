import type { Metadata } from "next";
import type { ReactNode } from "react";
import { currentEdition, WORLD_CUP_2026 } from "@/lib/editions";
import { formatCount, formatDate, formatMoneyRange, formatShareTwo } from "@/lib/format";
import { Page } from "@/components/page";
import { EditionFiles, People } from "@/components/report";
import { MIN_CLUSTERS } from "@/lib/size-stats";

export const metadata: Metadata = { title: "Methods: 2026 FIFA World Cup" };

// Terms and facts share one definition list: a slate term above its value, two to a row from sm.
function Facts({ items }: { items: { term: string; value: ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.term} className="space-y-1">
          <dt className="text-slate">{item.term}</dt>
          <dd className="tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    // min-w-0 lets a grid column shrink below its content, so the checksum command scrolls inside its box, not the page.
    <section aria-labelledby={id} className="min-w-0 space-y-4">
      <h2 id={id} className="label text-blue">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function Methods() {
  const edition = currentEdition(WORLD_CUP_2026);
  return (
    <article>
      <Page>
        <h1 className="title">Methods</h1>

        {/* The sections fill the page width as two columns from lg, so each row's headings start on one line. */}
        <div className="grid gap-16 lg:grid-cols-2">
          <Section id="terms" title="Terms">
            <p>
              Each trade is valued at settlement from the taker&apos;s side: payout minus cost.
            </p>
            <Facts
              items={[
                { term: "Taker", value: "The aggressor, who buys at the posted price." },
                { term: "Maker", value: "The resting order that the taker trades against." },
                { term: "Staked", value: "What takers paid for their contracts (taker cost)." },
                { term: "Result after fees", value: "Taker P&L minus the estimated taker fees. Negative means takers lost." },
                { term: "Return after fees", value: "Result after fees divided by staked." },
              ]}
            />
          </Section>

          {edition ? (
            <>
              <Section id="fees" title="Fees">
                <p>
                  Fees are estimated per fill as fee rate × fee multiplier × contracts × P × (1 − P), where P is the yes price, using
                  the fee type in effect when the trade happened. Kalshi rounds per order and public data has fills, so the estimate is
                  a range: {formatMoneyRange(edition.summary.taker_fees_low, edition.summary.taker_fees_high)}. The report uses the lower
                  figure.
                </p>
                <p>
                  Sources: <a href={edition.fees.source_url}>{edition.fees.source_title}</a> ·{" "}
                  <a href={edition.fees.fee_changes_source_url}>Kalshi fee changes</a>
                </p>
              </Section>

              <Section id="coverage" title="Coverage">
                <Facts
                  items={[
                    { term: "Trades", value: formatCount(edition.data.trades) },
                    { term: "Markets", value: formatCount(edition.data.markets) },
                    {
                      term: "Date range (UTC)",
                      value: `${formatDate(edition.data.first_trade_at)} to ${formatDate(edition.data.last_trade_at)}`,
                    },
                    { term: "Coverage ratio", value: `${formatShareTwo(edition.data.coverage_ratio)} of reported contracts` },
                  ]}
                />
              </Section>

              <Section id="limitations" title="Limitations">
                <ul className="list-disc space-y-1 pl-6">
                  {edition.limitations.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </Section>

              <Section id="people" title="People">
                <People summary={edition.summary} people={edition.external_context.people} notes={edition.external_context.notes} />
              </Section>

              <Section id="data" title="Data">
                <EditionFiles edition={edition} />
              </Section>

              {edition.size_stats ? (
                <Section id="trade-size" title="Trade size">
                  <p>
                    A trade&apos;s size is what the taker paid for it. Kalshi&apos;s public data has no accounts, so the report reads
                    retail and institutions from size: trades under a cutoff count as retail, and trades at or over it as
                    institutions. A large order filled in small pieces counts as small trades, and one person can place a large trade.
                  </p>
                  <p>
                    The cutoff is the smallest size from which every size came out ahead after fees. The report says trades under the cutoff lose
                    money and larger trades come out ahead only when the gap between the two groups&apos; returns has a 95% interval clear of zero.
                  </p>
                  <p>
                    Intervals are the estimate plus or minus 1.96 standard errors. Errors are clustered on the{" "}
                    {formatCount(edition.size_stats.clusters)} matches and tournament events, because trades on one event are correlated.
                    A size with fewer than {MIN_CLUSTERS} events gets no interval.
                  </p>
                </Section>
              ) : null}
            </>
          ) : (
            <p className="text-slate">Fee, coverage, and limitation details appear with the first edition.</p>
          )}
        </div>
      </Page>
    </article>
  );
}
