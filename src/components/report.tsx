import type { Edition, Segment } from "@/lib/editions";
import { formatCount, formatDollars, formatMoney, formatMoneyWhole, formatShare } from "@/lib/format";
import { afterFeesResult, byAfterFeeLoss } from "@/lib/findings";

const SCHEMA_URL = "https://github.com/TrilemmaFoundation/oddsfox/blob/main/kalshi-sports/docs/loss-edition-v1.md";

// Three figures for the report's header band, on the lower fee estimate like the rest of the report.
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
    <dl className="grid gap-4 sm:grid-cols-3">
      {items.map((item) => (
        <div key={item.term} className="space-y-1 rounded-card bg-ink-raised p-6">
          <dt className="text-mist">{item.term}</dt>
          <dd data-testid={item.testId} className="figure-text tabular-nums">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

type Context = Edition["external_context"];

export function People({ summary, people, notes }: { summary: Edition["summary"] } & Context) {
  return (
    <div className="space-y-4">
      {people ? (
        <p>
          Total taker loss after fees across this edition ({formatMoney(-summary.taker_pnl_after_fees_high)}), divided by the{" "}
          {formatCount(people.traders)} traders reported by <a href={people.source_url}>{people.source_title}</a>, is{" "}
          <span data-testid="avg-loss-per-trader" className="tabular-nums">{formatMoney(people.avg_net_taker_loss_per_trader)}</span>{" "}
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

// The ten largest losses after fees, most loss first.
export function TopTable({ caption, rows }: { caption: string; rows: Segment[] }) {
  const top = byAfterFeeLoss(rows).slice(0, 10);
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full border-collapse text-left tabular-nums">
        <caption className="mb-2 text-left text-slate">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className="label border-b border-line py-2 pr-4 text-slate">
              Rank
            </th>
            <th scope="col" className="label border-b border-line py-2 pr-4 text-slate">
              Segment
            </th>
            <th scope="col" className="label border-b border-line py-2 pr-4 text-right text-slate">
              Staked
            </th>
            <th scope="col" className="label border-b border-line py-2 text-right text-slate">
              Result after fees
            </th>
          </tr>
        </thead>
        <tbody>
          {top.map((row, i) => (
            <tr key={row.bucket}>
              <td className="border-b border-line py-2 pr-4">{i + 1}</td>
              <td className="border-b border-line py-2 pr-4">{row.label}</td>
              <td className="border-b border-line py-2 pr-4 text-right">{formatDollars(row.taker_cost)}</td>
              <td className="border-b border-line py-2 text-right">{formatDollars(row.taker_pnl_after_fees_high)}</td>
            </tr>
          ))}
        </tbody>
      </table>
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
        Edition data: <a href={`${base}.json`}>{file}</a> and its <a href={`${base}.sha256`}>SHA-256 digest</a>. To check a
        download, put both files in one folder and run:
      </p>
      <pre tabIndex={0} className="overflow-x-auto rounded-button border border-line p-3 text-xs">
        <code>{`h=$(cat ${edition.edition_id}.sha256) && echo "$h  ${file}" | shasum -a 256 -c`}</code>
      </pre>
      <p className="text-slate">
        The edition format is documented in the <a href={SCHEMA_URL}>loss edition schema</a>.
      </p>
    </div>
  );
}
