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
export function Bars({ rows, tone }: { rows: BarRow[]; tone: "dark" | "light" }) {
  const down = Math.max(0, ...rows.map((r) => -r.value));
  const up = Math.max(0, ...rows.map((r) => r.value));
  const range = down + up || 1;
  const zero = (down / range) * 100;
  const dark = tone === "dark";
  return (
    <ul className="@container space-y-3">
      {rows.map((row) => {
        const width = `${(Math.abs(row.value) / range) * 100}%`;
        const positive = row.value > 0;
        return (
          <li
            key={row.key}
            className="grid grid-cols-1 items-center gap-x-4 gap-y-1 @min-[16rem]:grid-cols-[1fr_auto] @min-[27rem]:grid-cols-[10.5rem_1fr_minmax(4rem,auto)]"
          >
            <span data-chart-text>{row.label}</span>
            <span className="font-semibold tabular-nums @min-[16rem]:text-right @min-[27rem]:order-last" data-chart-text>
              {row.text}
            </span>
            <div className="relative col-span-full h-4 @min-[27rem]:col-span-1 @min-[27rem]:h-6" aria-hidden="true">
              {/* A nonzero return can be narrower than one pixel on a phone; keep a 1px minimum, as the report chart does. */}
              <span className={`absolute inset-y-0 w-px ${dark ? "bg-mist" : "bg-slate"}`} style={{ left: `${zero}%` }} />
              <span
                className={`absolute inset-y-0 ${BAR[tone][barColour(row.value)]}`}
                style={positive ? { left: `${zero}%`, width, minWidth: row.value !== 0 ? 1 : undefined } : { right: `${100 - zero}%`, width, minWidth: row.value !== 0 ? 1 : undefined }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
