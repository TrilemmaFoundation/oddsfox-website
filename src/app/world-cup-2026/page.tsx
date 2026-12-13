import type { Metadata } from "next";
import Link from "next/link";
import { EditionLinks, Finding, METHODS, Page } from "@/components/page";
import { LossBreakdown, ReturnChart, Stats } from "@/components/report";
import { Evidence } from "@/components/evidence";
import { currentEdition, WORLD_CUP_2026 } from "@/lib/editions";
import { moneySplitFinding, priceFinding, sizeFinding } from "@/lib/findings";
import { formatSignedShare } from "@/lib/format";
import { headlineCutoff, sizeStatRows } from "@/lib/size-stats";
import styles from "@/components/report.module.css";

export const metadata: Metadata = {
  title: "2026 FIFA World Cup report",
  description: "Where the money went on Kalshi’s 2026 World Cup markets, with returns by trade size and entry price.",
};

// The question stays the same across editions. The result below it follows the data.
const title = <>Who <span className="text-danger">lost</span> money on Kalshi&apos;s 2026 World Cup markets</>;

export default function WorldCupReport() {
  const edition = currentEdition(WORLD_CUP_2026);
  if (!edition) {
    return (
      <Page title={title} edition={null}>
        <p>First edition pending.</p>
        <p className="mt-2 text-slate">The report will appear here when the first verified data file is published.</p>
      </Page>
    );
  }

  const { summary, segments, size_stats: stats } = edition;
  const money = moneySplitFinding(summary);
  const sizes = sizeFinding(segments.size_bucket);
  const price = priceFinding(segments.price_bucket);
  const statRows = stats ? sizeStatRows(stats) : [];
  const cutoff = headlineCutoff(statRows);
  const hasEvidence = statRows.length > 0;
  return (
    <Page title={title} edition={edition}>
      <Stats summary={summary} />
      <nav className={styles.contents} aria-label="On this page">
        <a href="#money">{money.parts ? "Loss breakdown" : "Result after fees"}</a>
        {sizes.rows.length > 0 && <a href="#size">Trade size</a>}
        {price.rows.length > 0 && <a href="#price">Entry price</a>}
        {hasEvidence && <a href="#size-stats">Evidence</a>}
      </nav>

      <Finding
        id="money"
        title={money.parts ? "Where the money went" : "Result after fees"}
        chart={money.parts && <LossBreakdown {...money.parts} />}
      >
        <p>
          {money.parts
            ? "Part of the loss went to traders on the other side. The rest went to Kalshi in fees."
            : `${money.title}.`}
        </p>
        <p className="text-slate">
          We use the lower end of the <Link href={`${METHODS}#fees`}>estimated fee range</Link>.
          {money.parts && " Rounded figures may not add up exactly."}
        </p>
      </Finding>

      {sizes.rows.length > 0 && (
        <Finding
          id="size"
          title="Returns by trade size"
          chart={<ReturnChart rows={sizes.rows} dimension="size" cutoff={cutoff} />}
        >
          {cutoff ? (
            <>
              <p>
                Trades under {cutoff.edge} returned <strong>{formatSignedShare(cutoff.under)}</strong> after fees.
                Trades of {cutoff.label} returned <strong>{formatSignedShare(cutoff.over)}</strong>.
              </p>
              <p className="text-slate">
                Kalshi publishes no account IDs. We use <Link href={`${METHODS}#trade-size`}>trade size as a proxy</Link>{" "}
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
          chart={<ReturnChart rows={price.rows} dimension="price" worstBucket={price.worstBucket} />}
        >
          <p>{price.title}.</p>
          <p className="text-slate">
            Entry price is the cost of one contract in cents. The chart groups trades by that price and shows the return on the amount staked.
          </p>
        </Finding>
      )}

      {stats && hasEvidence && <Evidence stats={stats} rows={statRows} cutoff={cutoff} />}

      <div className="mt-8">
        <EditionLinks edition={edition} />
      </div>
    </Page>
  );
}
