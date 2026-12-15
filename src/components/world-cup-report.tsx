import Link from "next/link";
import { EditionLinks, Finding, VenueHeader } from "@/components/page";
import { LossBreakdown, ReturnChart, Stats } from "@/components/report";
import { Evidence } from "@/components/evidence";
import type { Edition, Venue } from "@/lib/editions";
import { moneySplitFinding, priceFinding, sizeFinding } from "@/lib/findings";
import { formatCount, formatMoney, formatShare, formatSignedShare } from "@/lib/format";
import { headlineCutoff, sizeStatRows } from "@/lib/size-stats";
import { ROUTES } from "@/lib/routes";
import { feeSectionId, hasTradeSizeSection, methodsAnchor, venueAnchor } from "@/lib/sections";
import { VENUES } from "@/lib/venues";

type Props = {
  edition: Edition | null;
  venue: Venue;
};

// One venue's section of the report. Its findings take the venue as a prefix, so their ids are unique on the shared page.
export function WorldCupReport({ edition, venue }: Props) {
  const copy = VENUES[venue];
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
  const sizes = sizeFinding(segments.size_bucket);
  const price = priceFinding(segments.price_bucket);
  const statRows = stats ? sizeStatRows(stats) : [];
  const cutoff = headlineCutoff(statRows);
  const hasEvidence = hasTradeSizeSection(edition);
  return (
    <section aria-labelledby={venue}>
      <VenueHeader edition={edition} venue={venue} />
      <Stats summary={summary} venue={venue} />

      <Finding
        id={venueAnchor(venue, "money")}
        title={money.kind === "split" ? "Where the Money Went" : money.kind === "ahead" ? "Fees Turned a Profit into a Loss" : "Result After Fees"}
        chart={money.parts && <LossBreakdown {...money.parts} venue={venue} />}
      >
        <p>
          {money.kind === "split"
            ? `Part of the loss went to traders on the other side. The rest went to ${copy.name} in fees.`
            : `${money.title}.`}
        </p>
        <p className="text-slate">
          {copy.feeNote[0]}<Link href={`${ROUTES.methods}#${methodsAnchor(venue, feeSectionId(edition))}`}>{copy.feeNote[1]}</Link>{copy.feeNote[2]}
          {formatMoney(edition.summary.taker_fees_low) !== formatMoney(edition.summary.taker_fees_high) && copy.feeRangeNote}
          {money.parts && " Rounded figures may not add up exactly."}
        </p>
      </Finding>

      {traders && (
        <Finding id={venueAnchor(venue, "wallets")} title="Wallets That Lost">
          <p data-testid="wallets-lost">
            {formatCount(traders.losing_taker_wallets)} of {formatCount(traders.taker_wallets)} taker wallets
            ({formatShare(traders.losing_share)}) lost on their taker trades.
          </p>
          <p className="text-slate">
            A wallet is not a person: one person can use several wallets. Only taker trades held to settlement are counted,
            so this is not a wallet&apos;s whole result. <Link href={`${ROUTES.methods}#${methodsAnchor(venue, "people")}`}>How wallets are counted</Link>
          </p>
        </Finding>
      )}

      {sizes.rows.length > 0 && (
        <Finding
          id={venueAnchor(venue, "size")}
          title="Returns by Trade Size"
          chart={<ReturnChart rows={sizes.rows} dimension="size" cutoff={cutoff} venue={venue} />}
          actions={
            <>
              {sizes.example ? (
                <Link href={`${ROUTES.methods}#${methodsAnchor(venue, "per-100")}`}>How we calculate the result per $100</Link>
              ) : (
                <Link href={`${ROUTES.methods}#${methodsAnchor(venue, hasEvidence ? "trade-size" : "terms")}`}>How we measure trade size</Link>
              )}
              {hasEvidence && <a href={`#${venueAnchor(venue, "size-stats")}`}>See the statistical evidence</a>}
            </>
          }
        >
          {sizes.example && (
            <p><span className="block font-semibold text-pretty">{sizes.example.headline}</span> {sizes.example.detail}</p>
          )}
          {cutoff && (
            <p>
              Trades under {cutoff.edge} returned {formatSignedShare(cutoff.under)} after fees.
              Trades of {cutoff.label} returned {formatSignedShare(cutoff.over)}.
            </p>
          )}
          <p>These results describe groups of trades. They don’t show that betting more improves your chances.</p>
          <p className="text-slate">{copy.accounts} One large order can produce many small trades.</p>
        </Finding>
      )}

      {price.rows.length > 0 && (
        <Finding
          id={venueAnchor(venue, "price")}
          title="Returns by Entry Price"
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
