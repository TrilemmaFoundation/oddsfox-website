import Link from "next/link";
import { currentEdition, WORLD_CUP_2026 } from "@/lib/editions";
import { Headline } from "@/components/report";
import { SizeBars } from "@/components/charts";
import { formatCount, formatMoney } from "@/lib/format";
import { sizeSplit } from "@/lib/size-split";

export default function Home() {
  const edition = currentEdition(WORLD_CUP_2026);
  const split = edition ? sizeSplit(edition.segments.size_bucket) : null;
  return (
    <>
      <section className="bg-ink text-paper">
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
            <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
              <div className="space-y-6">
                <h1 className="title sm:text-[4rem]">
                  <span data-testid="hero-loss">{formatMoney(-edition.summary.taker_pnl_after_fees_high)}</span> lost on
                  Kalshi&apos;s 2026 World Cup markets
                </h1>
                <p className="max-w-reading">
                  Traders who took the offered price paid {formatMoney(edition.summary.taker_cost)} across{" "}
                  {formatCount(edition.summary.trades)} trades. After estimated fees, that much less came back.
                </p>
              </div>
              <figure className="space-y-6">
                <figcaption className="label text-gold">Return after fees · by trade size</figcaption>
                <SizeBars rows={split.rows} />
                {split.winner ? (
                  <p data-testid="hero-size-line">
                    Only one trade size came out ahead: {split.winner.label}, by {formatMoney(split.winner.net)}. The other{" "}
                    {formatCount(split.rest.trades)} trades lost {formatMoney(-split.rest.net)}.
                  </p>
                ) : split.rows.every((row) => row.net < 0) ? (
                  <p data-testid="hero-size-line">Every trade size lost money after fees.</p>
                ) : null}
                <p className="text-mist">
                  Each trade is valued at settlement. Sizes are single trades, not people: Kalshi publishes no account IDs.{" "}
                  <Link href="/world-cup-2026/methods" className="text-periwinkle focus-visible:outline-gold">
                    Methods
                  </Link>
                </p>
              </figure>
            </div>
          ) : (
            <div className="space-y-6">
              <h1 className="title sm:text-[4rem]">Who loses money on prediction markets</h1>
              <p className="max-w-reading">
                OddsFox analyzes prediction markets. Each edition is a dated report of aggregate measures: who lost money trading
                on Kalshi, with its data file and SHA-256 digest published alongside.
              </p>
            </div>
          )}
        </div>
      </section>
      <section aria-labelledby="latest-report" className="mx-auto max-w-content space-y-6 px-6 py-16 sm:px-12">
        <h2 id="latest-report" className="label text-blue">
          Latest report
        </h2>
        {edition ? <Headline summary={edition.summary} /> : <p className="text-slate">First edition pending.</p>}
        <Link
          href="/world-cup-2026"
          className="inline-flex min-h-11 items-center rounded-button bg-gold px-5 text-sm font-semibold text-indigo no-underline hover:bg-gold-hover"
        >
          2026 FIFA World Cup
        </Link>
      </section>
    </>
  );
}
