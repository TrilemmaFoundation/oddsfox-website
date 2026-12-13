import Link from "next/link";
import { currentEdition, WORLD_CUP_2026 } from "@/lib/editions";
import { Bars } from "@/components/charts";
import { formatCompactCount, formatMoney, formatMoneyWhole, formatSignedShare } from "@/lib/format";
import { chartTitle, sizeSplit } from "@/lib/size-split";
import { afterFeesResult } from "@/lib/findings";

// Keeps a Figure-style line on one line: its size shrinks with the column (a container), up to the usual 1.5rem.
// 0.56em is a safe average character width for Poppins 700; the measured average for these lines is about 0.53em.
function oneLine(text: string) {
  return { fontSize: `min(1.5rem, ${(100 / (text.length * 0.56)).toFixed(2)}cqi)` };
}


export default function Home() {
  const edition = currentEdition(WORLD_CUP_2026);
  const split = edition ? sizeSplit(edition.segments.size_bucket) : null;
  const result = edition ? afterFeesResult(edition.summary) : null;
  const subhead = `${result?.lost === false ? "gained" : "lost"} on Kalshi's 2026 World Cup markets`;
  return (
    // The bottom margin separates the dark hero from the closing note that the layout adds after every page.
    <section className="mb-12 bg-ink text-paper">
      <div className="mx-auto max-w-content space-y-12 px-6 py-16 sm:px-12 sm:py-24">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {/* Same drawing as src/app/icon.svg. Decorative: the text beside it names the site. */}
          <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8 shrink-0">
            <rect width="32" height="32" rx="6" fill="#1B223C" />
            <path d="M8 22 L14 14 L19 18 L24 10" fill="none" stroke="#F6F5F0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="term">OddsFox</span>
          <span className="text-mist">
            by{" "}
            <a href="https://www.trilemma.foundation/" className="text-periwinkle focus-visible:outline-gold">
              Trilemma Foundation
            </a>
          </span>
        </p>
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
              <p data-testid="hero-scale" className="text-mist">
                {formatMoney(edition.summary.taker_cost)} staked · {formatCompactCount(edition.summary.trades)} trades
              </p>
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
              <p className="text-mist">
                Return after fees · Single trades, not people ·{" "}
                <Link href="/world-cup-2026/methods" className="text-periwinkle focus-visible:outline-gold">
                  Methods
                </Link>
              </p>
            </figure>
          </div>
        ) : (
          <div className="space-y-6">
            <h1 className="title sm:text-[4rem]">Who loses money on prediction markets</h1>
            <p className="text-mist">First edition pending.</p>
          </div>
        )}
      </div>
    </section>
  );
}
