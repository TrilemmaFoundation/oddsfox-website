import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { z } from "zod";

// Competition ID from the pipeline manifest (data_reference/world_cup_2026.json). The public route stays /world-cup-2026.
export const WORLD_CUP_2026 = "fifa_world_cup_2026";
// Polymarket's edition of the same tournament is a separate catalogue key, so Kalshi's ID and URL stay as they are.
export const WORLD_CUP_2026_POLYMARKET = "fifa_world_cup_2026_polymarket";

const COMPETITION_ID = /^[a-z0-9_]+$/;
const EDITION_ID = /^[a-z0-9_]+-\d{4}-\d{2}-\d{2}$/;
const isoDate = z.iso.date();
const httpUrl = z.url({ protocol: /^https?$/ });
const count = z.number().int().nonnegative();
const share = z.number().min(0).max(1);
// Money the taker side paid out or paid in fees cannot be negative; P&L fields below stay signed.
const money = z.number().nonnegative();
// Free prose from the pipeline, bounded so a runaway field fails schema instead of bloating the page.
const prose = z.string().max(10_000);

const Measures = z.strictObject({
  trades: count,
  contracts: z.number().nonnegative(),
  taker_cost: money,
  taker_payout: money,
  taker_pnl: z.number(),
  maker_pnl: z.number(),
  losing_trades: count,
  losing_trade_share: share,
  losing_contract_share: share,
  losing_cost_share: share,
  taker_fees_low: money,
  taker_fees_high: money,
  maker_fees_low: money,
  maker_fees_high: money,
  taker_pnl_after_fees_low: z.number(),
  taker_pnl_after_fees_high: z.number(),
  maker_pnl_after_fees_low: z.number(),
  maker_pnl_after_fees_high: z.number(),
});

const Segment = z.strictObject({
  ...Measures.shape,
  bucket: z.string().trim().min(1),
  label: z.string().trim().min(1),
  sort: z.number().int(),
});
// Generous caps (production maxima: 380 daily rows, 253 segment rows) catch pipeline runaways.
const Dimension = z.array(Segment).max(5_000);

const correlation = z.number().min(-1).max(1).nullable();
// Statistics behind the return-by-trade-size chart. Optional: editions written before the pipeline produced them have none.
const SizeStats = z.strictObject({
  clusters: count,
  correlations: z.strictObject({ bucket_rank: correlation, trade_size_return: correlation, trade_size_win: correlation }),
  rows: z.array(
    z.strictObject({
      bucket: z.string().trim().min(1),
      label: z.string().trim().min(1),
      sort: z.number().int(),
      clusters: count,
      return: z.number(),
      std_error: z.number().nonnegative().nullable(),
      price_mix_return: z.number(),
      over_clusters: count,
      over_return: z.number(),
      over_std_error: z.number().nonnegative().nullable(),
      under_return: z.number().nullable(),
      gap: z.number().nullable(),
      gap_std_error: z.number().nonnegative().nullable(),
    }),
  ).min(1).max(1_000),
});

const KalshiFees = z.strictObject({
  taker_rate: share,
  maker_rate: share,
  maker_fee_series: count,
  fee_series: count,
  source_url: httpUrl,
  source_title: prose,
  fee_changes_source_url: httpUrl,
});
// Polymarket's rates are measured from on-chain receipts. A trade inside a rate-change window has a low and a high fee.
const PolymarketFees = z.strictObject({
  model: z.literal("polymarket"),
  schedules: z.array(
    z.strictObject({ fee_type: z.string().trim().min(1), rate: share, exponent: z.number().nonnegative().max(10), markets: count }),
  ).min(1).max(1_000),
  builder_fee_share: z.strictObject({ estimate: share, sample_trades: count }),
  source_url: httpUrl,
  source_title: prose,
});

const EditionSchema = z.strictObject({
  schema_version: z.literal(1),
  // Absent means Kalshi: editions written before the second venue have no venue.
  venue: z.enum(["kalshi", "polymarket"]).optional(),
  edition_id: z
    .string()
    .regex(EDITION_ID)
    .refine((id) => z.iso.date().safeParse(id.slice(-10)).success, "edition_id date is not a real calendar date"),
  generated_at: z.iso.datetime(),
  competition: z.strictObject({ id: z.string().regex(COMPETITION_ID), name: z.string().min(1), year: z.number().int().min(2000).max(2100) }),
  data: z.strictObject({
    source: prose,
    first_trade_at: z.iso.datetime(),
    last_trade_at: z.iso.datetime(),
    markets: count,
    trades: count,
    contracts: z.number().nonnegative(),
    reported_contracts: z.number().nonnegative(),
    coverage_ratio: share,
  }),
  fees: z.union([KalshiFees, PolymarketFees]),
  // Aggregate wallet counts. A wallet is not a person, and only taker trades held to settlement are counted.
  traders: z
    .strictObject({ taker_wallets: z.number().int().positive(), losing_taker_wallets: count, losing_share: share, basis: prose })
    .optional(),
  summary: Measures,
  segments: z.strictObject({
    market_class: Dimension,
    stage: Dimension,
    phase: Dimension,
    price_bucket: Dimension,
    size_bucket: Dimension,
    series: Dimension,
    match: Dimension,
    team: Dimension,
  }),
  daily: z.array(
    z.strictObject({
      period_start: isoDate,
      date: isoDate,
      trades: count,
      taker_cost: money,
      taker_pnl: z.number(),
      taker_fees_low: money,
      taker_fees_high: money,
      cum_taker_pnl: z.number(),
      cum_taker_fees_low: money,
      cum_taker_fees_high: money,
    }),
  ).min(1).max(5_000),
  external_context: z.strictObject({
    people: z
      .strictObject({
        traders: z.number().int().positive(),
        scope: prose,
        source_title: prose,
        source_url: httpUrl,
        published: isoDate,
        avg_net_taker_loss_per_trader: z.number(),
      })
      .nullable(),
    notes: z.array(
      z.strictObject({
        text: prose,
        source_title: prose,
        source_url: httpUrl,
      }),
    ).max(1_000),
  }),
  limitations: z.array(prose).max(1_000),
  size_stats: SizeStats.optional(),
});

const CatalogSchema = z.strictObject({
  schema_version: z.literal(1),
  competitions: z.record(
    z.string().regex(COMPETITION_ID),
    z.strictObject({
      current_edition_id: z.string().regex(EDITION_ID).nullable(),
      editions: z.array(z.string().regex(EDITION_ID)).refine(
        (ids) => new Set(ids).size === ids.length,
        "duplicate edition ids",
      ),
    }),
  ),
});

export type Edition = z.infer<typeof EditionSchema>;
export type Venue = NonNullable<Edition["venue"]>;
type PolymarketFees = z.infer<typeof PolymarketFees>;

export function editionVenue(edition: Edition): Venue {
  return edition.venue ?? "kalshi";
}
export type Segment = z.infer<typeof Segment>;
type Catalog = z.infer<typeof CatalogSchema>;

function defaultDir(): string {
  return process.env.ODDSFOX_EDITIONS_DIR ?? join(process.cwd(), "public/data/editions");
}

let warnedExternalDir = false;

function realOrResolved(path: string): string {
  try {
    return realpathSync(path);
  } catch {
    return resolve(path);
  }
}

// Only inline repository fixtures. An arbitrary input directory isn't a public asset root.
// The comparison is on real paths so a symlinked checkout path (e.g. $PWD through a link)
// still counts as the fixtures directory, matching the documented build command.
function isFixtureDir(dir: string): boolean {
  return realOrResolved(dir).startsWith(realOrResolved("tests/fixtures") + sep);
}

export function editionDownload(edition: Edition, extension: "json" | "sha256") {
  const filename = `${edition.edition_id}.${extension}`;
  const dir = defaultDir();
  if (!isFixtureDir(/*turbopackIgnore: true*/ dir)) {
    // An external editions dir is not published (see README), so these links would 404.
    if (process.env.ODDSFOX_EDITIONS_DIR !== undefined && !warnedExternalDir) {
      warnedExternalDir = true;
      console.warn(`OddsFox: ODDSFOX_EDITIONS_DIR=${dir} is not published; edition download links will 404 in this build.`);
    }
    return { href: `/data/editions/${edition.competition.id}/${filename}`, download: filename };
  }
  const { bytes, digest } = readVerified(dir, edition.competition.id, edition.edition_id);
  const file = extension === "json" ? bytes : Buffer.from(digest);
  const type = extension === "json" ? "application/json" : "text/plain";
  return { href: `data:${type};base64,${file.toString("base64")}`, download: filename };
}

// Resolves the two files for one edition and refuses any path that escapes the editions directory,
// including through a symlinked file or competition directory.
function editionFiles(dir: string, competitionId: string, editionId: string) {
  const base = join(dir, competitionId, editionId);
  if (!resolve(`${base}.json`).startsWith(resolve(dir) + sep)) throw new Error(`Edition path escapes ${dir}: ${base}`);
  let realDir: string;
  try {
    realDir = realpathSync(dir);
  } catch {
    realDir = resolve(dir);
  }
  for (const file of [`${base}.json`, `${base}.sha256`]) {
    if (existsSync(file) && !realpathSync(file).startsWith(realDir + sep)) throw new Error(`Edition path escapes ${dir}: ${base}`);
  }
  return { json: `${base}.json`, sha256: `${base}.sha256` };
}

function parseJson(bytes: Buffer, file: string): unknown {
  try {
    return JSON.parse(bytes.toString("utf8"));
  } catch (error) {
    throw new Error(`Invalid JSON in ${file}: ${(error as Error).message}`);
  }
}

const near = (a: number, b: number) => Math.abs(a - b) <= 0.02;

// Cheap invariants from the accounting rule. They catch a hand-edited file whose digest was also regenerated.
function checkInvariants(edition: Edition, file: string) {
  const fail = (message: string): never => {
    throw new Error(`Invariant failed in ${file}: ${message}`);
  };
  const check = (label: string, m: Edition["summary"]) => {
    if (!near(m.taker_payout - m.taker_cost, m.taker_pnl)) fail(`${label} taker_payout - taker_cost != taker_pnl`);
    if (!near(m.maker_pnl, -m.taker_pnl)) fail(`${label} maker_pnl != -taker_pnl`);
    // The after-fees figures are the P&L minus one end of the fee range, so the money
    // split shown in the report must add up to the headline after-fees loss.
    if (!near(m.taker_pnl - m.taker_fees_low, m.taker_pnl_after_fees_high)) fail(`${label} taker_pnl_after_fees_high != taker_pnl - taker_fees_low`);
    if (!near(m.taker_pnl - m.taker_fees_high, m.taker_pnl_after_fees_low)) fail(`${label} taker_pnl_after_fees_low != taker_pnl - taker_fees_high`);
    if (!near(m.maker_pnl - m.maker_fees_low, m.maker_pnl_after_fees_high)) fail(`${label} maker_pnl_after_fees_high != maker_pnl - maker_fees_low`);
    if (!near(m.maker_pnl - m.maker_fees_high, m.maker_pnl_after_fees_low)) fail(`${label} maker_pnl_after_fees_low != maker_pnl - maker_fees_high`);
    if (m.maker_fees_low > m.maker_fees_high) fail(`${label} maker_fees_low > maker_fees_high`);
    if (m.losing_trades > m.trades) fail(`${label} losing_trades exceeds trades`);
    const expectedShare = m.trades > 0 ? m.losing_trades / m.trades : 0;
    if (Math.abs(m.losing_trade_share - expectedShare) > 1e-6) fail(`${label} losing_trade_share != losing_trades / trades`);
  };
  if ((editionVenue(edition) === "polymarket") !== "model" in edition.fees) fail("fees shape does not match the venue");
  const checkFees = (label: string, m: Pick<Edition["summary"], "taker_fees_low" | "taker_fees_high">) => {
    if (m.taker_fees_low > m.taker_fees_high) fail(`${label} taker_fees_low > taker_fees_high`);
  };
  check("summary", edition.summary);
  checkFees("summary", edition.summary);
  for (const [dimension, rows] of Object.entries(edition.segments)) {
    if (new Set(rows.map((row) => row.sort)).size !== rows.length) fail(`segments.${dimension} repeats a sort value`);
    if (new Set(rows.map((row) => row.bucket)).size !== rows.length) fail(`segments.${dimension} repeats a bucket`);
    for (const row of rows) {
      check(`segments.${dimension}.${row.bucket}`, row);
      checkFees(`segments.${dimension}.${row.bucket}`, row);
    }
  }
  edition.daily.forEach((day) => checkFees(`daily.${day.date}`, day));
  const traders = edition.traders;
  if (traders) {
    if (traders.losing_taker_wallets > traders.taker_wallets) fail("traders losing_taker_wallets exceeds taker_wallets");
    if (Math.abs(traders.losing_share - traders.losing_taker_wallets / traders.taker_wallets) > 1e-6) {
      fail("traders losing_share != losing_taker_wallets / taker_wallets");
    }
  }
  // A row covers period_start through date. Periods must be ascending and must not overlap.
  edition.daily.forEach((day, i) => {
    if (day.period_start > day.date) fail(`daily period_start ${day.period_start} is after date ${day.date}`);
    if (i > 0 && edition.daily[i - 1].date >= day.period_start) {
      fail(`daily periods overlap or are out of order at ${day.period_start}`);
    }
  });
  if (Date.parse(edition.data.first_trade_at) > Date.parse(edition.data.last_trade_at)) fail("data first_trade_at is after last_trade_at");
  // Daily rows and every segmentation except match/team partition the summary stake, trade
  // count, and contract count. (match/team rows are partial views, verified against production
  // editions.) Tolerances allow a cent of rounding per row.
  const sumOk = (rows: readonly { taker_cost: number }[], total: number) =>
    Math.abs(rows.reduce((sum, row) => sum + row.taker_cost, 0) - total) <= Math.max(0.02, rows.length * 0.01);
  if (!sumOk(edition.daily, edition.summary.taker_cost)) fail("daily taker_cost does not sum to summary taker_cost");
  if (edition.summary.trades !== edition.data.trades) fail("summary trades != data trades");
  if (!near(edition.data.contracts, edition.summary.contracts)) fail("data contracts != summary contracts");
  if (new Date(edition.data.first_trade_at).toISOString().slice(0, 10) !== edition.daily[0].period_start) fail("data first_trade_at is not the first daily period");
  if (new Date(edition.data.last_trade_at).toISOString().slice(0, 10) !== edition.daily[edition.daily.length - 1].date) fail("data last_trade_at is not the last daily date");
  if (edition.daily.reduce((sum, day) => sum + day.trades, 0) !== edition.summary.trades) fail("daily trades does not sum to summary trades");
  for (const dimension of ["market_class", "phase", "price_bucket", "series", "size_bucket", "stage"] as const) {
    const rows = edition.segments[dimension];
    if (rows.reduce((sum, row) => sum + row.trades, 0) !== edition.summary.trades) fail(`segments.${dimension} trades does not sum to summary trades`);
    if (!sumOk(rows, edition.summary.taker_cost)) fail(`segments.${dimension} taker_cost does not sum to summary taker_cost`);
    if (Math.abs(rows.reduce((sum, row) => sum + row.contracts, 0) - edition.summary.contracts) > Math.max(0.02, rows.length * 0.01)) {
      fail(`segments.${dimension} contracts does not sum to summary contracts`);
    }
  }
  // Size statistics: one row per size, the smallest has nothing below it, and each gap is the two returns it compares.
  const stats = edition.size_stats?.rows ?? [];
  if (new Set(stats.map((row) => row.sort)).size !== stats.length) fail("size_stats rows repeat a sort value");
  if (new Set(stats.map((row) => row.bucket)).size !== stats.length) fail("size_stats rows repeat a bucket");
  const smallest = Math.min(...stats.map((row) => row.sort));
  for (const row of stats) {
    const compared = row.under_return !== null && row.gap !== null;
    if (compared === (row.sort === smallest)) fail(`size_stats.${row.bucket} must have a gap unless it is the smallest size`);
    if (compared && Math.abs(row.over_return - (row.under_return! + row.gap!)) > 2e-6) {
      fail(`size_stats.${row.bucket} gap != over_return - under_return`);
    }
  }
  const last = edition.daily[edition.daily.length - 1];
  if (last && !near(last.cum_taker_pnl, edition.summary.taker_pnl)) fail("last daily cum_taker_pnl != summary.taker_pnl");
  if (last && !near(last.cum_taker_fees_low, edition.summary.taker_fees_low)) fail("last daily cum_taker_fees_low != summary.taker_fees_low");
  if (last && !near(last.cum_taker_fees_high, edition.summary.taker_fees_high)) fail("last daily cum_taker_fees_high != summary.taker_fees_high");
  // Every cumulative is the running sum of its daily figure (within a cent of rounding per row).
  let cumPnl = 0;
  let cumFeesLow = 0;
  let cumFeesHigh = 0;
  edition.daily.forEach((day, i) => {
    cumPnl += day.taker_pnl;
    cumFeesLow += day.taker_fees_low;
    cumFeesHigh += day.taker_fees_high;
    const tolerance = Math.max(0.02, (i + 1) * 0.01);
    if (Math.abs(cumPnl - day.cum_taker_pnl) > tolerance) fail(`daily.${day.date} cum_taker_pnl != running sum`);
    if (Math.abs(cumFeesLow - day.cum_taker_fees_low) > tolerance) fail(`daily.${day.date} cum_taker_fees_low != running sum`);
    if (Math.abs(cumFeesHigh - day.cum_taker_fees_high) > tolerance) fail(`daily.${day.date} cum_taker_fees_high != running sum`);
  });
}

function readInput(file: string, encoding?: "utf8"): Buffer | string {
  try {
    return encoding ? readFileSync(/*turbopackIgnore: true*/ file, encoding) : readFileSync(/*turbopackIgnore: true*/ file);
  } catch (error) {
    throw new Error(`Cannot read ${file}: ${(error as Error).message}`);
  }
}

// VERIFY-ALL means one build used to parse and schema-check every edition on every access
// (8 venueEdition calls x the whole catalog). Cache the verified result keyed by content hash:
// repeat calls still re-read and re-hash the bytes (so changed files are picked up) but skip
// the JSON parse, Zod schema, and invariant passes for identical content. Callers get clones
// (the cache stores its own) so mutating a returned edition cannot poison later loads.
const verifiedCache = new Map<string, { edition: Edition; bytes: Buffer; digest: string }>();

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

// Fails loudly: any missing file, digest mismatch, or schema error throws and stops the build.
function readVerified(dir: string, competitionId: string, editionId: string) {
  const { json, sha256 } = editionFiles(dir, competitionId, editionId);
  const bytes = readInput(json) as Buffer;
  const actual = createHash("sha256").update(bytes).digest("hex");
  // Accept the canonical hex-plus-newline, a bare hex, or CRLF; anything else is a mismatch.
  if ((readInput(sha256, "utf8") as string).trim() !== actual) {
    throw new Error(`SHA-256 mismatch for ${json}: its .sha256 file must hold ${actual} and a newline`);
  }
  const key = `${resolve(json)}:${actual}`;
  const hit = verifiedCache.get(key);
  if (hit) return { edition: structuredClone(hit.edition), bytes: Buffer.from(hit.bytes), digest: hit.digest };
  const parsed = EditionSchema.safeParse(parseJson(bytes, json));
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`);
    throw new Error(`Invalid edition ${json}: ${issues.join("; ")}`);
  }
  if (parsed.data.edition_id !== editionId || parsed.data.competition.id !== competitionId) {
    throw new Error(`Edition ${json} does not match its catalog path`);
  }
  checkInvariants(parsed.data, json);
  verifiedCache.set(key, { edition: deepFreeze(structuredClone(parsed.data)), bytes: Buffer.from(bytes), digest: `${actual}\n` });
  return { edition: parsed.data, bytes, digest: `${actual}\n` };
}

// Verifies every listed edition, not only the current one, so a bad old file also stops the build.
export function readCatalog(dir: string = defaultDir()): Catalog {
  const file = join(dir, "catalog.json");
  const parsed = CatalogSchema.safeParse(parseJson(readInput(file) as Buffer, file));
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`);
    throw new Error(`Invalid catalog ${file}: ${issues.join("; ")}`);
  }
  const catalog = parsed.data;
  const expected = new Set<string>();
  for (const [competitionId, entry] of Object.entries(catalog.competitions)) {
    if (entry.current_edition_id !== null && !entry.editions.includes(entry.current_edition_id)) {
      throw new Error(`catalog current_edition_id for ${competitionId} is not listed in its editions`);
    }
    for (const editionId of entry.editions) {
      readVerified(dir, competitionId, editionId);
      expected.add(`${competitionId}/${editionId}.json`);
      expected.add(`${competitionId}/${editionId}.sha256`);
    }
  }
  // Files on disk that the catalog does not list are unverified yet publicly served from
  // public/, so refuse them instead of publishing them silently.
  const onDisk = new Set<string>();
  const realRoot = realpathSync(dir);
  // Compare canonical paths so a competition directory reached through a symlink (or its
  // real target) matches the catalog either way; escaping symlinks stay unlisted.
  const canonical = (abs: string, fallback: string) => {
    try {
      return relative(realRoot, realpathSync(abs)).split(sep).join("/");
    } catch {
      return fallback;
    }
  };
  const expectedCanonical = new Set([...expected].map((name) => canonical(join(dir, name), name)));
  const seenDirs = new Set<string>([realRoot]);
  const scanOnDisk = (relativeDir: string) => {
    const absDir = join(dir, relativeDir);
    let entries;
    try {
      entries = readdirSync(absDir, { withFileTypes: true });
    } catch (error) {
      throw new Error(`Cannot read ${absDir}: ${(error as Error).message}`);
    }
    for (const entry of entries) {
      if (entry.name === ".DS_Store" || entry.name === "Thumbs.db") continue;
      const rel = relativeDir ? `${relativeDir}/${entry.name}` : entry.name;
      const abs = join(dir, rel);
      if (entry.isDirectory() || entry.isSymbolicLink()) {
        let isDir = entry.isDirectory();
        if (!isDir) {
          try {
            isDir = statSync(abs).isDirectory();
          } catch {
            onDisk.add(rel);
            continue;
          }
        }
        if (!isDir) {
          onDisk.add(canonical(abs, rel));
          continue;
        }
        const real = realpathSync(abs);
        if (seenDirs.has(real)) continue;
        if (!real.startsWith(realRoot + sep)) {
          onDisk.add(rel);
          continue;
        }
        seenDirs.add(real);
        scanOnDisk(rel);
      } else if (rel !== "catalog.json") {
        onDisk.add(canonical(abs, rel));
      }
    }
  };
  scanOnDisk("");
  const unlisted = [...onDisk].filter((name) => !expectedCanonical.has(name)).sort();
  if (unlisted.length > 0) throw new Error(`Unlisted edition files in ${dir}: ${unlisted.join(", ")}`);
  return catalog;
}

export function currentEdition(competitionId: string, dir: string = defaultDir()): Edition | null {
  const currentId = readCatalog(dir).competitions[competitionId]?.current_edition_id;
  return currentId ? readVerified(dir, competitionId, currentId).edition : null;
}
