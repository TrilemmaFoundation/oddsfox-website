// Regenerates the single-venue Kalshi fixture variants from the base fixture in
// tests/fixtures/editions, which stays the hand-maintained source of truth:
//
//   node scripts/generate-fixtures.mjs
//
//   editions-no-people: the base edition with external_context.people set to null.
//   editions-stats:     the base edition with a size_stats block and the ge_10k size
//                       bucket's returns made profitable, so the statistics paths run.
//
// Each variant keeps only the Kalshi competition in its catalog. Digests are recomputed,
// and output is byte-identical to the committed fixtures (JSON.stringify with 2-space
// indent and no trailing newline), so a clean regeneration leaves git status empty.
// Edit the base fixture first, then run this; never hand-edit a generated variant.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = "tests/fixtures";
const COMPETITION = "fifa_world_cup_2026";
const EDITION = "fifa_world_cup_2026-2026-07-20";

// The statistics the editions-stats variant adds, inserted before `summary` to match the
// committed file's key order.
const SIZE_STATS = {
  clusters: 40,
  correlations: { bucket_rank: 1, trade_size_return: 0.05, trade_size_win: 0.2 },
  rows: [
    { bucket: "lt_10", clusters: 40, gap: null, gap_std_error: null, label: "Under $10", over_clusters: 40, over_return: -0.041387, over_std_error: 0.02, price_mix_return: -0.462317, return: -0.452317, sort: 0, std_error: 0.02, under_return: null },
    { bucket: "10_100", clusters: 40, gap: 0.410934, gap_std_error: 0.02, label: "$10-$100", over_clusters: 40, over_return: -0.041384, over_std_error: 0.02, price_mix_return: -0.216475, return: -0.206475, sort: 1, std_error: 0.02, under_return: -0.452317 },
    { bucket: "100_1k", clusters: 40, gap: 0.166218, gap_std_error: 0.02, label: "$100-$1k", over_clusters: 40, over_return: -0.040929, over_std_error: 0.02, price_mix_return: -0.129047, return: -0.119047, sort: 2, std_error: 0.02, under_return: -0.207147 },
    { bucket: "1k_10k", clusters: 40, gap: 0.090548, gap_std_error: 0.02, label: "$1k-$10k", over_clusters: 40, over_return: -0.03052, over_std_error: 0.02, price_mix_return: -0.070109, return: -0.060109, sort: 3, std_error: 0.02, under_return: -0.121068 },
    { bucket: "ge_10k", clusters: 40, gap: 0.089353, gap_std_error: 0.02, label: "$10k and up", over_clusters: 40, over_return: 0.018291, over_std_error: 0.02, price_mix_return: 0.008291, return: 0.018291, sort: 4, std_error: 0.03, under_return: -0.071062 },
  ],
};

// The ge_10k bucket's returns in the stats variant: profitable after fees, unlike the base
// fixture, so the cutoff and evidence paths have a positive side to compare.
const GE_10K_PATCH = {
  maker_pnl: -6039621.26,
  maker_pnl_after_fees_high: -6993911.72,
  maker_pnl_after_fees_low: -6993940.33,
  taker_payout: 126832046.43,
  taker_pnl: 6039621.26,
  taker_pnl_after_fees_high: 2209382.48,
  taker_pnl_after_fees_low: 2209353.1,
};

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function writeEdition(dir, edition) {
  const folder = join(dir, COMPETITION);
  mkdirSync(folder, { recursive: true });
  const text = JSON.stringify(edition, null, 2);
  writeFileSync(join(folder, `${EDITION}.json`), text);
  writeFileSync(join(folder, `${EDITION}.sha256`), `${createHash("sha256").update(text).digest("hex")}\n`);
}

function catalogEntry(baseCatalog) {
  const entry = baseCatalog.competitions?.[COMPETITION];
  if (
    !entry ||
    typeof entry !== "object" ||
    !(typeof entry.current_edition_id === "string" || entry.current_edition_id === null) ||
    !Array.isArray(entry.editions)
  ) {
    throw new Error(`base catalog has no valid ${COMPETITION} entry (current_edition_id and editions are required)`);
  }
  return entry;
}

const baseDir = join(ROOT, "editions");
const base = readJson(join(baseDir, COMPETITION, `${EDITION}.json`));
const baseCatalog = readJson(join(baseDir, "catalog.json"));

// Validate everything and build both variants in memory before writing anything, so a
// bad base fixture cannot leave half-regenerated variants behind.
const entry = catalogEntry(baseCatalog);
const catalog = { competitions: { [COMPETITION]: entry }, schema_version: 1 };
const catalogText = `${JSON.stringify(catalog, null, 2)}\n`;

const noPeople = structuredClone(base);
noPeople.external_context.people = null;

const stats = structuredClone(base);
const bucket = stats.segments.size_bucket.find((row) => row.bucket === "ge_10k");
if (!bucket) throw new Error(`base fixture has no ${COMPETITION} ge_10k size bucket to patch`);
Object.assign(bucket, GE_10K_PATCH);
// Insert size_stats before summary, matching the committed key order.
const { summary, ...rest } = stats;
const statsEdition = { ...rest, size_stats: SIZE_STATS, summary };

const noPeopleDir = join(ROOT, "editions-no-people");
writeEdition(noPeopleDir, noPeople);
writeFileSync(join(noPeopleDir, "catalog.json"), catalogText);

const statsDir = join(ROOT, "editions-stats");
writeEdition(statsDir, statsEdition);
writeFileSync(join(statsDir, "catalog.json"), catalogText);

console.log(`Regenerated ${noPeopleDir} and ${statsDir} from ${baseDir}.`);
