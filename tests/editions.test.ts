/* eslint-disable @typescript-eslint/no-explicit-any -- test helpers edit raw, deliberately malformed JSON */
import { createHash } from "node:crypto";
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { currentEdition, editionDownload, readCatalog, WORLD_CUP_2026, WORLD_CUP_2026_POLYMARKET } from "../src/lib/editions";

const FIXTURE = join(process.cwd(), "tests/fixtures/editions");
const EDITION = "fifa_world_cup_2026-2026-07-20";
const editionPath = (dir: string) => join(dir, "fifa_world_cup_2026", `${EDITION}.json`);
const digestPath = (dir: string) => join(dir, "fifa_world_cup_2026", `${EDITION}.sha256`);

const temps: string[] = [];
// Copies the fixture and optionally edits the JSON, rewriting the digest so only the edit is wrong.
function stage(edit?: (edition: any) => void, rawJson?: string): string {
  const dir = mkdtempSync(join(tmpdir(), "oddsfox-editions-"));
  temps.push(dir);
  cpSync(FIXTURE, dir, { recursive: true });
  if (edit || rawJson !== undefined) {
    const text = rawJson ?? (() => {
      const json = JSON.parse(readFileSync(editionPath(dir), "utf8"));
      edit?.(json);
      return JSON.stringify(json, null, 2);
    })();
    writeFileSync(editionPath(dir), text);
    writeFileSync(digestPath(dir), `${createHash("sha256").update(text).digest("hex")}\n`);
  }
  return dir;
}
const edit = (fn: (e: any) => void) => stage(fn);

afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("edition loader: happy path", () => {
  it("returns the current fixture edition when its digest and schema match", () => {
    expect(currentEdition(WORLD_CUP_2026, FIXTURE)?.edition_id).toBe(EDITION);
  });

  it("loads the edition the production catalog lists as current", () => {
    const dir = join(process.cwd(), "public/data/editions");
    const listed = JSON.parse(readFileSync(join(dir, "catalog.json"), "utf8")).competitions[WORLD_CUP_2026].current_edition_id;
    expect(currentEdition(WORLD_CUP_2026, dir)?.edition_id).toBe(listed);
  });

  it("reads the size statistics block, and refuses a gap that is not the two returns it compares", () => {
    const dir = join(process.cwd(), "tests/fixtures/editions-stats");
    const rows = currentEdition(WORLD_CUP_2026, dir)?.size_stats?.rows ?? [];
    expect(rows).toHaveLength(5);
    expect(rows[0].gap).toBeNull();
    const broken = mkdtempSync(join(tmpdir(), "oddsfox-editions-"));
    temps.push(broken);
    cpSync(dir, broken, { recursive: true });
    const json = JSON.parse(readFileSync(editionPath(broken), "utf8"));
    json.size_stats.rows[4].gap += 0.01;
    const text = JSON.stringify(json, null, 2);
    writeFileSync(editionPath(broken), text);
    writeFileSync(digestPath(broken), `${createHash("sha256").update(text).digest("hex")}\n`);
    expect(() => currentEdition(WORLD_CUP_2026, broken)).toThrow(/gap != over_return - under_return/);
  });

  it("refuses empty size_stats rows", () => {
    const dir = join(process.cwd(), "tests/fixtures/editions-stats");
    const empty = mkdtempSync(join(tmpdir(), "oddsfox-editions-"));
    temps.push(empty);
    cpSync(dir, empty, { recursive: true });
    const json = JSON.parse(readFileSync(editionPath(empty), "utf8"));
    json.size_stats.rows = [];
    const text = JSON.stringify(json, null, 2);
    writeFileSync(editionPath(empty), text);
    writeFileSync(digestPath(empty), `${createHash("sha256").update(text).digest("hex")}\n`);
    expect(() => currentEdition(WORLD_CUP_2026, empty)).toThrow(/Invalid edition/);
  });

  it("refuses duplicate size_stats buckets", () => {
    const dir = join(process.cwd(), "tests/fixtures/editions-stats");
    const broken = mkdtempSync(join(tmpdir(), "oddsfox-editions-"));
    temps.push(broken);
    cpSync(dir, broken, { recursive: true });
    const json = JSON.parse(readFileSync(editionPath(broken), "utf8"));
    json.size_stats.rows[4].bucket = json.size_stats.rows[0].bucket;
    const text = JSON.stringify(json, null, 2);
    writeFileSync(editionPath(broken), text);
    writeFileSync(digestPath(broken), `${createHash("sha256").update(text).digest("hex")}\n`);
    expect(() => currentEdition(WORLD_CUP_2026, broken)).toThrow(/size_stats rows repeat a bucket/);
  });

  it("accepts people null and reads notes as objects with a source", () => {
    const dir = join(process.cwd(), "tests/fixtures/editions-no-people");
    const current = currentEdition(WORLD_CUP_2026, dir);
    expect(current?.external_context.people).toBeNull();
    expect(current?.external_context.notes[0]).toMatchObject({ source_url: expect.stringMatching(/^https:/) });
  });
});

describe("edition loader: verified cache", () => {
  it("returns clones so mutating a loaded edition cannot poison later loads", () => {
    const first = currentEdition(WORLD_CUP_2026, FIXTURE)!;
    const original = first.summary.taker_pnl;
    first.summary.taker_pnl = 424242;
    expect(currentEdition(WORLD_CUP_2026, FIXTURE)?.summary.taker_pnl).toBe(original);
  });
});

describe("edition loader: digests", () => {
  it("throws when the digest does not match the edition bytes", () => {
    const dir = stage();
    writeFileSync(digestPath(dir), `${"0".repeat(64)}\n`);
    expect(() => currentEdition(WORLD_CUP_2026, dir)).toThrow(/SHA-256 mismatch/);
  });

  it("accepts a bare hex digest and a CRLF digest, and still rejects other content", () => {
    const dir = stage();
    const sha = createHash("sha256").update(readFileSync(editionPath(dir))).digest("hex");
    writeFileSync(digestPath(dir), sha);
    expect(currentEdition(WORLD_CUP_2026, dir)?.edition_id).toBe(EDITION);
    writeFileSync(digestPath(dir), `${sha}\r\n`);
    expect(currentEdition(WORLD_CUP_2026, dir)?.edition_id).toBe(EDITION);
    writeFileSync(digestPath(dir), `${sha}  ${EDITION}.json\n`);
    expect(() => currentEdition(WORLD_CUP_2026, dir)).toThrow(/SHA-256 mismatch/);
  });

  it("refuses an edition file symlinked outside the editions directory", () => {
    const dir = stage();
    const outside = join(mkdtempSync(join(tmpdir(), "oddsfox-outside-")), "edition.json");
    temps.push(join(outside, ".."));
    writeFileSync(outside, readFileSync(editionPath(dir)));
    rmSync(editionPath(dir));
    symlinkSync(outside, editionPath(dir));
    expect(() => currentEdition(WORLD_CUP_2026, dir)).toThrow(/escapes/);
  });
});

describe("edition loader: schema", () => {
  it("throws on a missing field even when the digest matches", () => {
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => delete e.summary.taker_pnl))).toThrow(/Invalid edition/);
  });

  it("rejects an unknown key, because objects are strict", () => {
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.summary.extra_field = 1)))).toThrow(/Invalid edition/);
  });

  it("rejects a non-http source link", () => {
    expect(() =>
      currentEdition(
        WORLD_CUP_2026,
        edit((e) => (e.fees.fee_changes_source_url = "javascript:alert(1)")),
      ),
    ).toThrow(/Invalid edition/);
  });

  it("rejects a note without a source URL, so the old string shape never loads", () => {
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.external_context.notes = ["plain string"])))).toThrow(/Invalid edition/);
  });

  it("requires traders to be positive", () => {
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.external_context.people.traders = 0)))).toThrow(/Invalid edition/);
  });

  it("rejects negative fees and out-of-range rates even when every equation still holds", () => {
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.summary.taker_fees_low = -1)))).toThrow(/Invalid edition/);
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.fees.taker_rate = 1.5)))).toThrow(/Invalid edition/);
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.data.reported_contracts = -5)))).toThrow(/Invalid edition/);
  });

  it("rejects an edition_id whose embedded date is not a real calendar date", () => {
    const dir = stage((e) => (e.edition_id = "fifa_world_cup_2026-2026-99-99"));
    const fake = "fifa_world_cup_2026-2026-99-99";
    renameSync(editionPath(dir), join(dir, WORLD_CUP_2026, `${fake}.json`));
    renameSync(digestPath(dir), join(dir, WORLD_CUP_2026, `${fake}.sha256`));
    const catalog = JSON.parse(readFileSync(join(dir, "catalog.json"), "utf8"));
    catalog.competitions[WORLD_CUP_2026].current_edition_id = fake;
    catalog.competitions[WORLD_CUP_2026].editions = [fake];
    writeFileSync(join(dir, "catalog.json"), JSON.stringify(catalog));
    expect(() => currentEdition(WORLD_CUP_2026, dir)).toThrow(/Invalid edition/);
  });

  it("requires generated_at to be an ISO datetime", () => {
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.generated_at = "yesterday")))).toThrow(/Invalid edition/);
  });

  it("rejects impossible calendar dates in date-only fields", () => {
    expect(() =>
      currentEdition(
        WORLD_CUP_2026,
        edit((e) => {
          e.daily[0].period_start = "2026-02-31";
          e.daily[0].date = "2026-02-31";
        }),
      ),
    ).toThrow(/Invalid edition/);
  });

  it("names the file when the JSON does not parse", () => {
    const dir = stage(undefined, "{ not json");
    expect(() => currentEdition(WORLD_CUP_2026, dir)).toThrow(/Invalid JSON in .*fifa_world_cup_2026-2026-07-20\.json/);
  });
});

describe("edition loader: invariants", () => {
  it("throws when payout minus cost does not equal taker P&L", () => {
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.summary.taker_payout += 1)))).toThrow(/Invariant failed/);
  });

  it("throws when maker P&L is not the negation of taker P&L", () => {
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.summary.maker_pnl += 1)))).toThrow(/Invariant failed/);
  });

  it("throws when an after-fees result is not the P&L minus the matching fee estimate", () => {
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.summary.taker_pnl_after_fees_high += 1)))).toThrow(/Invariant failed/);
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.summary.taker_fees_low -= 1)))).toThrow(/Invariant failed/);
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.summary.maker_pnl_after_fees_low += 1)))).toThrow(/Invariant failed/);
  });

  it("throws when the last daily cumulative fees do not match the summary", () => {
    expect(() =>
      currentEdition(
        WORLD_CUP_2026,
        edit((e) => (e.daily[e.daily.length - 1].cum_taker_fees_low += 1)),
      ),
    ).toThrow(/last daily cum_taker_fees_low/);
  });

  it("throws when the last daily cumulative does not match the summary", () => {
    expect(() =>
      currentEdition(
        WORLD_CUP_2026,
        edit((e) => (e.daily[e.daily.length - 1].cum_taker_pnl += 1)),
      ),
    ).toThrow(/last daily cum_taker_pnl/);
  });

  it("throws when daily periods are out of order", () => {
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => e.daily.reverse()))).toThrow(/Invariant failed/);
  });

  it("throws when a period starts after its date", () => {
    expect(() =>
      currentEdition(
        WORLD_CUP_2026,
        edit((e) => (e.daily[0].period_start = "2026-12-31")),
      ),
    ).toThrow(/is after date/);
  });

  it("throws when a period overlaps the previous one", () => {
    expect(() =>
      currentEdition(
        WORLD_CUP_2026,
        edit((e) => (e.daily[1].period_start = e.daily[0].date)),
      ),
    ).toThrow(/overlap or are out of order/);
  });

  it("requires period_start on every daily row", () => {
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => delete e.daily[0].period_start))).toThrow(/Invalid edition/);
  });

  it("throws when the trade window is reversed, daily sums drift, or a segment repeats a sort", () => {
    expect(() =>
      currentEdition(WORLD_CUP_2026, edit((e) => (e.data.last_trade_at = "2020-01-01T00:00:00.000Z"))),
    ).toThrow(/first_trade_at is after last_trade_at/);
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.daily[0].trades += 1)))).toThrow(/daily trades does not sum/);
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.daily[0].taker_cost += 100)))).toThrow(/daily taker_cost does not sum/);
    expect(() =>
      currentEdition(
        WORLD_CUP_2026,
        edit((e) => (e.segments.size_bucket[1].sort = e.segments.size_bucket[0].sort)),
      ),
    ).toThrow(/repeats a sort/);
  });

  it("throws when partition counts, losing share, maker ordering, or intermediate cumulatives drift", () => {
    expect(() =>
      currentEdition(
        WORLD_CUP_2026,
        edit((e) => {
          e.summary.trades += 1;
          e.summary.losing_trade_share = e.summary.losing_trades / e.summary.trades;
        }),
      ),
    ).toThrow(/summary trades != data trades/);
    expect(() =>
      currentEdition(
        WORLD_CUP_2026,
        edit((e) => {
          const row = e.segments.size_bucket[0];
          row.trades += 1;
          row.losing_trade_share = row.losing_trades / row.trades;
        }),
      ),
    ).toThrow(/segments\.size_bucket trades does not sum/);
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.summary.contracts += 1e9)))).toThrow(/data contracts != summary contracts/);
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.segments.size_bucket[0].contracts += 1e9)))).toThrow(
      /segments\.size_bucket contracts does not sum/,
    );
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.data.contracts += 1)))).toThrow(/data contracts != summary contracts/);
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.data.first_trade_at = "2020-01-01T00:00:00.000Z")))).toThrow(
      /first_trade_at is not the first daily period/,
    );
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.summary.losing_trade_share = 0.01)))).toThrow(
      /losing_trade_share != losing_trades/,
    );
    expect(() =>
      currentEdition(
        WORLD_CUP_2026,
        edit((e) => {
          [e.summary.maker_fees_low, e.summary.maker_fees_high] = [e.summary.maker_fees_high, e.summary.maker_fees_low];
          [e.summary.maker_pnl_after_fees_low, e.summary.maker_pnl_after_fees_high] = [
            e.summary.maker_pnl_after_fees_high,
            e.summary.maker_pnl_after_fees_low,
          ];
        }),
      ),
    ).toThrow(/maker_fees_low > maker_fees_high/);
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.daily[0].cum_taker_pnl += 100000)))).toThrow(
      /cum_taker_pnl != running sum/,
    );
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.daily[0].cum_taker_fees_low = -1)))).toThrow(/Invalid edition/);
  });

  it("refuses losing trades above total trades, including the zero-trade case", () => {
    expect(() =>
      currentEdition(
        WORLD_CUP_2026,
        edit((e) => {
          e.summary.trades = 0;
          e.summary.losing_trade_share = 0;
        }),
      ),
    ).toThrow(/losing_trades exceeds trades/);
  });

  it("rejects whitespace-only and whitespace-padded duplicate bucket labels", () => {
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.segments.size_bucket[0].bucket = " ")))).toThrow(/Invalid edition/);
    expect(() =>
      currentEdition(
        WORLD_CUP_2026,
        edit((e) => (e.segments.size_bucket[1].bucket = `${e.segments.size_bucket[0].bucket} `)),
      ),
    ).toThrow(/repeats a bucket/);
  });

  it("accepts a merged sparse period, where period_start is earlier than date", () => {
    const merged = currentEdition(WORLD_CUP_2026, FIXTURE)?.daily.find((d) => d.period_start !== d.date);
    expect(merged).toBeDefined();
  });
});

describe("edition loader: paths and catalog", () => {
  it("rejects a catalog key that is not a safe competition ID", () => {
    const dir = stage();
    const catalog = JSON.parse(readFileSync(join(dir, "catalog.json"), "utf8"));
    catalog.competitions["../escape"] = catalog.competitions[WORLD_CUP_2026];
    writeFileSync(join(dir, "catalog.json"), JSON.stringify(catalog));
    expect(() => readCatalog(dir)).toThrow();
  });

  it("names catalog.json when the catalog itself is invalid, and rejects duplicate edition ids", () => {
    const dir = stage();
    const catalog = JSON.parse(readFileSync(join(dir, "catalog.json"), "utf8"));
    catalog.competitions[WORLD_CUP_2026].editions.push(catalog.competitions[WORLD_CUP_2026].editions[0]);
    writeFileSync(join(dir, "catalog.json"), JSON.stringify(catalog));
    expect(() => readCatalog(dir)).toThrow(/Invalid catalog.*duplicate/);
  });

  it("refuses edition files on disk that the catalog does not list", () => {
    const dir = stage();
    writeFileSync(join(dir, WORLD_CUP_2026, "fifa_world_cup_2026-2026-01-01.json"), "{}");
    expect(() => readCatalog(dir)).toThrow(/Unlisted edition files/);
  });

  it("refuses nested unlisted files in competition directories", () => {
    const dir = stage();
    mkdirSync(join(dir, WORLD_CUP_2026, "nested"));
    writeFileSync(join(dir, WORLD_CUP_2026, "nested", "evil.json"), "{}");
    expect(() => readCatalog(dir)).toThrow(/Unlisted edition files/);
  });

  it("refuses dot-prefixed unlisted files but ignores OS junk files", () => {
    const dir = stage();
    writeFileSync(join(dir, WORLD_CUP_2026, ".hidden.json"), "{}");
    expect(() => readCatalog(dir)).toThrow(/Unlisted edition files/);
  });

  it("loads a competition directory symlinked to another directory inside the editions root", () => {
    const dir = stage();
    const competitionDir = join(dir, WORLD_CUP_2026);
    renameSync(competitionDir, join(dir, "kalshi-real"));
    symlinkSync(join(dir, "kalshi-real"), competitionDir, "dir");
    expect(currentEdition(WORLD_CUP_2026, dir)?.edition_id).toBe(EDITION);
  });

  it("names the directory when a subdirectory cannot be read during the orphan scan", () => {
    const dir = stage();
    const locked = join(dir, WORLD_CUP_2026, "locked");
    mkdirSync(locked);
    chmodSync(locked, 0o000);
    try {
      expect(() => readCatalog(dir)).toThrow(/Cannot read .*locked/);
    } finally {
      chmodSync(locked, 0o755);
    }
  });

  it("ignores dotfiles when scanning for unlisted edition files", () => {
    const dir = stage();
    writeFileSync(join(dir, ".DS_Store"), "");
    writeFileSync(join(dir, WORLD_CUP_2026, ".DS_Store"), "");
    expect(readCatalog(dir).competitions[WORLD_CUP_2026].current_edition_id).toBe(EDITION);
  });

  it("rejects a catalog whose current edition is not listed", () => {
    const dir = stage();
    const catalog = JSON.parse(readFileSync(join(dir, "catalog.json"), "utf8"));
    catalog.competitions[WORLD_CUP_2026].current_edition_id = "fifa_world_cup_2026-2026-01-01";
    writeFileSync(join(dir, "catalog.json"), JSON.stringify(catalog));
    expect(() => readCatalog(dir)).toThrow(/not listed/);
  });
});

describe("edition loader: Polymarket", () => {
  const ID = `${WORLD_CUP_2026_POLYMARKET}-2026-07-20`;
  // Copies the fixture and edits the Polymarket edition, rewriting its digest so only the edit is wrong.
  function editPolymarket(fn: (e: any) => void): string {
    const dir = stage();
    const file = join(dir, WORLD_CUP_2026_POLYMARKET, `${ID}.json`);
    const json = JSON.parse(readFileSync(file, "utf8"));
    fn(json);
    const text = JSON.stringify(json, null, 2);
    writeFileSync(file, text);
    writeFileSync(file.replace(/json$/, "sha256"), `${createHash("sha256").update(text).digest("hex")}\n`);
    return dir;
  }
  const load = (fn: (e: any) => void) => () => currentEdition(WORLD_CUP_2026_POLYMARKET, editPolymarket(fn));

  it("reads the venue, the fee schedules and the wallet counts under its own catalogue key", () => {
    const edition = currentEdition(WORLD_CUP_2026_POLYMARKET, FIXTURE);
    expect(edition).toMatchObject({ edition_id: ID, venue: "polymarket", fees: { model: "polymarket" } });
    expect(edition?.traders).toMatchObject({ taker_wallets: 48210, losing_taker_wallets: 31337 });
    expect(edition!.summary.taker_fees_low).toBeLessThan(edition!.summary.taker_fees_high);
  });

  it("treats an edition with no venue as Kalshi, and accepts the venue written out", () => {
    expect(currentEdition(WORLD_CUP_2026, FIXTURE)?.venue).toBeUndefined();
    expect(currentEdition(WORLD_CUP_2026, edit((e) => (e.venue = "kalshi")))?.venue).toBe("kalshi");
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.venue = "betfair")))).toThrow(/Invalid edition/);
  });

  it("refuses a fees block that does not match the venue", () => {
    expect(load((e) => delete e.venue)).toThrow(/fees shape does not match the venue/);
    expect(() => currentEdition(WORLD_CUP_2026, edit((e) => (e.venue = "polymarket")))).toThrow(/fees shape does not match the venue/);
    expect(load((e) => (e.fees.taker_rate = 0.07))).toThrow(/Invalid edition/);
    expect(load((e) => (e.fees.schedules = []))).toThrow(/Invalid edition/);
  });

  it("accepts a fee range on either venue, and refuses one whose low end is above its high end", () => {
    expect(load((e) => {
      e.summary.taker_fees_high += 1e6;
      e.summary.taker_pnl_after_fees_low -= 1e6;
      e.daily[e.daily.length - 1].taker_fees_high += 1e6;
      e.daily[e.daily.length - 1].cum_taker_fees_high += 1e6;
    })).not.toThrow();
    expect(load((e) => {
      e.summary.taker_fees_high = e.summary.taker_fees_low - 1;
      e.summary.taker_pnl_after_fees_low = e.summary.taker_pnl - e.summary.taker_fees_high;
    })).toThrow(/summary taker_fees_low > taker_fees_high/);
    expect(load((e) => {
      const row = e.segments.size_bucket[0];
      row.taker_fees_high = row.taker_fees_low - 1;
      row.taker_pnl_after_fees_low = row.taker_pnl - row.taker_fees_high;
    })).toThrow(/segments\.size_bucket\..* taker_fees_low > taker_fees_high/);
    expect(load((e) => (e.daily[0].taker_fees_high = e.daily[0].taker_fees_low - 1))).toThrow(/daily\..* taker_fees_low > taker_fees_high/);
    expect(() =>
      currentEdition(
        WORLD_CUP_2026,
        edit((e) => {
          e.summary.taker_fees_high = e.summary.taker_fees_low - 1;
          e.summary.taker_pnl_after_fees_low = e.summary.taker_pnl - e.summary.taker_fees_high;
        }),
      ),
    ).toThrow(/taker_fees_low > taker_fees_high/);
  });

  it("checks the wallet counts against each other, and refuses wallet addresses", () => {
    expect(load((e) => (e.traders.losing_taker_wallets = e.traders.taker_wallets + 1))).toThrow(/exceeds taker_wallets/);
    expect(load((e) => (e.traders.losing_share = 0.5))).toThrow(/losing_share != losing_taker_wallets \/ taker_wallets/);
    expect(load((e) => (e.traders.taker_wallets = 0))).toThrow(/Invalid edition/);
    expect(load((e) => (e.traders.wallets = ["0xabc"]))).toThrow(/Invalid edition/);
    expect(load((e) => delete e.traders)).not.toThrow();
  });
});

describe("edition loader: downloads", () => {
  it("embeds fixture downloads when the editions dir is reached through a symlinked path", () => {
    const edition = currentEdition(WORLD_CUP_2026, FIXTURE)!;
    const linkRoot = mkdtempSync(join(tmpdir(), "oddsfox-symlink-"));
    temps.push(linkRoot);
    symlinkSync(process.cwd(), join(linkRoot, "repo"), "dir");
    vi.stubEnv("ODDSFOX_EDITIONS_DIR", join(linkRoot, "repo", "tests/fixtures/editions"));
    expect(editionDownload(edition, "json").href.startsWith("data:application/json;base64,")).toBe(true);
  });

  it("warns once when an external editions dir would leave download links unpublished", () => {
    const edition = currentEdition(WORLD_CUP_2026, FIXTURE)!;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const previous = process.env.ODDSFOX_EDITIONS_DIR;
    process.env.ODDSFOX_EDITIONS_DIR = mkdtempSync(join(tmpdir(), "oddsfox-external-"));
    try {
      const download = editionDownload(edition, "json");
      expect(download.href).toBe(`/data/editions/${WORLD_CUP_2026}/${EDITION}.json`);
      expect(warn).toHaveBeenCalledOnce();
      expect(warn.mock.calls[0][0]).toMatch(/not published/);
    } finally {
      if (previous === undefined) delete process.env.ODDSFOX_EDITIONS_DIR;
      else process.env.ODDSFOX_EDITIONS_DIR = previous;
      warn.mockRestore();
    }
  });
});
