import { barColour, type SignColour } from "@/lib/bar-colour";
import { formatSignedShare } from "@/lib/format";
import type { DrawnRow } from "@/lib/returns";

type BarRow = { key: string; label: string; value: number; text: string };

// The return chart rows: each drawn segment's return after fees, with its signed figure.
export function returnBars(rows: DrawnRow[]): BarRow[] {
  return rows.map((row) => ({ key: row.bucket, label: row.label, value: row.rate, text: formatSignedShare(row.rate) }));
}

// Bar colours on each surface: a loss is danger, a gain is success, and zero is the surface's neutral grey.
const BAR: Record<"dark" | "light", Record<SignColour, string>> = {
  dark: { danger: "bg-danger-dark", success: "bg-success-dark", neutral: "bg-mist" },
  light: { danger: "bg-danger", success: "bg-success", neutral: "bg-slate" },
};

// One bar per row, drawn from a zero line: positive values extend right, negative values left. Each bar takes the colour of its sign.
// The bars are decorative: each row's label and its signed figure carry the data.
// wide gives the label column room for a longer label, such as a group with its range.
export function Bars({ rows, tone, wide = false }: { rows: BarRow[]; tone: "dark" | "light"; wide?: boolean }) {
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
        return (
          <li
            key={row.key}
            className={`grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 ${wide ? "sm:grid-cols-[16rem_1fr_minmax(4rem,auto)]" : "sm:grid-cols-[10.5rem_1fr_minmax(4rem,auto)]"}`}
          >
            <span className="sm:whitespace-nowrap" data-chart-text>{row.label}</span>
            <span className="text-right tabular-nums sm:order-last" data-chart-text>
              {row.text}
            </span>
            <div className="relative col-span-2 h-6 sm:col-span-1" aria-hidden="true">
              <span className={`absolute inset-y-0 w-px ${dark ? "bg-mist" : "bg-slate"}`} style={{ left: `${zero}%` }} />
              <span
                className={`absolute inset-y-0 ${BAR[tone][barColour(row.value)]}`}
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

// One bar cut into parts by value. Both parts are money takers lost, so both are danger: the first solid, the second at 55% so the
// two can be told apart. The labels and figures under the bar carry the data.
export function SplitBar({ parts }: { parts: SplitPart[] }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0) || 1;
  return (
    <div className="space-y-3">
      <div className="flex h-6" aria-hidden="true">
        {parts.map((part, i) => (
          <span key={part.key} className={i === 0 ? "bg-danger" : "bg-danger/55"} style={{ width: `${(part.value / total) * 100}%` }} />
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
