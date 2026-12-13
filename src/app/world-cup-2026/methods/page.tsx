import type { Metadata } from "next";
import type { ReactNode } from "react";
import { currentEdition, WORLD_CUP_2026 } from "@/lib/editions";
import { formatCount, formatDate, formatMoneyRange, formatShare } from "@/lib/format";
import { PageHeader } from "@/components/page";
import { EditionFiles } from "@/components/report";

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

export default function Methods() {
  const edition = currentEdition(WORLD_CUP_2026);
  return (
    <article>
      <PageHeader eyebrow="2026 FIFA World Cup" title="Methods" />

      <div className="mx-auto max-w-content space-y-16 px-6 py-16 sm:px-12">
        <section aria-labelledby="terms" className="max-w-reading space-y-4">
          <h2 id="terms" className="label text-blue">
            Terms
          </h2>
          <Facts
            items={[
              { term: "Taker", value: "The aggressor, who buys at the posted price." },
              { term: "Maker", value: "The resting order that the taker trades against." },
              { term: "Staked", value: "What takers paid for their contracts (taker cost)." },
              { term: "Result after fees", value: "Taker P&L minus the estimated taker fees. Negative means takers lost." },
              { term: "Return after fees", value: "Result after fees divided by staked." },
            ]}
          />
        </section>

        <section aria-labelledby="accounting" className="max-w-reading space-y-3">
          <h2 id="accounting" className="label text-blue">
            Accounting rule
          </h2>
          <p>
            The taker is the aggressor who buys at the posted price, and the maker is the resting order it trades against. Each
            trade is valued at settlement from the taker&apos;s side: the taker buys a number of contracts of one outcome side at
            that side&apos;s price.
          </p>
          <ul className="list-disc space-y-1 pl-6">
            <li>Taker cost = contracts × side price.</li>
            <li>Taker payout = contracts × side value at settlement.</li>
            <li>Taker P&amp;L = taker payout − taker cost (negative means takers lost). Maker P&amp;L = −taker P&amp;L, before fees.</li>
            <li>A trade loses when its taker payout is below its taker cost.</li>
          </ul>
        </section>

        {edition ? (
          <>
            <section aria-labelledby="fees" className="max-w-reading space-y-4">
              <h2 id="fees" className="label text-blue">
                Fees
              </h2>
              <p>
                Fees are estimated per fill as fee rate × fee multiplier × contracts × P × (1 − P), where P is the yes price. The low
                estimate is unrounded. The high estimate rounds up to the cent per fill, because Kalshi rounds per order and public
                data has fills.
              </p>
              <p>
                Every after-fee figure on the report and the landing page uses the low estimate, the smaller of the two fee figures.
              </p>
              <Facts
                items={[
                  {
                    term: "Estimated taker fees",
                    value: formatMoneyRange(edition.summary.taker_fees_low, edition.summary.taker_fees_high),
                  },
                  {
                    term: "Estimated maker fees",
                    value: formatMoneyRange(edition.summary.maker_fees_low, edition.summary.maker_fees_high),
                  },
                  { term: "Taker fee rate", value: edition.fees.taker_rate },
                  { term: "Maker fee rate", value: edition.fees.maker_rate },
                  {
                    term: "Series with fees",
                    value: `${edition.fees.fee_series} (${edition.fees.maker_fee_series} with maker fees)`,
                  },
                ]}
              />
              <ul className="list-disc space-y-1 pl-6">
                <li>
                  Fee schedule: <a href={edition.fees.source_url}>{edition.fees.source_title}</a>
                </li>
                <li>
                  Fee change history: <a href={edition.fees.fee_changes_source_url}>Kalshi fee changes</a>. Each trade uses the fee
                  type in effect when it traded.
                </li>
              </ul>
            </section>

            <section aria-labelledby="coverage" className="max-w-reading space-y-4">
              <h2 id="coverage" className="label text-blue">
                Coverage
              </h2>
              <Facts
                items={[
                  { term: "Coverage ratio", value: `${formatShare(edition.data.coverage_ratio)} of reported contracts` },
                  { term: "Trades", value: formatCount(edition.data.trades) },
                  {
                    term: "Contracts",
                    value: `${formatCount(Math.round(edition.data.contracts))} of ${formatCount(Math.round(edition.data.reported_contracts))} reported`,
                  },
                  { term: "Markets", value: formatCount(edition.data.markets) },
                  {
                    term: "Date range (UTC)",
                    value: `${formatDate(edition.data.first_trade_at)} to ${formatDate(edition.data.last_trade_at)}`,
                  },
                  { term: "Source", value: edition.data.source },
                ]}
              />
            </section>

            <section aria-labelledby="limitations" className="max-w-reading space-y-3">
              <h2 id="limitations" className="label text-blue">
                Limitations
              </h2>
              <ul className="list-disc space-y-1 pl-6">
                {edition.limitations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="files" className="max-w-reading space-y-3">
              <h2 id="files" className="label text-blue">
                Data files
              </h2>
              <EditionFiles edition={edition} />
            </section>
          </>
        ) : (
          <p className="max-w-reading text-slate">Fee, coverage, and limitation details appear with the first edition.</p>
        )}
      </div>
    </article>
  );
}
