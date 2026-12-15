import Link from "next/link";
import { returnBars, Bars } from "@/components/charts";
import { formatMoneyWhole } from "@/lib/format";
import { afterFeesResult, sizeFinding } from "@/lib/findings";
import { sizeGroups } from "@/lib/size-stats";
import { combinedGroups, combinedSizes, combinedSummary } from "@/lib/combined";
import { editionVenue } from "@/lib/editions";
import { ROUTES, VENUE_ORDER } from "@/lib/routes";
import { VENUES, venueEdition } from "@/lib/venues";

// Sizes a line to the column: its font size is the smaller of the given maximum and the largest size at which its characters
// fit the container (cqi is 1% of the container). perChar is the average character width in em for Roboto 700 at this tracking,
// measured on the candidate lines (the widest, "$363M lost", averages 0.50); 0.52 leaves a small margin so the line fits
// rather than overflowing its nowrap column.
function fitLine(text: string, max: string, perChar: number) {
  return { fontSize: `min(${max}, ${(100 / (text.length * perChar)).toFixed(2)}cqi)` };
}

// The Foundation's white wordmark, linked to the Foundation. Sized by height (28px on phones, 36px from sm), so its width follows
// from the file's 1500x303 intrinsic size and the layout does not shift.
function Wordmark() {
  return (
    <a href="https://www.trilemma.foundation/" className="block w-fit focus-visible:outline-gold">
      {/* Fixed-size static asset, as in the footer. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/foundation/wordmark.webp" alt="Trilemma Foundation" width={1500} height={303} className="block h-7 w-auto sm:h-9" />
    </a>
  );
}

export default function Home() {
  // The hero adds the venues together once both have an edition. With one, it is that venue's alone.
  const editions = VENUE_ORDER.map(venueEdition).filter((e) => e !== null);
  const edition = editions[0] ?? null;
  const both = editions.length > 1 ? editions : null;
  const sizes = edition ? sizeFinding(both ? combinedSizes(both) : edition.segments.size_bucket) : null;
  const groups = both ? combinedGroups(both) : edition ? sizeGroups(edition.size_stats) : null;
  const result = edition ? afterFeesResult(both ? combinedSummary(both) : edition.summary) : null;
  const even = result?.amount === 0;
  const verb = result?.lost === false ? "gained" : "lost";
  const figure = formatMoneyWhole(result?.amount ?? 0);
  const line2 = both ? "on 2026 World Cup prediction markets" : `on ${edition ? VENUES[editionVenue(edition)].name : ""}'s 2026 World Cup markets`;
  const readReport = (
    <Link
      href={ROUTES.report}
      className="inline-flex min-h-11 items-center rounded-button bg-gold px-5 text-sm font-semibold text-indigo no-underline hover:bg-gold-hover focus-visible:outline-gold"
    >
      Read the report
    </Link>
  );
  return (
    <>
      <section className="bg-ink text-paper">
        <div className="foundation-container w-full">
          <div className="mx-auto max-w-7xl py-9 sm:py-14 lg:py-20">
            {edition && sizes ? (
              <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
                <div className="@container space-y-5 lg:space-y-6">
                  <Wordmark />
                  <h1>
                    <span
                      className="title block whitespace-nowrap [--hero-size:4.5rem] sm:[--hero-size:7rem]"
                      style={fitLine(even ? "Takers broke even" : `${figure} ${verb}`, "var(--hero-size)", 0.52)}
                    >
                      {even ? "Takers broke even" : (
                        <>
                          <span data-testid="hero-loss">{figure}</span>{" "}
                          <span className={verb === "lost" ? "text-danger-dark" : "text-success-dark"}>{verb}</span>
                        </>
                      )}
                    </span>{" "}
                    <span className="figure-text mt-2 block text-balance" style={{ fontSize: "clamp(1rem, 5cqi, 1.5rem)" }}>
                      {line2}
                    </span>
                  </h1>
                  <p className="max-w-[44ch] text-lg text-pretty sm:text-xl">
                    Making money consistently from sports betting is difficult. Even small bets can add up to substantial losses.
                  </p>
                  <p className="max-w-[60ch] text-sm text-pretty text-mist">
                    {both ? `${VENUES.kalshi.name} and ${VENUES.polymarket.name} combined, after fees.` : "After fees."} We measure results for traders who accepted
                    a posted price, assuming they held each contract until the outcome was settled.
                  </p>
                  {readReport}
                </div>
                {sizes.rows.length > 0 && (
                  <figure className="@container space-y-5 border-t border-mist/30 pt-8 lg:border-0 lg:pt-0">
                    <figcaption className="space-y-2">
                      <span className="figure-text block text-balance text-[clamp(1.25rem,5cqi,1.625rem)]">
                        {sizes.example?.headline ?? "Return after fees by trade size"}
                      </span>
                      {sizes.example && (
                        <span className="block text-pretty">
                          {sizes.example.detail} <span className="sr-only">Return after fees by trade size</span>
                        </span>
                      )}
                    </figcaption>
                    <Bars tone="dark" rows={returnBars(groups ?? sizes.rows)} />
                    <p className="border-t border-mist/30 pt-4 text-sm text-pretty text-mist">
                      These figures combine many trades. Individual results vary. The comparison doesn’t show that betting more improves your chances.
                    </p>
                  </figure>
                )}
              </div>
            ) : (
              <div className="@container space-y-6">
                <Wordmark />
                <h1 className="title text-balance" style={{ fontSize: "min(17cqi, 4rem)" }}>Who Loses Money on Prediction Markets</h1>
                <p className="text-mist">First edition pending.</p>
              </div>
            )}
          </div>
        </div>
      </section>
      <section aria-labelledby="mission" className="foundation-container">
        <div className="mx-auto grid max-w-7xl gap-4 py-10 sm:py-14 lg:grid-cols-[1fr_2fr] lg:gap-12">
          <h2 id="mission" className="title text-3xl tracking-tight sm:text-4xl">Why OddsFox Exists</h2>
          <p className="max-w-reading text-pretty sm:text-lg">
            OddsFox is a public education initiative by the Trilemma Foundation. We use real trades to help everyday investors,
            especially young adults and first-time traders, understand the risks of sports betting on prediction markets
            and how quickly losses can add up.
          </p>
        </div>
      </section>
    </>
  );
}
