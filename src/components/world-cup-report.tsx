import Link from "next/link";
import { EditionLinks, Finding, VenueHeader } from "@/components/page";
import { LossBreakdown, ReturnChart, Stats } from "@/components/report";
import { Evidence } from "@/components/evidence";
import type { Edition, Venue } from "@/lib/editions";
import { moneySplitFinding, priceFinding, sizeFinding } from "@/lib/findings";
import { formatCount, formatMoney, formatShare, formatSignedShare } from "@/lib/format";
import { headlineCutoff, sizeStatRows } from "@/lib/size-stats";
import { ROUTES, VENUES } from "@/lib/venues";

type Props = {
  edition: Edition | null;
  venue: Venue;
};

// One venue's section of the report. Its findings take the venue as a prefix, so their ids are unique on the shared page.
export function WorldCupReport({ edition, venue }: Props) {
  const copy = VENUES[venue];
  const id = (part: string) => `${venue}-${part}`;
  if (!edition) {
    return (
      <section aria-labelledby={venue}>
        <VenueHeader edition={null} venue={venue} />
        <p>First edition pending.</p>
        <p className="mt-2 text-slate">The report will appear here when the first verified data file is published.</p>
      </section>
    );
  }

  const { summary, segments, size_stats: stats, traders } = edition;
  const money = moneySplitFinding(summary, venue);
  const feesReversedGain = summary.taker_pnl > 0 && summary.taker_pnl_after_fees_high < 0;
  const sizes = sizeFinding(segments.size_bucket);
  const price = priceFinding(segments.price_bucket);
  const statRows = stats ? sizeStatRows(stats) : [];
  const cutoff = headlineCutoff(statRows);
  const hasEvidence = statRows.length > 0;
  return (
    <section aria-labelledby={venue}>
      <VenueHeader edition={edition} venue={venue} />
      <Stats summary={summary} venue={venue} />

      <Finding
        id={id("money")}
        title={money.parts ? "Where the money went" : feesReversedGain ? "Fees turned a profit into a loss" : "Result after fees"}
        chart={money.parts && <LossBreakdown {...money.parts} venue={venue} />}
      >
        <p>
          {money.parts
            ? `Part of the loss went to traders on the other side. The rest went to ${copy.name} in fees.`
            : `${money.title}.`}
        </p>
        <p className="text-slate">
          {copy.feeNote[0]}<Link href={`${ROUTES.methods}#${id("fees")}`}>{copy.feeNote[1]}</Link>{copy.feeNote[2]}
          {formatMoney(edition.summary.taker_fees_low) !== formatMoney(edition.summary.taker_fees_high) && copy.feeRangeNote}
          {money.parts && " Rounded figures may not add up exactly."}
        </p>
      </Finding>

      {traders && (
        <Finding id={id("wallets")} title="Wallets that lost">
          <p data-testid="wallets-lost">
            <strong>{formatCount(traders.losing_taker_wallets)} of {formatCount(traders.taker_wallets)}</strong> taker wallets
            ({formatShare(traders.losing_share)}) lost on their taker trades.
          </p>
          <p className="text-slate">
            A wallet is not a person: one person can use several wallets. Only taker trades held to settlement are counted,
            so this is not a wallet&apos;s whole result. <Link href={`${ROUTES.methods}#${id("people")}`}>How wallets are counted</Link>
          </p>
        </Finding>
      )}

      {sizes.rows.length > 0 && (
        <Finding
          id={id("size")}
          title="Returns by trade size"
          chart={<ReturnChart rows={sizes.rows} dimension="size" cutoff={cutoff} venue={venue} />}
          actions={
            <>
              {sizes.example ? (
                <Link href={`${ROUTES.methods}#${id("per-100")}`}>How we calculate the result per $100</Link>
              ) : (
                <Link href={`${ROUTES.methods}#${id(hasEvidence ? "trade-size" : "terms")}`}>How we measure trade size</Link>
              )}
              {hasEvidence && <a href={`#${id("size-stats")}`}>See the statistical evidence</a>}
            </>
          }
        >
          {sizes.example && (
            <p><strong className="block text-pretty">{sizes.example.headline}</strong> {sizes.example.detail}</p>
          )}
          {cutoff && (
            <p>
              Trades under {cutoff.edge} returned <strong>{formatSignedShare(cutoff.under)}</strong> after fees.
              Trades of {cutoff.label} returned <strong>{formatSignedShare(cutoff.over)}</strong>.
            </p>
          )}
          <p>These results describe groups of trades. They don’t show that betting more improves your chances.</p>
          <p className="text-slate">{copy.accounts} One large order can produce many small trades.</p>
        </Finding>
      )}

      {price.rows.length > 0 && (
        <Finding
          id={id("price")}
          title="Returns by entry price"
          chart={<ReturnChart rows={price.rows} dimension="price" worstBucket={price.worstBucket} venue={venue} />}
        >
          <p>{price.title}.</p>
          <p>
            You can pick several winners and still lose money overall. The price you pay determines how much you stand
            to gain if you’re right, and fees reduce that gain. If you’re wrong, you can lose your entire stake.
          </p>
          <p className="text-slate">
            Entry price is the cost of one contract in cents. The chart groups trades by that price and shows the return on the amount staked.
          </p>
        </Finding>
      )}

      {stats && hasEvidence && <Evidence stats={stats} rows={statRows} cutoff={cutoff} venue={venue} />}

      <div className="mt-8">
        <EditionLinks edition={edition} venue={venue} />
      </div>
    </section>
  );
}
