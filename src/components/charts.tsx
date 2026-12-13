import type { ReactNode } from "react";
import { formatDate } from "@/lib/format";

// Table for a chart. The summary names the chart so each toggle is distinct for screen reader users.
export function DataTable({ name, head, rows }: { name: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <details>
      <summary className="min-h-11 cursor-pointer content-center text-blue underline underline-offset-[3px]">Show data table: {name}</summary>
      <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label={`Data table: ${name}`}>
        <table className="w-full border-collapse text-left tabular-nums">
          <thead>
            <tr>
              {head.map((h, j) => (
                <th key={h} scope="col" className={`label border-b border-line py-2 text-slate ${j === 0 ? "pr-4" : "pl-4 text-right"}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((cells, i) => (
              <tr key={i}>
                {cells.map((cell, j) => (
                  <td key={j} className={`border-b border-line py-2 align-top ${j === 0 ? "pr-4" : "pl-4 text-right"}`}>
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

type DayPoint = { date: string; start: string; cum: number };

// Cumulative line on a dashed $0 line. X is placed by UTC date. The first label is the start of the first period (so a merged
// period reads from its first day), and the last label is the last date. The worst day, if it is on the chart, is a gold dot.
// The labels are HTML so they keep their font size on phones.
export function DailyLine({ points, worst }: { points: DayPoint[]; worst: string | null }) {
  const W = 640;
  const H = 220;
  const L = 8;
  const R = 8;
  const T = 12;
  const B = 12;
  const time = (date: string) => Date.parse(`${date}T00:00:00Z`);
  const t0 = time(points[0].date);
  const span = time(points[points.length - 1].date) - t0 || 1;
  const x = (date: string) => L + ((time(date) - t0) / span) * (W - L - R);
  const cums = points.map((p) => p.cum);
  const lo = Math.min(0, ...cums);
  const hi = Math.max(0, ...cums);
  const range = hi - lo || 1;
  const y = (v: number) => T + ((hi - v) / range) * (H - T - B);
  const line = points.map((p) => `${x(p.date).toFixed(1)},${y(p.cum).toFixed(1)}`).join(" ");
  const dot = points.find((p) => p.date === worst);
  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Cumulative result after fees by day" className="h-auto w-full">
        <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} className="stroke-slate" strokeDasharray="4 4" />
        <polyline points={line} fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-slate" />
        {dot ? <circle cx={x(dot.date)} cy={y(dot.cum)} r={5} className="fill-gold" /> : null}
      </svg>
      <p className="flex justify-between tabular-nums text-slate">
        <span>{formatDate(points[0].start)}</span>
        <span>{formatDate(points[points.length - 1].date)}</span>
      </p>
    </div>
  );
}

export type ChartTable = { name: string; head: string[]; rows: ReactNode[][] };

// A chart's figure: the chart, one caption line, then the data table toggle.
export function ChartFigure({ caption, table, children }: { caption: string; table: ChartTable; children: ReactNode }) {
  return (
    <figure className="space-y-4">
      {children}
      <figcaption className="text-slate">{caption}</figcaption>
      <DataTable name={table.name} head={table.head} rows={table.rows} />
    </figure>
  );
}

export type BarRow = { key: string; label: string; value: number; text: string };

// One bar per row, drawn from a zero line: positive values extend right, negative values left. The row named by `highlight`
// is gold. Tone sets the grey for ink (mist) or paper (slate tint). The bars are decorative: each row's label and figure
// carry the data.
export function Bars({ rows, tone, highlight }: { rows: BarRow[]; tone: "dark" | "light"; highlight?: string | null }) {
  const down = Math.max(0, ...rows.map((r) => -r.value));
  const up = Math.max(0, ...rows.map((r) => r.value));
  const range = down + up || 1;
  const zero = (down / range) * 100;
  const dark = tone === "dark";
  return (
    <ul className="space-y-3">
      {rows.map((row) => {
        const width = `${(Math.abs(row.value) / range) * 100}%`;
        const positive = row.value > 0;
        const color = row.key === highlight ? "bg-gold" : dark ? "bg-mist" : "bg-slate/70";
        return (
          <li key={row.key} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 sm:grid-cols-[9.5rem_1fr_minmax(4rem,auto)]">
            <span data-chart-text>{row.label}</span>
            <span className="text-right tabular-nums sm:order-last" data-chart-text>
              {row.text}
            </span>
            <div className="relative col-span-2 h-6 sm:col-span-1" aria-hidden="true">
              <span className={`absolute inset-y-0 w-px ${dark ? "bg-mist" : "bg-slate"}`} style={{ left: `${zero}%` }} />
              <span
                className={`absolute inset-y-0 ${color}`}
                style={positive ? { left: `${zero}%`, width } : { right: `${100 - zero}%`, width }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

type SplitPart = { key: string; label: string; value: number; text: string };

// One bar cut into parts by value, with the part named by `highlight` in gold. The bar is decorative; the labels and figures
// under it carry the data.
export function SplitBar({ parts, highlight }: { parts: SplitPart[]; highlight?: string | null }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0) || 1;
  return (
    <div className="space-y-3">
      <div className="flex h-6" aria-hidden="true">
        {parts.map((part) => (
          <span
            key={part.key}
            className={part.key === highlight ? "bg-gold" : "bg-slate/70"}
            style={{ width: `${(part.value / total) * 100}%` }}
          />
        ))}
      </div>
      <ul className="space-y-2">
        {parts.map((part) => (
          <li key={part.key} className="flex items-baseline justify-between gap-4">
            <span data-chart-text>{part.label}</span>
            <span className="text-right tabular-nums" data-chart-text>
              {part.text}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
