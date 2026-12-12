import type { Edition, Segment } from "@/lib/editions";
import { formatCount, formatDollars, formatMoney, formatMoneyRange, formatShare } from "@/lib/format";

const SCHEMA_URL = "https://github.com/TrilemmaFoundation/oddsfox/blob/main/kalshi-sports/docs/loss-edition-v1.md";

export function Headline({ summary }: { summary: Edition["summary"] }) {
  const items = [
    {
      term: "Taker P&L before fees (negative = takers lost)",
      value: formatMoney(summary.taker_pnl),
      testId: "taker-pnl",
    },
    {
      term: "Taker P&L after fees (estimated)",
      value: formatMoneyRange(summary.taker_pnl_after_fees_low, summary.taker_pnl_after_fees_high),
      testId: "taker-pnl-after-fees",
    },
    { term: "Share of trades that lost", value: formatShare(summary.losing_trade_share), testId: "losing-trade-share" },
    {
      term: "Cost on losing trades (share of all taker cost)",
      value: formatShare(summary.losing_cost_share),
      testId: "losing-cost-share",
    },
    { term: "Total taker cost", value: formatMoney(summary.taker_cost), testId: "taker-cost" },
    { term: "Estimated taker fees", value: formatMoneyRange(summary.taker_fees_low, summary.taker_fees_high), testId: "fees" },
  ];
  return (
    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <div key={item.term} className="space-y-1 rounded-card border border-periwinkle bg-ghost p-5">
          <dt className="text-sm text-navy">{item.term}</dt>
          <dd data-testid={item.testId} className="text-2xl font-bold tabular-nums">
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
          <span data-testid="avg-loss-per-trader" className="font-semibold tabular-nums">{formatMoney(people.avg_net_taker_loss_per_trader)}</span>{" "}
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
          <h3 className="font-semibold">Other cited figures</h3>
          <ul className="list-disc space-y-2 pl-6 text-sm text-navy">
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

export function TopTable({ caption, rows }: { caption: string; rows: Segment[] }) {
  const top = [...rows].sort((a, b) => a.sort - b.sort).slice(0, 10);
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full border-collapse text-left text-sm tabular-nums">
        <caption className="mb-2 text-left text-sm text-navy">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className="border-b border-periwinkle py-1 pr-4 font-semibold text-navy">
              Rank
            </th>
            <th scope="col" className="border-b border-periwinkle py-1 pr-4 font-semibold text-navy">
              Segment
            </th>
            <th scope="col" className="border-b border-periwinkle py-1 pr-4 font-semibold text-navy">
              Taker cost
            </th>
            <th scope="col" className="border-b border-periwinkle py-1 pr-4 font-semibold text-navy">
              Taker P&amp;L
            </th>
          </tr>
        </thead>
        <tbody>
          {top.map((row, i) => (
            <tr key={row.bucket}>
              <td className="border-b border-periwinkle py-1 pr-4">{i + 1}</td>
              <td className="border-b border-periwinkle py-1 pr-4">{row.label}</td>
              <td className="border-b border-periwinkle py-1 pr-4">{formatDollars(row.taker_cost)}</td>
              <td className="border-b border-periwinkle py-1 pr-4">{formatDollars(row.taker_pnl)}</td>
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
    <div className="space-y-2 text-sm">
      <p>
        Edition data: <a href={`${base}.json`}>{file}</a> and its <a href={`${base}.sha256`}>SHA-256 digest</a>. To check a
        download, put both files in one folder and run:
      </p>
      <pre tabIndex={0} className="overflow-x-auto rounded-button border border-periwinkle bg-white p-3 text-xs">
        <code>{`h=$(cat ${edition.edition_id}.sha256) && echo "$h  ${file}" | shasum -a 256 -c`}</code>
      </pre>
      <p className="text-navy">
        The edition format is documented in the <a href={SCHEMA_URL}>loss edition schema</a>.
      </p>
    </div>
  );
}

export function Pending({ title }: { title: string }) {
  return (
    <section className="mx-auto max-w-reading space-y-4 px-4 py-12">
      <h1 className="text-3xl">{title}</h1>
      <p className="text-navy">First edition pending.</p>
      <p className="text-navy">The first report appears here once its data file and SHA-256 digest are published.</p>
    </section>
  );
}
