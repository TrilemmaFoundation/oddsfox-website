import Link from "next/link";
import { currentEdition, WORLD_CUP_2026 } from "@/lib/editions";
import { Bars } from "@/components/charts";
import { formatMoneyWhole, formatSignedShare } from "@/lib/format";
import { chartTitle, sizeSplit } from "@/lib/size-split";
import { afterFeesResult } from "@/lib/findings";

// Keeps a Figure-style line on one line: its size shrinks with the column (a container), up to the usual 1.5rem.
// 0.56em is a safe average character width for Poppins 700; the measured average for these lines is about 0.53em.
function oneLine(text: string) {
  return { fontSize: `min(1.5rem, ${(100 / (text.length * 0.56)).toFixed(2)}cqi)` };
}

// The hero is the whole first screen below the fixed header. The header height is the same value layout.tsx pads the page by.
const HERO_HEIGHT = "min-h-[calc(100svh_-_var(--foundation-shell-height,var(--tf-header-height)))]";

export default function Home() {
  const edition = currentEdition(WORLD_CUP_2026);
  const split = edition ? sizeSplit(edition.segments.size_bucket) : null;
  const result = edition ? afterFeesResult(edition.summary) : null;
  const subhead = `${result?.lost === false ? "gained" : "lost"} on Kalshi's 2026 World Cup markets`;
  return (
    <section className={`flex items-center bg-ink text-paper ${HERO_HEIGHT}`}>
      <div className="foundation-container w-full">
        <div className="mx-auto max-w-7xl py-16 sm:py-24">
          {edition && split ? (
            <div className="grid items-center gap-12 lg:grid-cols-[5fr_6fr] lg:gap-16">
              <div className="@container space-y-6">
                <h1>
                  <span data-testid="hero-loss" className="title block text-[4.5rem] sm:text-[7rem]">
                    {formatMoneyWhole(result?.amount ?? 0)}
                  </span>{" "}
                  <span className="figure-text mt-2 block whitespace-nowrap" style={oneLine(subhead)}>
                    {subhead}
                  </span>
                </h1>
                <Link
                  href="/world-cup-2026"
                  className="inline-flex min-h-11 items-center rounded-button border border-paper px-5 text-sm font-semibold text-paper no-underline hover:bg-ink-raised focus-visible:outline-gold"
                >
                  Read the report
                </Link>
              </div>
              <figure className="@container space-y-6">
                <figcaption className="figure-text whitespace-nowrap" style={oneLine(chartTitle(split))}>
                  {chartTitle(split)}
                </figcaption>
                <Bars
                  tone="dark"
                  highlight={split.winner?.bucket}
                  rows={split.rows.flatMap((row) =>
                    row.rate === null ? [] : [{ key: row.bucket, label: row.label, value: row.rate, text: formatSignedShare(row.rate) }],
                  )}
                />
              </figure>
            </div>
          ) : (
            <div className="space-y-6">
              <h1 className="title sm:text-[4rem]">Who loses money on prediction markets</h1>
              <p className="text-mist">First edition pending.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
