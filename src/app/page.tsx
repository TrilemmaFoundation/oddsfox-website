import Link from "next/link";
import { returnBars, Bars, GroupBars } from "@/components/charts";
import { formatMoneyWhole } from "@/lib/format";
import { chartTitle, sizeSplit } from "@/lib/size-split";
import { afterFeesResult } from "@/lib/findings";
import { retailWhaleBars } from "@/lib/size-stats";
import { combinedGroups, combinedSizes, combinedSummary } from "@/lib/combined";
import { editionVenue } from "@/lib/editions";
import { ROUTES, VENUES, venueEdition } from "@/lib/venues";

// Sizes a line to the column: its font size is the smaller of the given maximum and the largest size at which its characters
// fit the container (cqi is 1% of the container). perChar is the average character width in em for Poppins 700 at this tracking.
function fitLine(text: string, max: string, perChar: number) {
  return { fontSize: `min(${max}, ${(100 / (text.length * perChar)).toFixed(2)}cqi)` };
}

// The Foundation's white wordmark, linked to the Foundation. Sized by height (28px on phones, 36px from sm), so its width follows
// from the file's 1500x303 intrinsic size and the layout does not shift.
function Wordmark() {
  return (
    <a href="https://www.trilemma.foundation/" className="mb-6 block w-fit focus-visible:outline-gold">
      {/* Fixed-size static asset, as in the footer. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/foundation/logos/trilemma-foundation-logo-white.png" alt="Trilemma Foundation" width={1500} height={303} className="block h-7 w-auto sm:h-9" />
    </a>
  );
}

// The hero is the whole first screen below the fixed header. The header height is the same value layout.tsx pads the page by.
const HERO_HEIGHT = "min-h-[calc(100svh_-_var(--foundation-shell-height,var(--tf-header-height)))]";

export default function Home() {
  // The hero adds the venues together once both have an edition. With one, it is that venue's alone.
  const editions = (["kalshi", "polymarket"] as const).map(venueEdition).filter((e) => e !== null);
  const edition = editions[0] ?? null;
  const both = editions.length > 1 ? editions : null;
  const split = edition ? sizeSplit(both ? combinedSizes(both) : edition.segments.size_bucket) : null;
  const groups = both ? combinedGroups(both) : edition ? retailWhaleBars(edition.size_stats) : null;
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
    <section className={`flex items-center bg-ink text-paper ${HERO_HEIGHT}`}>
      <div className="foundation-container w-full">
        <div className="mx-auto max-w-7xl py-10 sm:py-16">
          {edition && split ? (
            <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <div className="@container space-y-6">
                <Wordmark />
                <h1>
                  <span
                    className="title block whitespace-nowrap [--hero-size:4.5rem] sm:[--hero-size:7rem]"
                    style={fitLine(even ? "Takers broke even" : `${figure} ${verb}`, "var(--hero-size)", 0.62)}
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
                <p className="text-sm text-mist">
                  {both ? `${both.map((e) => VENUES[editionVenue(e)].name).join(" and ")} combined, after fees` : "After fees"}
                </p>
                {readReport}
              </div>
              {split.rows.length > 0 ? (
                <figure className="@container space-y-6">
                  {/* The two group names state the finding, so the title is for screen readers only when they are drawn. */}
                  <figcaption
                    className={groups ? "sr-only" : "figure-text text-balance"}
                    style={groups ? undefined : { fontSize: "clamp(1.125rem, 4cqi, 1.5rem)" }}
                  >
                    {chartTitle(split, groups !== null)}
                  </figcaption>
                  {groups ? <GroupBars rows={groups} /> : <Bars tone="dark" rows={returnBars(split.rows)} />}
                  <p className="text-sm text-mist">Return on stake after fees, by trade size</p>
                </figure>
              ) : null}
            </div>
          ) : (
            <div className="@container space-y-6">
              <Wordmark />
              <h1 className="title text-balance" style={{ fontSize: "min(17cqi, 4rem)" }}>Who loses money on prediction markets</h1>
              <p className="text-mist">First edition pending.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
