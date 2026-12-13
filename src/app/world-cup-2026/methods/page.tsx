import type { Metadata } from "next";
import type { ReactNode } from "react";
import { currentEdition, WORLD_CUP_2026 } from "@/lib/editions";
import { formatCount, formatDate, formatMoneyRange, formatShareTwo } from "@/lib/format";
import { Page } from "@/components/page";
import { EditionFiles, People } from "@/components/report";

export const metadata: Metadata = { title: "Methods: 2026 FIFA World Cup" };

// Terms and facts share one definition list: a slate term above its value, in a two-column grid on wide screens.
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
    <section aria-labelledby={id} className="space-y-4">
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

        <Section id="terms" title="Terms">
          <p>
            Each trade is valued at settlement from the taker&apos;s side. Taker cost is contracts × side price, taker payout is
            contracts × side value at settlement, and taker P&amp;L is payout minus cost. Maker P&amp;L is its negative, before fees.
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
                Fees are estimated per fill as fee rate × fee multiplier × contracts × P × (1 − P), where P is the yes price. The low
                estimate is unrounded; the high estimate rounds up to the cent per fill, because Kalshi rounds per order and public
                data has fills. The report uses the low estimate, the smaller of the two.
              </p>
              <p>
                Estimated taker fees: {formatMoneyRange(edition.summary.taker_fees_low, edition.summary.taker_fees_high)}. Fee
                schedule: <a href={edition.fees.source_url}>{edition.fees.source_title}</a>. Fee changes:{" "}
                <a href={edition.fees.fee_changes_source_url}>Kalshi fee changes</a>. Each trade uses the fee type in effect when it
                traded.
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
                <li>
                  The daily chart starts on the first day that trading reaches 1% of the total staked; earlier trades are under 1% of
                  it together.
                </li>
              </ul>
            </Section>

            <Section id="people" title="People">
              <People summary={edition.summary} people={edition.external_context.people} notes={edition.external_context.notes} />
            </Section>

            <Section id="data" title="Data">
              <EditionFiles edition={edition} />
            </Section>
          </>
        ) : (
          <p className="text-slate">Fee, coverage, and limitation details appear with the first edition.</p>
        )}
      </Page>
    </article>
  );
}
