import Link from "next/link";
import { currentEdition, WORLD_CUP_2026 } from "@/lib/editions";
import { Headline } from "@/components/report";

export default function Home() {
  const edition = currentEdition(WORLD_CUP_2026);
  return (
    <>
      <section className="bg-navy text-ghost">
        <div className="mx-auto max-w-content space-y-4 px-4 py-12 sm:py-16">
          <h1 className="flex items-center gap-4 text-4xl">
            {/* Same drawing as src/app/icon.svg. Decorative: the heading text names the site. */}
            <svg viewBox="0 0 32 32" aria-hidden="true" className="size-14 shrink-0">
              <rect width="32" height="32" rx="6" fill="#171717" />
              <path d="M8 22 L14 14 L19 18 L24 10" fill="none" stroke="#b42318" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            OddsFox
          </h1>
          <p className="text-lg font-semibold text-peach">
            by{" "}
            <a href="https://www.trilemma.foundation/" className="text-peach focus-visible:outline-amber">
              Trilemma Foundation
            </a>
          </p>
          <p className="max-w-reading text-lg">
            OddsFox analyzes prediction markets. Each edition is a dated report of aggregate measures: who lost money trading on
            Kalshi, with its data file and SHA-256 digest published alongside.
          </p>
        </div>
      </section>
      <section aria-labelledby="latest-report" className="mx-auto max-w-content space-y-4 px-4 py-12">
        <h2 id="latest-report" className="text-2xl">
          Latest report
        </h2>
        <div className="space-y-6 rounded-card border border-periwinkle bg-white p-6">
          <Link
            href="/world-cup-2026"
            className="inline-flex min-h-11 items-center rounded-button bg-periwinkle px-5 text-lg font-semibold text-navy no-underline hover:bg-azure hover:text-ghost"
          >
            2026 FIFA World Cup
          </Link>
          {edition ? <Headline summary={edition.summary} /> : <p className="text-navy">First edition pending.</p>}
        </div>
      </section>
    </>
  );
}
