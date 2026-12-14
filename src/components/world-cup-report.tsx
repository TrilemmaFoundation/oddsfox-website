import type { ReactNode } from "react";
import Link from "next/link";
import { EditionLinks, Finding, Page } from "@/components/page";
import { LossBreakdown, ReturnChart, Stats } from "@/components/report";
import { Evidence } from "@/components/evidence";
import type { Edition, Venue } from "@/lib/editions";
import { moneySplitFinding, priceFinding, sizeFinding } from "@/lib/findings";
import { formatCount, formatMoney, formatShare, formatSignedShare } from "@/lib/format";
import { headlineCutoff, sizeStatRows } from "@/lib/size-stats";
import { VENUES } from "@/lib/venues";
import styles from "@/components/report.module.css";

type Props = {
  edition: Edition | null;
  venue: Venue;
  // An extra section after the findings. Its heading carries id="venues", which the contents link points to.
  children?: ReactNode;
};

export function WorldCupReport({ edition, venue, children }: Props) {
  const copy = VENUES[venue];
  // The question stays the same across editions. The result below it follows the data.
  const title = <>Who <span className="text-danger">lost</span> money on {copy.name}&apos;s 2026 World Cup markets</>;
  if (!edition) {
    return (
      <Page title={title} edition={null} venue={venue}>
        <p>First edition pending.</p>
        <p className="mt-2 text-slate">The report will appear here when the first verified data file is published.</p>
      </Page>
    );
  }

  const { summary, segments, size_stats: stats, traders } = edition;
  const money = moneySplitFinding(summary, venue);
  const sizes = sizeFinding(segments.size_bucket);
  const price = priceFinding(segments.price_bucket);
  const statRows = stats ? sizeStatRows(stats) : [];
  const cutoff = headlineCutoff(statRows);
  const hasEvidence = statRows.length > 0;
  return (
    <Page title={title} edition={edition} venue={venue}>
      <Stats summary={summary} venue={venue} />
      <nav className={styles.contents} aria-label="On this page">
        <a href="#money">{money.parts ? "Loss breakdown" : "Result after fees"}</a>
        {traders && <a href="#wallets">Wallets</a>}
        {sizes.rows.length > 0 && <a href="#size">Trade size</a>}
        {price.rows.length > 0 && <a href="#price">Entry price</a>}
        {hasEvidence && <a href="#size-stats">Evidence</a>}
        {children && <a href="#venues">Venues</a>}
      </nav>

      <Finding
        id="money"
        title={money.parts ? "Where the money went" : "Result after fees"}
        chart={money.parts && <LossBreakdown {...money.parts} venue={venue} />}
      >
        <p>
          {money.parts
            ? `Part of the loss went to traders on the other side. The rest went to ${copy.name} in fees.`
            : `${money.title}.`}
        </p>
        <p className="text-slate">
          {copy.feeNote[0]}<Link href={`${copy.methods}#fees`}>{copy.feeNote[1]}</Link>{copy.feeNote[2]}
          {formatMoney(edition.summary.taker_fees_low) !== formatMoney(edition.summary.taker_fees_high) && copy.feeRangeNote}
          {money.parts && " Rounded figures may not add up exactly."}
        </p>
      </Finding>

      {traders && (
        <Finding id="wallets" title="Wallets that lost">
          <p data-testid="wallets-lost">
            <strong>{formatCount(traders.losing_taker_wallets)} of {formatCount(traders.taker_wallets)}</strong> taker wallets
            ({formatShare(traders.losing_share)}) lost on their taker trades.
          </p>
          <p className="text-slate">
            A wallet is not a person: one person can use several wallets. Only taker trades held to settlement are counted,
            so this is not a wallet&apos;s whole result. <Link href={`${copy.methods}#people`}>How wallets are counted</Link>
          </p>
        </Finding>
      )}

      {sizes.rows.length > 0 && (
        <Finding
          id="size"
          title="Returns by trade size"
          chart={<ReturnChart rows={sizes.rows} dimension="size" cutoff={cutoff} venue={venue} />}
        >
          {cutoff ? (
            <>
              <p>
                Trades under {cutoff.edge} returned <strong>{formatSignedShare(cutoff.under)}</strong> after fees.
                Trades of {cutoff.label} returned <strong>{formatSignedShare(cutoff.over)}</strong>.
              </p>
              <p className="text-slate">
                {copy.accounts} We use <Link href={`${copy.methods}#trade-size`}>trade size as a proxy</Link>{" "}
                for retail activity below the cutoff and for whales at or above it. One large order can also produce many small fills.
              </p>
            </>
          ) : (
            <p>{sizes.title}. Trade size is the amount the taker paid for a single trade.</p>
          )}
          {hasEvidence && <a className="inline-flex min-h-11 items-center" href="#size-stats">See the statistical evidence</a>}
        </Finding>
      )}

      {price.rows.length > 0 && (
        <Finding
          id="price"
          title="Returns by entry price"
          chart={<ReturnChart rows={price.rows} dimension="price" worstBucket={price.worstBucket} venue={venue} />}
        >
          <p>{price.title}.</p>
          <p className="text-slate">
            Entry price is the cost of one contract in cents. The chart groups trades by that price and shows the return on the amount staked.
          </p>
        </Finding>
      )}

      {stats && hasEvidence && <Evidence stats={stats} rows={statRows} cutoff={cutoff} methods={copy.methods} />}

      {children}

      <div className="mt-8">
        <EditionLinks edition={edition} venue={venue} />
      </div>
    </Page>
  );
}
