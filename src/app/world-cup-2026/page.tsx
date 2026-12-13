import type { Metadata } from "next";
import Link from "next/link";
import { currentEdition, WORLD_CUP_2026 } from "@/lib/editions";
import { formatMoney } from "@/lib/format";
import { Bars, returnBars, SplitBar } from "@/components/charts";
import { Finding, Page } from "@/components/page";
import { SizeGapTable, SizeStatsNotes, SizeStatsTable, Stats } from "@/components/report";
import { moneySplitFinding, priceFinding, sizeFinding } from "@/lib/findings";
import { certaintyNote, sizeStatRows, statsTitle } from "@/lib/size-stats";

export const metadata: Metadata = { title: "2026 FIFA World Cup report" };

// The title is fixed wording by decision: "lost" stays red whatever the edition's result is, and no gain wording is added here.
function ReportTitle() {
  return (
    <h1 className="title">
      Who <span className="text-danger">lost</span> money on Kalshi&apos;s 2026 World Cup markets
    </h1>
  );
}

export default function WorldCupReport() {
  const edition = currentEdition(WORLD_CUP_2026);
  if (!edition) {
    return (
      <article>
        <Page>
          <div className="space-y-4">
            <ReportTitle />
            <p className="max-w-reading text-slate">First edition pending.</p>
            <p className="max-w-reading text-slate">The first report appears here once its data file and SHA-256 digest are published.</p>
          </div>
        </Page>
      </article>
    );
  }
  const { summary, segments } = edition;
  const money = moneySplitFinding(summary);
  const sizes = sizeFinding(segments.size_bucket, edition.size_stats);
  const price = priceFinding(segments.price_bucket);
  const statRows = edition.size_stats ? sizeStatRows(edition.size_stats) : [];
  return (
    <article>
      <Page>
        <div className="space-y-6">
          <ReportTitle />
          <Stats summary={summary} />
          <p className="max-w-reading text-slate">All figures are after estimated fees.</p>
        </div>

        {money.parts ? (
          <Finding id="money" title={money.title}>
            <SplitBar
              parts={[
                { key: "other", label: "Other side of the trade", value: money.parts.otherSide, text: formatMoney(money.parts.otherSide) },
                { key: "fees", label: "Kalshi taker fees (estimated)", value: money.parts.fees, text: formatMoney(money.parts.fees) },
              ]}
            />
          </Finding>
        ) : (
          <Finding id="money" title={money.title} />
        )}

        {sizes.rows.length > 0 ? (
          <Finding id="size" title={sizes.title}>
            <Bars tone="light" rows={returnBars(sizes.rows)} />
          </Finding>
        ) : null}

        {edition.size_stats && statRows.length > 0 ? (
          <Finding id="size-stats" title={statsTitle(statRows)}>
            <div className="space-y-4">
              <SizeGapTable rows={statRows} />
              <SizeStatsTable rows={statRows} />
              <SizeStatsNotes
                clusters={edition.size_stats.clusters}
                correlations={edition.size_stats.correlations}
                sizes={statRows.length}
                certainty={certaintyNote(statRows)}
              />
            </div>
          </Finding>
        ) : null}

        {price.rows.length > 0 ? (
          <Finding id="price" title={price.title}>
            <Bars tone="light" rows={returnBars(price.rows)} />
          </Finding>
        ) : null}

        <p className="flex max-w-reading flex-wrap gap-x-6 gap-y-2">
          <Link href="/world-cup-2026/methods">Methods</Link>
          <a href={`/data/editions/${edition.competition.id}/${edition.edition_id}.json`} download>
            Download the data
          </a>
        </p>
      </Page>
    </article>
  );
}
