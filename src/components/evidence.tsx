import Link from "next/link";
import type { ReactNode } from "react";
import type { Edition, Venue } from "@/lib/editions";
import { compactTradeSize, formatCount, formatSignedShare } from "@/lib/format";
import {
  certaintyNote, formatCorrelation, formatPoints, MIN_CLUSTERS, statsTitle,
  type Cutoff, type Estimate, type SizeStatRow,
} from "@/lib/size-stats";
import { ROUTES } from "@/lib/routes";
import { methodsAnchor, venueAnchor } from "@/lib/sections";
import styles from "./evidence.module.css";

function intervalText(e: Estimate, format = formatSignedShare) {
  if (e.clusters < MIN_CLUSTERS) return "Too few events";
  if (e.low === null || e.high === null) return "Unavailable";
  return `${format(e.low)} to ${format(e.high)}`;
}

function EvidenceTable({ caption, columns, children }: { caption: string; columns: string[]; children: ReactNode }) {
  return (
    <>
      <p className={styles.hint}>Scroll sideways to see every column.</p>
      <div className={styles.scroller} role="region" aria-label={caption} tabIndex={0}>
        <table>
          <caption><span>{caption}</span></caption>
          <thead>
            <tr>{columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </>
  );
}

type EvidenceProps = {
  stats: NonNullable<Edition["size_stats"]>;
  rows: SizeStatRow[];
  cutoff: Cutoff | null;
  venue: Venue;
};

export function Evidence({ stats, rows, cutoff, venue }: EvidenceProps) {
  const certainty = certaintyNote(rows);
  const { correlations } = stats;
  const comparisons = rows.flatMap((row) => row.cutoff ? [row.cutoff] : []);
  return (
    <section aria-labelledby={venueAnchor(venue, "size-stats")} className={styles.evidence}>
      <h3 id={venueAnchor(venue, "size-stats")}>Statistical Evidence</h3>
      {comparisons.length > 0 && (
        <>
          <p>
            {cutoff ? (
              <>
                {statsTitle(rows)}. The 95% confidence interval for that gap is{" "}
                {intervalText(cutoff.gap, formatPoints)}.
              </>
            ) : "No cutoff met all the conditions for a headline comparison."}
          </p>
          <p>
            Each row compares returns after fees for trades at or above the cutoff with those below it.
            The gap is the difference in percentage points. The interval measures uncertainty in that gap.
          </p>
          <EvidenceTable
            caption="Returns by cutoff"
            columns={["Cutoff", "At or above", "Below", "Events at or above", "Gap", "95% interval"]}
          >
            {comparisons.map((item) => (
              <tr key={item.edge} className={item === cutoff ? styles.selected : undefined}>
                <th scope="row">{compactTradeSize(item.edge)}</th>
                <td>{formatSignedShare(item.over)}</td>
                <td>{formatSignedShare(item.under)}</td>
                <td>{formatCount(item.gap.clusters)}</td>
                <td>{formatPoints(item.gap.rate)}</td>
                <td>{intervalText(item.gap, formatPoints)}</td>
              </tr>
            ))}
          </EvidenceTable>
        </>
      )}

      <p>{certainty ?? "Read each trade size separately. An interval that includes zero leaves the direction of the return uncertain."}</p>
      <p>
        The expected return uses the average performance of trades at the same entry prices.
        The final column shows how far each size was above or below that benchmark.
      </p>
      <EvidenceTable
        caption="Individual trade sizes"
        columns={["Trade size", "Return after fees", "95% interval", "Events", "Expected from prices paid", "Return minus expected"]}
      >
        {rows.map((row) => (
          <tr key={row.bucket}>
            <th scope="row">{compactTradeSize(row.label)}</th>
            <td>{formatSignedShare(row.own.rate)}</td>
            <td>{intervalText(row.own)}</td>
            <td>{formatCount(row.own.clusters)}</td>
            <td>{formatSignedShare(row.priceMix)}</td>
            <td>{formatPoints(row.excess)}</td>
          </tr>
        ))}
      </EvidenceTable>

      <div className={styles.notes}>
        <div>
          <h4>How to Read the Intervals</h4>
          <p>
            The 95% intervals account for trades clustering within the same match or tournament event.
            There were {formatCount(stats.clusters)} events. We omit intervals for fewer than {MIN_CLUSTERS} events
            or when the standard error is unavailable.
          </p>
          <Link href={`${ROUTES.methods}#${methodsAnchor(venue, "trade-size")}`}>How we compare trade sizes</Link>
        </div>
        <div>
          <h4>Correlations</h4>
          <p>
            Across {rows.length} size groups, the rank correlation between size and return was {formatCorrelation(correlations.bucket_rank)}.
            For individual trades, the correlation of log trade size in dollars with return was{" "}
            {formatCorrelation(correlations.trade_size_return)} and with avoiding a loss was {formatCorrelation(correlations.trade_size_win)}.
            These correlations have no confidence intervals.
          </p>
        </div>
      </div>
    </section>
  );
}
