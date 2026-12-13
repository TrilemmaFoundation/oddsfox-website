import type { Metadata } from "next";
import Link from "next/link";
import { currentEdition, WORLD_CUP_2026 } from "@/lib/editions";
import { formatCount, formatDate, formatDollars, formatMoney, formatSignedShare } from "@/lib/format";
import { Bars, ChartFigure, DailyLine, SplitBar, type BarRow, type ChartTable } from "@/components/charts";
import { Finding, PageHeader } from "@/components/page";
import { EditionFiles, People, Stats, TopTable } from "@/components/report";
import { dailyFinding, matchFinding, moneySplitFinding, priceFinding, sizeFinding, worstBucket } from "@/lib/findings";
import { returnRows, type ReturnRow } from "@/lib/returns";

export const metadata: Metadata = { title: "2026 FIFA World Cup report" };

const TITLE = "Who lost money on Kalshi's 2026 World Cup markets";
const RETURN_HEAD = ["Trades", "Staked", "Result after fees", "Return after fees"];

// One grey bar per row with a stake; a row with nothing staked has no return and no bar.
function returnBars(rows: ReturnRow[]): BarRow[] {
  return rows.flatMap((row) =>
    row.rate === null ? [] : [{ key: row.bucket, label: row.label, value: row.rate, text: formatSignedShare(row.rate) }],
  );
}

function returnCells(rows: ReturnRow[]): ChartTable["rows"] {
  return rows.map((row) => [
    row.label,
    formatCount(row.trades),
    formatDollars(row.cost),
    formatDollars(row.net),
    row.rate === null ? "No stake" : formatSignedShare(row.rate),
  ]);
}

const sectionTitle = "figure-text";
const summaryClass = "term min-h-11 cursor-pointer content-center underline underline-offset-[3px]";

export default function WorldCupReport() {
  const edition = currentEdition(WORLD_CUP_2026);
  if (!edition) {
    return (
      <article>
        <PageHeader eyebrow="2026 FIFA World Cup" title={TITLE} />
        <div className="mx-auto max-w-content px-6 py-16 sm:px-12">
          <div className="max-w-reading space-y-4">
            <p className="text-slate">First edition pending.</p>
            <p className="text-slate">The first report appears here once its data file and SHA-256 digest are published.</p>
          </div>
        </div>
      </article>
    );
  }
  const { summary, segments, external_context: context } = edition;
  const money = moneySplitFinding(summary);
  const sizes = sizeFinding(segments.size_bucket);
  const price = priceFinding(segments.price_bucket);
  const daily = dailyFinding(summary, edition.daily);
  const matches = matchFinding(segments.match);
  const breakdowns = [
    { id: "market-class", title: "Market class", rows: segments.market_class },
    { id: "stage", title: "Stage", rows: segments.stage },
    { id: "phase", title: "Phase", rows: segments.phase },
  ].filter((b) => b.rows.length > 0);
  const matchCount = matches.top.length;
  return (
    <article>
      <PageHeader eyebrow="2026 FIFA World Cup" title={TITLE}>
        <Stats summary={summary} />
        <p className="text-mist">
          <Link href="/world-cup-2026/methods" className="text-periwinkle focus-visible:outline-gold">
            How these numbers are computed
          </Link>
        </p>
      </PageHeader>

      <div className="mx-auto max-w-content space-y-16 px-6 py-16 sm:px-12">
        {money.parts ? (
          <Finding
            id="money"
            topic="Where the money went"
            title={money.title}
            caption="Taker loss after fees, on the low fee estimate. Kalshi's share is its taker fees; maker fees come out of the other side's share."
            table={{
              name: "where the money went",
              head: ["Part", "Amount"],
              rows: [
                ["Other side of the trade", formatMoney(money.parts.otherSide)],
                ["Kalshi taker fees (estimated)", formatMoney(money.parts.fees)],
                ["Lost after fees", formatMoney(money.parts.total)],
              ],
            }}
          >
            <SplitBar
              highlight="fees"
              parts={[
                { key: "other", label: "Other side of the trade", value: money.parts.otherSide, text: formatMoney(money.parts.otherSide) },
                { key: "fees", label: "Kalshi taker fees (estimated)", value: money.parts.fees, text: formatMoney(money.parts.fees) },
              ]}
            />
          </Finding>
        ) : (
          <Finding id="money" topic="Where the money went" title={money.title} caption="" />
        )}

        {sizes.rows.length > 0 ? (
          <Finding
            id="size"
            topic="Trade size"
            title={sizes.title}
            caption="Return after fees: the result after fees divided by what was staked, by trade size."
            table={{ name: "trade size", head: ["Trade size", ...RETURN_HEAD], rows: returnCells(sizes.rows) }}
          >
            <Bars tone="light" highlight={sizes.highlight} rows={returnBars(sizes.rows)} />
          </Finding>
        ) : null}

        {price.rows.length > 0 ? (
          <Finding
            id="price"
            topic="Entry price"
            title={price.title}
            caption="Return after fees by entry price, the taker's price per contract in cents."
            table={{ name: "entry price", head: ["Entry price", ...RETURN_HEAD], rows: returnCells(price.rows) }}
          >
            <Bars tone="light" highlight={price.highlight} rows={returnBars(price.rows)} />
          </Finding>
        ) : null}

        <Finding
          id="daily"
          topic="Day by day"
          title={daily.title}
          caption={
            daily.startsOn
              ? `Cumulative result after fees by UTC trade date, from ${formatDate(daily.startsOn)}. Trades before then total under 1% of the amount staked.`
              : "Cumulative result after fees by UTC trade date."
          }
          table={{
            name: "cumulative result after fees by day",
            head: ["Date (UTC)", "Trades", "Result after fees", "Cumulative after fees"],
            rows: daily.days.map((row) => [
              row.period_start === row.date ? row.date : `${row.period_start} to ${row.date}`,
              formatCount(row.trades),
              formatDollars(row.net),
              formatDollars(row.cum),
            ]),
          }}
        >
          <DailyLine
            points={daily.active.map((row) => ({ date: row.date, start: row.period_start, cum: row.cum }))}
            worst={daily.worstCharted?.date ?? null}
          />
        </Finding>

        {matches.title !== null ? (
          matchCount > 0 ? (
            <Finding
              id="matches"
              topic="Matches"
              title={matches.title}
              caption={
                matchCount === 1
                  ? "Result after fees for the only match with a loss."
                  : `Result after fees for the ${matchCount} matches with the largest loss.`
              }
              table={{
                name: "matches",
                head: ["Match", "Staked", "Result after fees"],
                rows: matches.top.map((row) => [row.label, formatDollars(row.taker_cost), formatDollars(row.taker_pnl_after_fees_high)]),
              }}
            >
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
          ) : (
            <Finding id="matches" topic="Matches" title={matches.title} caption="" />
          )
        ) : null}

        <section aria-labelledby="people" className="max-w-reading space-y-4">
          <h2 id="people" className={sectionTitle}>
            How many people?
          </h2>
          <People summary={summary} people={context.people} notes={context.notes} />
        </section>

        <section aria-labelledby="more" className="max-w-reading space-y-4">
          <h2 id="more" className={sectionTitle}>
            More breakdowns
          </h2>
          {breakdowns.map((b) => {
            const rows = returnRows(b.rows);
            const worst = worstBucket(b.rows);
            return (
              <details key={b.id} className="border-t border-line py-4">
                <summary className={summaryClass}>{b.title}</summary>
                <div className="mt-4">
                  <ChartFigure
                    caption={`Return after fees by ${b.title.toLowerCase()}.${worst ? " Gold marks the lowest." : ""}`}
                    table={{ name: b.title.toLowerCase(), head: [b.title, ...RETURN_HEAD], rows: returnCells(rows) }}
                  >
                    <Bars tone="light" highlight={worst} rows={returnBars(rows)} />
                  </ChartFigure>
                </div>
              </details>
            );
          })}
          {segments.match.length > 0 ? (
            <details className="border-t border-line py-4">
              <summary className={summaryClass}>Top 10 matches</summary>
              <div className="mt-4">
                <TopTable caption="Top 10 matches by result after fees, most loss first." rows={segments.match} />
              </div>
            </details>
          ) : null}
          {segments.team.length > 0 ? (
            <details className="border-t border-line py-4">
              <summary className={summaryClass}>Top 10 teams</summary>
              <div className="mt-4">
                <TopTable
                  caption="Top 10 teams by result after fees, most loss first. Covers only markets where that team is the YES side."
                  rows={segments.team}
                />
              </div>
            </details>
          ) : null}
        </section>

        <section aria-labelledby="data" className="max-w-reading space-y-4">
          <h2 id="data" className={sectionTitle}>
            Data
          </h2>
          <p className="text-slate">
            Generated {formatDate(edition.generated_at)}. Trades from {formatDate(edition.data.first_trade_at)} to{" "}
            {formatDate(edition.data.last_trade_at)}.
          </p>
          <EditionFiles edition={edition} />
        </section>
      </div>
    </article>
  );
}
