// Per-venue copy and routes. Everything a page says about a venue by name comes from here; figures come from the edition.
import { currentEdition, editionVenue, WORLD_CUP_2026, WORLD_CUP_2026_POLYMARKET, type Edition, type Venue } from "./editions";
import { ROUTES, VENUE_ORDER } from "./routes";

// Both venues publish in one contract. Polymarket's additions are optional fields of the same schema version.
const SCHEMA_URL = "https://github.com/TrilemmaFoundation/oddsfox/blob/main/kalshi-sports/docs/loss-edition-v1.md";

type VenueCopy = {
  name: string;
  competition: string;
  report: string;
  methods: string;
  // How fee totals are described: Kalshi's are an estimated range, Polymarket's are computed from measured rates.
  fees: "estimated fees" | "fees";
  // The fees line of the loss breakdown.
  venueFees: string;
  // The report's note on the fee basis, as text around a link to the methods page.
  feeNote: [before: string, link: string, after: string];
  // Added to the note when the fee bounds differ at display precision and the note does not already say which end is used.
  feeRangeNote?: string;
  // What the venue's public data says about who traded: on the report, and in the methods.
  accounts: string;
  records: string;
  // Why the edition cannot say how many people lost money.
  noPeopleCount: string;
  schemaUrl: string;
};

// The two shared pages. Each venue has a section on both, with the id of its venue key, and its parts are prefixed by it (kalshi-fees).
// ROUTES and VENUE_ORDER live in ./routes so client components can import them without the loader above.

export const VENUES: Record<Venue, VenueCopy> = {
  kalshi: {
    name: "Kalshi",
    competition: WORLD_CUP_2026,
    report: `${ROUTES.report}#kalshi`,
    methods: `${ROUTES.methods}#kalshi`,
    fees: "estimated fees",
    venueFees: "Estimated Kalshi fees",
    feeNote: ["We use the lower end of the ", "estimated fee range", "."],
    accounts: "Kalshi publishes no account IDs.",
    records: "Public records do not identify accounts.",
    noPeopleCount: "Kalshi's public data has no account IDs, so the number of people who lost money cannot be counted.",
    schemaUrl: SCHEMA_URL,
  },
  polymarket: {
    name: "Polymarket",
    competition: WORLD_CUP_2026_POLYMARKET,
    report: `${ROUTES.report}#polymarket`,
    methods: `${ROUTES.methods}#polymarket`,
    fees: "fees",
    venueFees: "Polymarket fees",
    feeNote: ["Fees are ", "calculated from fee rates measured on chain", "."],
    feeRangeNote: " We use the lower end of the fee range.",
    accounts: "Polymarket trades carry wallet addresses, but a wallet is not a person.",
    records: "Public records identify wallets, not people.",
    noPeopleCount:
      "Polymarket's public data identifies wallets, not people. One person can use several wallets, so the number of people who lost money cannot be counted.",
    schemaUrl: SCHEMA_URL,
  },
};

// Which venue sections a shared page shows, in order. Kalshi's section always renders (it shows
// "First edition pending" before its first edition); Polymarket's appears only once it has one.
export function shownVenues(editions: Record<Venue, Edition | null>): Venue[] {
  return VENUE_ORDER.filter((venue) => venue === "kalshi" || editions[venue] !== null);
}

// Venues that actually have an edition. Metadata names only these, so a pending placeholder
// section is never promised fee or trade-size findings it does not contain.
export function venuesWithEditions(editions: Record<Venue, Edition | null>): Venue[] {
  return VENUE_ORDER.filter((venue) => editions[venue] !== null);
}

// The venue's current edition. A file under one venue's catalogue key that names the other venue stops the build.
export function venueEdition(venue: Venue): Edition | null {
  const edition = currentEdition(VENUES[venue].competition);
  if (edition && editionVenue(edition) !== venue) {
    throw new Error(`Edition ${edition.edition_id} is listed under ${VENUES[venue].competition} but its venue is ${editionVenue(edition)}`);
  }
  return edition;
}
