import type { Metadata } from "next";
import Link from "next/link";
import { currentEdition, WORLD_CUP_2026 } from "@/lib/editions";
import { formatCount, formatDate, formatDollars, formatMoney, formatMoneyRange } from "@/lib/format";
import { ChartFigure, DailyLine, DiffBars, SegmentBars } from "@/components/charts";
import { dailyFinding } from "@/lib/findings";
import { EditionFiles, Headline, People, Pending, TopTable } from "@/components/report";

export const metadata: Metadata = { title: "2026 FIFA World Cup report" };

// Phrase for a signed amount, so captions never say "loss of -$8.4M".
function takerPhrase(value: number): string {
  return value < 0 ? `Takers lost ${formatMoney(-value)}` : `Takers gained ${formatMoney(value)}`;
}

export default function WorldCupReport() {
  const edition = currentEdition(WORLD_CUP_2026);
  if (!edition) return <Pending title="2026 FIFA World Cup" />;
  const { summary, segments, external_context: context } = edition;
  const breakdowns = [
    { id: "market-class", title: "Market class", caption: "Taker P&L by market class, before fees.", rows: segments.market_class },
    { id: "stage", title: "Stage", caption: "Taker P&L by tournament stage, before fees.", rows: segments.stage },
    { id: "phase", title: "Phase", caption: "Taker P&L by phase (futures, pre-match, in-play), before fees.", rows: segments.phase },
    { id: "price", title: "Entry price", caption: "Taker P&L by entry price (taker side, in cents), before fees.", rows: segments.price_bucket },
    { id: "size", title: "Trade size", caption: "Taker P&L by trade size (taker cost), before fees.", rows: segments.size_bucket },
  ];
  const daily = dailyFinding(summary, edition.daily);
  const feeLow = summary.taker_fees_low + summary.maker_fees_low;
  const feeHigh = summary.taker_fees_high + summary.maker_fees_high;
  const flowRows = [
    { label: "Taker P&L, before fees", value: summary.taker_pnl, text: formatMoney(summary.taker_pnl) },
    { label: "Maker P&L, before fees", value: summary.maker_pnl, text: formatMoney(summary.maker_pnl) },
    { label: "Kalshi fees, both sides (estimated)", value: (feeLow + feeHigh) / 2, text: formatMoneyRange(feeLow, feeHigh) },
  ];
  return (
    <article>
      <header className="bg-ink text-paper">
        <div className="mx-auto max-w-content space-y-6 px-6 py-16 sm:px-12">
          <p className="text-mist">
            Edition {edition.edition_id}, generated {edition.generated_at}. Trades from {edition.data.first_trade_at.slice(0, 10)} to{" "}
            {edition.data.last_trade_at.slice(0, 10)}.
          </p>
          <h1 className="title">Who lost money on Kalshi&apos;s 2026 World Cup markets</h1>
          <p className="max-w-reading">
            The taker is the aggressor who buys at the posted price, and the maker is the resting order it trades against. Each
            trade is valued at settlement from the taker&apos;s side.{" "}
            <Link href="/world-cup-2026/methods" className="text-periwinkle focus-visible:outline-gold">
              How these numbers are computed
            </Link>
            .
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-content space-y-8 px-6 py-16 sm:px-12">
        <section aria-labelledby="headline" className="space-y-4">
          <h2 id="headline" className="label text-blue">
            Headline numbers
          </h2>
          <Headline summary={summary} />
          <p className="text-slate">
            The after-fee range runs from the high fee estimate (rounded up to the cent per fill) to the low estimate (unrounded).
            Where both ends round to the same figure, it reads as &ldquo;about&rdquo;.
          </p>
        </section>

        <section aria-labelledby="flow" className="space-y-4 rounded-card border border-line bg-white p-6">
          <h2 id="flow" className="label text-blue">
            Where the taker loss goes
          </h2>
          <DiffBars
            name="where the taker loss goes"
            caption={`${takerPhrase(summary.taker_pnl)} before fees. Makers gained the same amount before fees, and Kalshi collects estimated fees from both sides.`}
            legend="Gold bar: takers lost. Blue bars: makers gained, and Kalshi fees (estimated range)."
            rows={flowRows}
            head={["Flow", "Amount"]}
            tableRows={flowRows.map((r) => [r.label, r.text])}
          />
        </section>

        <section aria-labelledby="people" className="space-y-4 rounded-card border border-line bg-white p-6">
          <h2 id="people" className="label text-blue">
            People
          </h2>
          <People summary={summary} people={context.people} notes={context.notes} />
        </section>

        <section aria-labelledby="breakdowns" className="space-y-6 rounded-card border border-line bg-white p-6">
          <h2 id="breakdowns" className="label text-blue">
            Breakdowns
          </h2>
          <div className="grid gap-x-8 gap-y-10 lg:grid-cols-2">
            {breakdowns.map((b) => (
              <div key={b.id} className="space-y-3">
                <h3 className="term">{b.title}</h3>
                <SegmentBars name={b.title.toLowerCase()} caption={b.caption} rows={b.rows} />
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="daily" className="space-y-4 rounded-card border border-line bg-white p-6">
          <h2 id="daily" className="label text-blue">
            Cumulative result after fees by day
          </h2>
          <ChartFigure
            caption={
              daily.startsOn
                ? `Cumulative result after fees by UTC trade date, from ${formatDate(daily.startsOn)}. Trades before then total under 1% of the amount staked.`
                : "Cumulative result after fees by UTC trade date."
            }
            table={{
              name: "cumulative result after fees by day",
              head: ["Date (UTC)", "Trades", "Result after fees", "Cumulative after fees"],
              rows: daily.days.map((r) => [
                r.period_start === r.date ? r.date : `${r.period_start} to ${r.date}`,
                formatCount(r.trades),
                formatDollars(r.net),
                formatDollars(r.cum),
              ]),
            }}
          >
            <DailyLine points={daily.active.map((r) => ({ date: r.date, cum: r.cum }))} worst={daily.worst?.date ?? null} />
          </ChartFigure>
        </section>

        <section aria-labelledby="top" className="space-y-8 rounded-card border border-line bg-white p-6">
          <h2 id="top" className="label text-blue">
            Largest losses
          </h2>
          <TopTable caption="Top 10 matches by taker P&L, before fees (most negative first)." rows={segments.match} />
          <TopTable
            caption="Top 10 teams by taker P&L, before fees. Covers only markets where that team is the YES side."
            rows={segments.team}
          />
          <p className="text-slate">
            Dollar amounts in tables are whole dollars, for example {formatDollars(summary.taker_pnl)} for taker P&amp;L before fees.
          </p>
        </section>

        <section aria-labelledby="files" className="space-y-3 rounded-card border border-line bg-white p-6">
          <h2 id="files" className="label text-blue">
            Data files
          </h2>
          <EditionFiles edition={edition} />
        </section>
      </div>
    </article>
  );
}
