import type { ReactNode } from "react";
import type { Edition, Segment } from "@/lib/editions";
import { formatCount, formatDollars, formatMoney, formatShare } from "@/lib/format";

// Table for a chart. The summary names the chart so each toggle is distinct for screen reader users.
export function DataTable({ name, head, rows }: { name: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-medium underline underline-offset-4">Show data table: {name}</summary>
      <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label={`Data table: ${name}`}>
        <table className="w-full border-collapse text-left tabular-nums">
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h} scope="col" className="border-b border-neutral-300 py-1 pr-4 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((cells, i) => (
              <tr key={i}>
                {cells.map((cell, j) => (
                  <td key={j} className="border-b border-neutral-200 py-1 pr-4 align-top">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export type DiffRow = { label: string; value: number; text: string };

// Diverging bars around a visible zero line: negative values extend left in the loss accent, positive values right in gray.
export function DiffBars({
  name,
  caption,
  legend,
  rows,
  head,
  tableRows,
}: {
  name: string;
  caption: string;
  legend: string;
  rows: DiffRow[];
  head: string[];
  tableRows: ReactNode[][];
}) {
  const max = Math.max(...rows.map((r) => Math.abs(r.value)), 1);
  return (
    <figure className="space-y-3">
      <figcaption className="text-sm text-neutral-700">
        {caption} <span className="text-neutral-600">{legend}</span>
      </figcaption>
      <ul className="space-y-2">
        {rows.map((row) => {
          const width = `${(Math.abs(row.value) / max) * 50}%`;
          const negative = row.value < 0;
          return (
            <li key={row.label} className="grid grid-cols-[8.5rem_1fr_auto] items-center gap-x-3 text-sm">
              <span className="min-w-0 break-words" data-chart-text>
                {row.label}
              </span>
              <div className="relative h-5 bg-neutral-100">
                <span className="absolute inset-y-0 left-1/2 w-px bg-neutral-700" aria-hidden="true" />
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 ${negative ? "bg-loss" : "bg-neutral-500"}`}
                  style={negative ? { right: "50%", width } : { left: "50%", width }}
                />
              </div>
              <span className="text-right tabular-nums" data-chart-text>
                {row.text}
              </span>
            </li>
          );
        })}
      </ul>
      <DataTable name={name} head={head} rows={tableRows} />
    </figure>
  );
}

export function SegmentBars({ name, caption, rows }: { name: string; caption: string; rows: Segment[] }) {
  const sorted = [...rows].sort((a, b) => a.sort - b.sort);
  return (
    <DiffBars
      name={name}
      caption={caption}
      legend="Red bars: takers lost. Gray bars: takers gained. The line at the center is $0."
      rows={sorted.map((r) => ({ label: r.label, value: r.taker_pnl, text: formatMoney(r.taker_pnl) }))}
      head={["Segment", "Trades", "Taker cost", "Taker P&L", "Trades that lost (%)"]}
      tableRows={sorted.map((r) => [
        r.label,
        formatCount(r.trades),
        formatDollars(r.taker_cost),
        formatDollars(r.taker_pnl),
        formatShare(r.losing_trade_share),
      ])}
    />
  );
}

// Daily cumulative taker P&L. X is placed by UTC date; the labels are HTML so they keep their font size on phones.
export function DailyLine({ name, caption, rows }: { name: string; caption: string; rows: Edition["daily"] }) {
  const W = 640;
  const H = 220;
  const L = 8;
  const R = 8;
  const T = 12;
  const B = 12;
  const time = (date: string) => Date.parse(`${date}T00:00:00Z`);
  const t0 = time(rows[0].date);
  const span = time(rows[rows.length - 1].date) - t0 || 1;
  const x = (date: string) => L + ((time(date) - t0) / span) * (W - L - R);
  const cums = rows.map((r) => r.cum_taker_pnl);
  const lo = Math.min(0, ...cums);
  const hi = Math.max(0, ...cums);
  const range = hi - lo || 1;
  const y = (v: number) => T + ((hi - v) / range) * (H - T - B);
  const points = rows.map((r) => `${x(r.date).toFixed(1)},${y(r.cum_taker_pnl).toFixed(1)}`).join(" ");
  return (
    <figure className="space-y-3">
      <figcaption className="text-sm text-neutral-700">{caption}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={caption} className="h-auto w-full">
        <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} className="stroke-neutral-500" strokeDasharray="4 4" />
        <polyline points={points} fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-neutral-800" />
      </svg>
      <p className="flex justify-between text-sm tabular-nums text-neutral-700">
        <span>{rows[0].date}</span>
        <span>{rows[rows.length - 1].date}</span>
      </p>
      <p className="text-sm text-neutral-600">
        Cumulative taker P&amp;L runs from {formatMoney(lo)} to {formatMoney(hi)}. The dashed line is $0.
      </p>
      <DataTable
        name={name}
        head={["Date (UTC)", "Trades", "Taker P&L", "Cumulative taker P&L"]}
        rows={rows.map((r) => [
          r.period_start === r.date ? r.date : `${r.period_start} to ${r.date}`,
          formatCount(r.trades),
          formatDollars(r.taker_pnl),
          formatDollars(r.cum_taker_pnl),
        ])}
      />
    </figure>
  );
}
