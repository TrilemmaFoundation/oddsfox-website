import type { Metadata } from "next";
import Link from "next/link";
import { currentEdition, WORLD_CUP_2026 } from "@/lib/editions";
import { formatMoney, formatSignedShare } from "@/lib/format";
import { Bars, DailyLine, SplitBar, type BarRow } from "@/components/charts";
import { Finding, Page } from "@/components/page";
import { Stats } from "@/components/report";
import { dailyFinding, matchFinding, moneySplitFinding, priceFinding, sizeFinding } from "@/lib/findings";
import type { ReturnRow } from "@/lib/returns";

export const metadata: Metadata = { title: "2026 FIFA World Cup report" };

// The title is fixed wording, so "lost" stays red whatever the edition's result is.
function ReportTitle() {
  return (
    <h1 className="title">
      Who <span className="text-danger">lost</span> money on Kalshi&apos;s 2026 World Cup markets
    </h1>
  );
}

// One grey bar per row with a stake; a row with nothing staked has no return and no bar.
function returnBars(rows: ReturnRow[]): BarRow[] {
  return rows.flatMap((row) =>
    row.rate === null ? [] : [{ key: row.bucket, label: row.label, value: row.rate, text: formatSignedShare(row.rate) }],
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
            <p className="text-slate">First edition pending.</p>
            <p className="text-slate">The first report appears here once its data file and SHA-256 digest are published.</p>
          </div>
        </Page>
      </article>
    );
  }
  const { summary, segments } = edition;
  const money = moneySplitFinding(summary);
  const sizes = sizeFinding(segments.size_bucket);
  const price = priceFinding(segments.price_bucket);
  const daily = dailyFinding(summary, edition.daily);
  const matches = matchFinding(segments.match);
  return (
    <article>
      <Page>
        <div className="space-y-6">
          <ReportTitle />
          <Stats summary={summary} />
          <p className="text-slate">All figures are after estimated fees.</p>
        </div>

        {money.parts ? (
          <Finding id="money" title={money.title}>
            <SplitBar
              highlight="fees"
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
            <Bars tone="light" highlight={sizes.highlight} rows={returnBars(sizes.rows)} />
          </Finding>
        ) : null}

        {price.rows.length > 0 ? (
          <Finding id="price" title={price.title}>
            <Bars tone="light" highlight={price.highlight} rows={returnBars(price.rows)} />
          </Finding>
        ) : null}

        <Finding id="daily" title={daily.title}>
          <DailyLine
            points={daily.active.map((row) => ({ date: row.date, start: row.period_start, cum: row.cum }))}
            worst={daily.worstCharted?.date ?? null}
            label={daily.label}
            final={daily.final}
          />
        </Finding>

        {matches.title !== null && matches.top.length > 0 ? (
          <Finding id="matches" title={matches.title}>
            <Bars
              tone="light"
              highlight={matches.highlight}
              rows={matches.top.map((row) => ({
                key: row.bucket,
                label: row.label,
                value: row.taker_pnl_after_fees_high,
                text: formatMoney(row.taker_pnl_after_fees_high),
              }))}
            />
          </Finding>
        ) : matches.title !== null ? (
          <Finding id="matches" title={matches.title} />
        ) : null}

        <p className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/world-cup-2026/methods">Methods</Link>
          <a href={`/data/editions/${edition.competition.id}/${edition.edition_id}.json`} download>
            Download the data
          </a>
        </p>
      </Page>
    </article>
  );
}
