import type { Edition } from "@/lib/editions";
import { formatCount, formatMoney, formatMoneyWhole, formatShare, formatSignedShare } from "@/lib/format";
import { afterFeesResult } from "@/lib/findings";
import { formatCorrelation, formatPoints, MIN_CLUSTERS, type Estimate, type SizeStatRow } from "@/lib/size-stats";

const SCHEMA_URL = "https://github.com/TrilemmaFoundation/oddsfox/blob/main/kalshi-sports/docs/loss-edition-v1.md";

// Three figures in a row on paper: the number, then its term beneath it, on the lower fee estimate like the rest of the report.
export function Stats({ summary }: { summary: Edition["summary"] }) {
  const result = afterFeesResult(summary);
  const items = [
    {
      term: result.lost ? "Lost after fees" : "Gained after fees",
      value: formatMoneyWhole(result.amount),
      testId: "stat-lost",
    },
    { term: "Staked", value: formatMoney(summary.taker_cost), testId: "stat-staked" },
    { term: "Trades that lost, before fees", value: formatShare(summary.losing_trade_share), testId: "stat-losing-share" },
  ];
  return (
    <dl className="grid gap-6 sm:grid-cols-3">
      {items.map((item) => (
        <div key={item.term} className="flex flex-col-reverse justify-end gap-1">
          <dt className="text-slate">{item.term}</dt>
          <dd data-testid={item.testId} className="figure-text tabular-nums">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function intervalText(e: Estimate, format: (value: number) => string = formatSignedShare): string {
  return e.low === null || e.high === null ? "too few events" : `${format(e.low)} to ${format(e.high)}`;
}

const head = "px-3 py-2 text-right font-semibold first:pl-0 first:text-left last:pr-0";
const cell = "px-3 py-2 text-right tabular-nums whitespace-nowrap first:pl-0 first:text-left last:pr-0";

// Large against small trades at each cutoff: the return on each side, and the gap between them with its 95% interval.
export function SizeGapTable({ rows }: { rows: SizeStatRow[] }) {
  return (
    <div tabIndex={0} role="region" aria-label="Large against small trades at each cutoff" className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">Return after fees of large and small trades at each cutoff, with the gap and its 95% interval</caption>
        <thead>
          <tr className="border-b border-line align-bottom">
            <th scope="col" className={head}>Large trades</th>
            <th scope="col" className={head}>Events with large trades</th>
            <th scope="col" className={head}>Large trades returned</th>
            <th scope="col" className={head}>Smaller trades returned</th>
            <th scope="col" className={head}>Gap</th>
            <th scope="col" className={head}>95% interval</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) =>
            row.cutoff ? (
              <tr key={row.bucket} className="border-b border-line">
                <th scope="row" className={`${cell} font-normal`}>{row.cutoff.label}</th>
                <td className={cell}>{formatCount(row.cutoff.gap.clusters)}</td>
                <td className={cell}>{formatSignedShare(row.cutoff.over)}</td>
                <td className={cell}>{formatSignedShare(row.cutoff.under)}</td>
                <td className={cell}>{formatPoints(row.cutoff.gap.rate)}</td>
                <td className={cell}>{intervalText(row.cutoff.gap, formatPoints)}</td>
              </tr>
            ) : null,
          )}
        </tbody>
      </table>
    </div>
  );
}

// Each size on its own: its return with its 95% interval, and what the prices paid would explain. The table scrolls sideways
// on a narrow screen.
export function SizeStatsTable({ rows }: { rows: SizeStatRow[] }) {
  return (
    <div tabIndex={0} role="region" aria-label="Return by trade size with 95% intervals" className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">Return after fees by trade size, with 95% intervals</caption>
        <thead>
          <tr className="border-b border-line align-bottom">
            <th scope="col" className={head}>Trade size</th>
            <th scope="col" className={head}>Events</th>
            <th scope="col" className={head}>Return after fees</th>
            <th scope="col" className={head}>95% interval</th>
            <th scope="col" className={head}>Expected from prices paid</th>
            <th scope="col" className={head}>Return minus expected</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.bucket} className="border-b border-line">
              <th scope="row" className={`${cell} font-normal`}>{row.label}</th>
              <td className={cell}>{formatCount(row.own.clusters)}</td>
              <td className={cell}>{formatSignedShare(row.own.rate)}</td>
              <td className={cell}>{intervalText(row.own)}</td>
              <td className={cell}>{formatSignedShare(row.priceMix)}</td>
              <td className={cell}>{formatPoints(row.excess)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type Correlations = NonNullable<Edition["size_stats"]>["correlations"];

export function SizeStatsNotes({
  clusters,
  correlations,
  sizes,
  certainty,
}: {
  clusters: number;
  correlations: Correlations;
  sizes: number;
  certainty: string | null;
}) {
  return (
    <div className="max-w-reading space-y-3 text-slate">
      {certainty ? <p>{certainty}</p> : null}
      <p>
        Across the {sizes} trade sizes, the rank correlation between size and return is {formatCorrelation(correlations.bucket_rank)}.
        Across single trades, the correlation between a trade&apos;s size (log dollars) and its return is{" "}
        {formatCorrelation(correlations.trade_size_return)}, and between its size and whether it did not lose,{" "}
        {formatCorrelation(correlations.trade_size_win)}. These are plain correlations, with no interval.
      </p>
      <p>
        Intervals are 95%, from standard errors clustered on the {formatCount(clusters)} matches and tournament events, because trades
        on one event are correlated. The gap is the large trades&apos; return minus the smaller trades&apos; return, with an interval for that
        difference. An interval that contains zero means the result could be chance, and a size with fewer than{" "}
        {MIN_CLUSTERS} events gets no interval. &quot;Expected from prices
        paid&quot; is the return a size would have had if each of its trades earned the average return of its entry price, so
        return minus expected is what the prices paid at that size do not explain. Retail and institutions are read from trade size:
        the data has no accounts, so a trade&apos;s size stands in for who made it.
      </p>
    </div>
  );
}

type Context = Edition["external_context"];

export function People({ summary, people, notes }: { summary: Edition["summary"] } & Context) {
  const result = afterFeesResult(summary);
  return (
    <div className="space-y-4">
      {people ? (
        <p>
          Total taker {result.lost ? "loss" : "gain"} after fees across this edition ({formatMoney(result.amount)}), divided by the{" "}
          {formatCount(people.traders)} traders reported by <a href={people.source_url}>{people.source_title}</a>, is{" "}
          <span data-testid="avg-loss-per-trader" className="tabular-nums">{formatMoney(Math.abs(people.avg_net_taker_loss_per_trader))}</span>{" "}
          per trader. This is a group average, not a count of people who lost.
        </p>
      ) : (
        <p>
          Kalshi&apos;s public data has no account IDs, so the number of people who lost money cannot be counted. No credible
          published figure exists for this edition.
        </p>
      )}
      {notes.length > 0 ? (
        <div className="space-y-2">
          <h3 className="term">Other cited figures</h3>
          <ul className="list-disc space-y-2 pl-6 text-slate">
            {notes.map((note, i) => (
              <li key={i}>
                {note.text} <a href={note.source_url}>{note.source_title}</a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

// Links to the served edition files. Both are under public/data/editions, so the paths are built from the loaded edition.
export function EditionFiles({ edition }: { edition: Edition }) {
  const base = `/data/editions/${edition.competition.id}/${edition.edition_id}`;
  const file = `${edition.edition_id}.json`;
  return (
    <div className="space-y-2">
      <p>
        Edition data: <a href={`${base}.json`}>{file}</a> and its <a href={`${base}.sha256`}>SHA-256 digest</a>. To check a download:
      </p>
      <pre tabIndex={0} className="overflow-x-auto rounded-button border border-line p-3 text-xs">
        <code>{`h=$(cat ${edition.edition_id}.sha256) && echo "$h  ${file}" | shasum -a 256 -c`}</code>
      </pre>
      <p>
        Format: <a href={SCHEMA_URL}>loss edition schema</a>.
      </p>
    </div>
  );
}
