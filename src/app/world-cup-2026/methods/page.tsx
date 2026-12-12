import type { Metadata } from "next";
import { currentEdition, WORLD_CUP_2026 } from "@/lib/editions";
import { formatCount, formatMoneyRange, formatShare } from "@/lib/format";
import { EditionFiles } from "@/components/report";

export const metadata: Metadata = { title: "Methods: 2026 FIFA World Cup" };

export default function Methods() {
  const edition = currentEdition(WORLD_CUP_2026);
  return (
    <article className="mx-auto max-w-reading space-y-10 px-4 py-12">
      <h1 className="text-4xl">Methods</h1>

      <section aria-labelledby="accounting" className="space-y-3">
        <h2 id="accounting" className="text-2xl">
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
          <section aria-labelledby="fees" className="space-y-3">
            <h2 id="fees" className="text-2xl">
              Fees
            </h2>
            <p>
              Fees are estimated per fill as fee rate × fee multiplier × contracts × P × (1 − P), where P is the yes price. The low
              estimate is unrounded. The high estimate rounds up to the cent per fill, because Kalshi rounds per order and public
              data has fills.
            </p>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-navy">Estimated taker fees</dt>
                <dd className="tabular-nums">{formatMoneyRange(edition.summary.taker_fees_low, edition.summary.taker_fees_high)}</dd>
              </div>
              <div>
                <dt className="text-sm text-navy">Estimated maker fees</dt>
                <dd className="tabular-nums">{formatMoneyRange(edition.summary.maker_fees_low, edition.summary.maker_fees_high)}</dd>
              </div>
              <div>
                <dt className="text-sm text-navy">Taker fee rate</dt>
                <dd className="tabular-nums">{edition.fees.taker_rate}</dd>
              </div>
              <div>
                <dt className="text-sm text-navy">Maker fee rate</dt>
                <dd className="tabular-nums">{edition.fees.maker_rate}</dd>
              </div>
              <div>
                <dt className="text-sm text-navy">Series with fees</dt>
                <dd className="tabular-nums">
                  {edition.fees.fee_series} ({edition.fees.maker_fee_series} with maker fees)
                </dd>
              </div>
            </dl>
            <ul className="list-disc space-y-1 pl-6">
              <li>
                Fee schedule:{" "}
                <a href={edition.fees.source_url}>
                  {edition.fees.source_title}
                </a>
              </li>
              <li>
                Fee change history:{" "}
                <a href={edition.fees.fee_changes_source_url}>
                  Kalshi fee changes
                </a>
                . Each trade uses the fee type in effect when it traded.
              </li>
            </ul>
          </section>

          <section aria-labelledby="coverage" className="space-y-3">
            <h2 id="coverage" className="text-2xl">
              Coverage
            </h2>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-navy">Coverage ratio</dt>
                <dd className="tabular-nums">{formatShare(edition.data.coverage_ratio)} of reported contracts</dd>
              </div>
              <div>
                <dt className="text-sm text-navy">Trades</dt>
                <dd className="tabular-nums">{formatCount(edition.data.trades)}</dd>
              </div>
              <div>
                <dt className="text-sm text-navy">Contracts</dt>
                <dd className="tabular-nums">
                  {formatCount(edition.data.contracts)} of {formatCount(edition.data.reported_contracts)} reported
                </dd>
              </div>
              <div>
                <dt className="text-sm text-navy">Markets</dt>
                <dd className="tabular-nums">{formatCount(edition.data.markets)}</dd>
              </div>
              <div>
                <dt className="text-sm text-navy">Date range (UTC)</dt>
                <dd className="tabular-nums">
                  {edition.data.first_trade_at.slice(0, 10)} to {edition.data.last_trade_at.slice(0, 10)}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-navy">Source</dt>
                <dd>{edition.data.source}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="limitations" className="space-y-3">
            <h2 id="limitations" className="text-2xl">
              Limitations
            </h2>
            <ul className="list-disc space-y-1 pl-6">
              {edition.limitations.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="files" className="space-y-3">
            <h2 id="files" className="text-2xl">
              Data files
            </h2>
            <EditionFiles edition={edition} />
          </section>
        </>
      ) : (
        <p className="text-navy">Fee, coverage, and limitation details appear with the first edition.</p>
      )}

      <section aria-labelledby="sources" className="space-y-3">
        <h2 id="sources" className="text-2xl">
          Sources and reuse
        </h2>
        <p>
          The figures are aggregates derived from Kalshi&apos;s public market data. Quoted third-party figures belong to their
          cited sources. The code is MIT licensed.
        </p>
      </section>
    </article>
  );
}
