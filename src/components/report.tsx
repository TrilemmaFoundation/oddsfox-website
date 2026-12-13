import type { CSSProperties } from "react";
import { barColour } from "@/lib/bar-colour";
import type { Edition, Venue } from "@/lib/editions";
import { afterFeesResult } from "@/lib/findings";
import { compactTradeSize, formatMoney, formatMoneyWhole, formatShare, formatSignedShare } from "@/lib/format";
import type { DrawnRow } from "@/lib/returns";
import { lowerEdge } from "@/lib/size-split";
import type { Cutoff } from "@/lib/size-stats";
import { VENUES } from "@/lib/venues";
import styles from "./report.module.css";

export function Stats({ summary, venue }: { summary: Edition["summary"]; venue: Venue }) {
  const result = afterFeesResult(summary);
  const verb = result.amount === 0 ? "Broke even" : result.lost ? "Lost" : "Gained";
  return (
    <>
      <dl className={styles.stats}>
        <div>
          <dt>{verb} after {VENUES[venue].fees}</dt>
          <dd data-testid="stat-lost">{formatMoneyWhole(result.amount)}</dd>
        </div>
        <div>
          <dt>Staked by takers</dt>
          <dd data-testid="stat-staked">{formatMoney(summary.taker_cost)}</dd>
        </div>
        <div>
          <dt>Trades that lost, before fees</dt>
          <dd data-testid="stat-losing-share">{formatShare(summary.losing_trade_share)}</dd>
        </div>
      </dl>
      <p className="mt-6 max-w-reading">
        Takers are the traders who accept a posted price. We measure each trade as if they held the contract to settlement.
      </p>
    </>
  );
}

export function LossBreakdown({ otherSide, fees, venue }: { otherSide: number; fees: number; venue: Venue }) {
  return (
    <figure className={styles.split}>
      <figcaption>Taker losses after {VENUES[venue].fees}</figcaption>
      <div className={styles.splitBar} aria-hidden="true">
        <span className="bg-danger" style={{ flexGrow: otherSide }} />
        <span className={styles.fees} style={{ flexGrow: fees }} />
      </div>
      <dl>
        <div>
          <dt data-chart-text>Other side, before fees</dt>
          <dd data-chart-text>{formatMoney(otherSide)}</dd>
        </div>
        <div>
          <dt data-chart-text>{VENUES[venue].venueFees}</dt>
          <dd data-chart-text>{formatMoney(fees)}</dd>
        </div>
      </dl>
    </figure>
  );
}

const fills = { danger: "bg-danger", success: "bg-success", neutral: "bg-slate" };

type ChartProps = { rows: DrawnRow[]; venue: Venue } & (
  | { dimension: "size"; cutoff: Cutoff | null }
  | { dimension: "price"; worstBucket?: string }
);

function priceLabel(row: DrawnRow) {
  const match = /^(\d+)-(\d+)$/.exec(row.bucket);
  return match ? `${Number(match[1])}–${Number(match[2])}¢` : row.label;
}

// A single, linear scale on either side of zero. Signed values remain available without the bars.
export function ReturnChart(props: ChartProps) {
  const { rows, dimension } = props;
  const down = Math.max(0, ...rows.map((row) => -row.rate));
  const up = Math.max(0, ...rows.map((row) => row.rate));
  const range = down + up || 1;
  const scale = { "--zero": `${(down / range) * 100}%` } as CSSProperties;
  return (
    <figure className={styles.chart} data-dimension={dimension} style={scale}>
      <figcaption>Return after {VENUES[props.venue].fees} by {dimension === "size" ? "trade size" : "entry price"}</figcaption>
      <div className={styles.axis} aria-hidden="true">
        <span>{dimension === "size" ? "Trade size" : "Entry price"}</span>
        <div><span>0%</span></div>
        <span>Return</span>
      </div>
      <ul>
        {rows.map((row) => {
          const cutoff = dimension === "size" && props.cutoff && lowerEdge(row.label) === props.cutoff.edge;
          const worst = dimension === "price" && row.bucket === props.worstBucket;
          const width = `${(Math.abs(row.rate) / range) * 100}%`;
          return (
            <li key={row.bucket} className={cutoff ? styles.cutoff : worst ? styles.worst : undefined}>
              <span data-chart-text>{dimension === "price" ? priceLabel(row) : compactTradeSize(row.label)}</span>
              <div className={styles.plot} aria-hidden="true">
                <span
                  data-bar
                  data-zero={row.rate === 0 || undefined}
                  className={fills[barColour(row.rate)]}
                  style={row.rate < 0 ? { right: "calc(100% - var(--zero))", width } : { left: "var(--zero)", width }}
                />
              </div>
              <span data-chart-text>{formatSignedShare(row.rate)}</span>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}
