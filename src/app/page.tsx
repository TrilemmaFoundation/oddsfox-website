import Link from "next/link";
import { currentEdition, WORLD_CUP_2026 } from "@/lib/editions";
import { Headline } from "@/components/report";

export default function Home() {
  const edition = currentEdition(WORLD_CUP_2026);
  return (
    <>
      <section className="bg-ink text-paper">
        <div className="mx-auto max-w-content space-y-6 px-6 py-16 sm:px-12 sm:py-24">
          <h1 className="title flex items-center gap-4 sm:text-[4rem]">
            {/* Same drawing as src/app/icon.svg. Decorative: the heading text names the site. */}
            <svg viewBox="0 0 32 32" aria-hidden="true" className="size-[1em] shrink-0">
              <rect width="32" height="32" rx="6" fill="#1B223C" />
              <path d="M8 22 L14 14 L19 18 L24 10" fill="none" stroke="#F6F5F0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            OddsFox
          </h1>
          <p className="text-mist">
            by{" "}
            <a href="https://www.trilemma.foundation/" className="text-periwinkle focus-visible:outline-gold">
              Trilemma Foundation
            </a>
          </p>
          <p className="max-w-reading">
            OddsFox analyzes prediction markets. Each edition is a dated report of aggregate measures: who lost money trading on
            Kalshi, with its data file and SHA-256 digest published alongside.
          </p>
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
