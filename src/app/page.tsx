import Link from "next/link";
import { currentEdition, WORLD_CUP_2026 } from "@/lib/editions";
import { Headline } from "@/components/report";

export default function Home() {
  const edition = currentEdition(WORLD_CUP_2026);
  return (
    <>
      <section className="space-y-4">
        <h1 className="font-serif text-4xl">OddsFox</h1>
        <p className="text-lg text-neutral-700">
          OddsFox analyzes prediction markets. Each edition is a dated report of aggregate measures: who lost money trading on
          Kalshi, with its data file and SHA-256 digest published alongside.
        </p>
      </section>
      <section aria-labelledby="latest-report" className="space-y-4">
        <h2 id="latest-report" className="font-serif text-2xl">
          Latest report
        </h2>
        <div className="rounded-lg border border-neutral-300 p-6">
          <Link
            href="/world-cup-2026"
            className="font-serif text-xl underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
          >
            2026 FIFA World Cup
          </Link>
          <div className="mt-4">
            {edition ? <Headline summary={edition.summary} /> : <p className="text-neutral-700">First edition pending.</p>}
          </div>
        </div>
      </section>
    </>
  );
}
