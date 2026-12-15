# OddsFox Website

Static site for [oddsfox.io](https://oddsfox.io). OddsFox is a public education initiative by the Trilemma Foundation. It uses real trades to help everyday investors, especially young adults and first-time traders, understand the financial risks of sports betting on prediction markets. The first **editions** cover the 2026 FIFA World Cup on Kalshi and Polymarket.

Pages: `/` (intro and latest report), `/world-cup-2026` (the report, with a section for each venue) and `/world-cup-2026/methods` (the methods for both venues). The old `/world-cup-2026/polymarket` pages redirect to the Polymarket sections of these two. The output is fully static, with no runtime secrets and no analytics.

## Editions

- `public/data/editions/catalog.json` lists editions per competition and names each competition's `current_edition_id`.
- Each edition is `<competition id>/<edition id>.json` with an adjacent `<edition id>.sha256` holding the lowercase SHA-256 of the JSON bytes and a newline.
- The data contract is the [loss edition schema](https://github.com/TrilemmaFoundation/oddsfox/blob/main/kalshi-sports/docs/loss-edition-v1.md).
- Each venue has its own competition key: `fifa_world_cup_2026` for Kalshi and `fifa_world_cup_2026_polymarket` for Polymarket. A Polymarket edition sets `venue` to `polymarket`, carries a `fees` block with `model: "polymarket"` and the published fee schedules, can have a fee range when the applicable schedule is uncertain, and may carry aggregate wallet counts in `traders`. An edition with no `venue` is Kalshi's.
- Venue names and venue-specific sentences live in `src/lib/venues.ts`; the shared routes and venue order live in the client-safe leaf module `src/lib/routes.ts`. If Kalshi has no current edition, its report section shows “First edition pending.” Polymarket appears only once it has a current edition.
- With both editions available, the homepage adds the unrounded taker results using the lower fee bounds. The report compares the venues side by side and keeps each venue’s statistical evidence separate.
- The homepage chart shows return on stake for each trade-size range or group. It divides the total result after fees by the total amount staked. Combining venues requires matching trade-size ranges. If the ranges differ, the headline remains visible and the chart is omitted.
- The example above the chart scales the return on trades under $10 (`lt_10`) to $100 staked across those trades. It uses the published dollar totals before rounding for display. The report repeats the calculation separately for each platform. Links below the trade-size charts lead to the calculation in Methods and back to the same platform. A missing bucket or zero total stake means no example.
- Results describe taker trades valued at settlement. The data cannot establish a trader's age, experience or overall financial outcome. A difference between trade sizes does not establish that betting more improves returns. Methods explains the limits of using size as a proxy for who traded.
- The report shows a fee reversal when takers had a positive result before fees and a negative result after applying the lower fee amount.
- The build verifies every edition listed in the catalog against its digest and schema, and fails on any mismatch.
- Publish an edition by pull request: add the JSON and digest, then update the catalog. With no current editions, the homepage shows “First edition pending.”

## Develop

Use Node 24 and the lockfile.

```sh
npm ci
npm run dev
```

Build against the synthetic test edition instead of the published ones:

```sh
ODDSFOX_EDITIONS_DIR="$PWD/tests/fixtures/editions" npm run build
```

The fixtures are synthetic and do not describe real Kalshi or Polymarket data. `tests/fixtures/editions` holds an edition for each venue. The other two fixture directories hold Kalshi only. Builds using `tests/fixtures/` embed the verified fixture downloads in the report and Methods pages, keeping them separate from the published editions. Other builds link to the JSON and digest in `public/data/editions/`. Setting `ODDSFOX_EDITIONS_DIR` to an external directory does not publish its contents.

## Design

The page body, charts and icon use the old main-site colours. `src/app/globals.css` pins the retired palette still used by [website_v2](https://github.com/TrilemmaFoundation/website_v2) (design contract 2.0.7) over the contract 3.0.0 tokens: Ink Black `#0A0A14` dark surfaces and text, Ghost White `#F1F1F9` light surface, Azure Bold `#5858C8` links, labels and focus, Digital Amber `#FF9940` for the one primary action and dark-surface labels (Peach Glow `#FFC999` on hover), Soft Periwinkle `#8E8ECD` borders and footer links, Primary Navy `#1E1E44` for text on amber and for secondary text on light, and the old destructive `#B42318` and success `#166534` for losses and gains on light surfaces. Secondary text on dark is periwinkle, except footer body text, which is Ghost White as on the main website so the periwinkle legal links stay distinct from it. The token and utility names stay the contract 3.0.0 ones; only their values are pinned, in a single `:root` override over legacy theme tokens declared in `globals.css`, so `check:brand` still applies to the rest of that file. Type stays contract 3.0.0 — Poppins and Inter (never Roboto), flat, with the current radii — so this site differs from the main website in type and treatment, and from current brand v1.3 in colour, on purpose.

When both editions are available, the report opens with a chart of taker results after fees and a comparison table. The chart and table sit side by side on wide screens and stack on smaller screens. Each venue's section leads with the result after fees, then shows the loss breakdown when applicable, returns by trade size and entry price, and the available statistical evidence. Chart labels include signed returns. On phones, each comparison label sits above the two venue values. Wide evidence tables and highly magnified comparisons scroll within the page. Comparison labels stay visible as readers scroll between platforms. Venue links between the report and Methods preserve the selected platform. Methods has a scrollable sticky desktop index and jump links on smaller screens. These layouts use scoped CSS modules.

The header and footer follow the Trilemma Foundation design contract. `src/design/` is a vendored copy of contract 3.0.0 from `TrilemmaFoundation/website_v2`, with its checksums. Do not edit it. To update it, run `node scripts/sync-design.mjs --to ../oddsfox-website` from a `website_v2` checkout, then `npm run check:design`. `npm run lint` runs the same check. The pinned old palette above recolours the header and footer through the contract's semantic tokens; their structure and logo files stay contract 3.0.0.

Deliberate departures from the brand guide, kept on purpose:

- The word "lost" is coloured in the landing hero headline (danger on dark, `#FF8F85`) and in the report title (old destructive on light, `#B42318`).
- Charts colour each bar by sign with status colours instead of the chart series. On light surfaces these are the old destructive and success; on dark surfaces the contract's lighter danger and success tints are kept, because the old single values on Ink Black measure only about 3:1 and 2.8:1.
- The fees segment of the loss bar is hatched as well as coloured, so fees are not shown by colour alone.
- The report and methods have no primary action, so they carry no amber. The landing's "Read the report" button is the page's one amber action, with navy text.
- The Trilemma logo appears three times on the landing page: the header, the hero wordmark and the footer.

## Checks

```sh
npm run lint       # ESLint, design contract and Chicago title case checks
npm run typecheck
npm test         # Vitest unit suites under tests/
npm run test:e2e # Playwright: pages, fixture downloads, figures, size statistics, accessibility, broken-digest build
```

`npm run check:brand` is advisory and manual for this host (not part of `npm run lint`): the site deliberately pins the retired palette and hatches the fees segment, so its warnings are expected here.

## Contributing

Issues and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md), and please follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report security problems privately as described in [SECURITY.md](SECURITY.md). A figure that looks wrong belongs in the [pipeline repository](https://github.com/TrilemmaFoundation/oddsfox/issues/new/choose).

## License

MIT. Copyright (c) 2026 Trilemma Foundation. See [LICENSE](LICENSE).
