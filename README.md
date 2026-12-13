# OddsFox website

Static site for [oddsfox.io](https://oddsfox.io). OddsFox analyzes prediction markets and publishes dated **editions**: aggregate reports on who lost money trading Kalshi markets. The first edition covers the 2026 FIFA World Cup.

Pages: `/` (intro and latest report), `/world-cup-2026` (report), and `/world-cup-2026/methods`. The output is fully static, with no runtime secrets and no analytics.

## Editions

- `public/data/editions/catalog.json` lists editions per competition and names each competition's `current_edition_id`.
- Each edition is `<competition id>/<edition id>.json` with an adjacent `<edition id>.sha256` holding the lowercase SHA-256 of the JSON bytes and a newline.
- The data contract is the [loss edition schema](https://github.com/TrilemmaFoundation/oddsfox/blob/main/kalshi-sports/docs/loss-edition-v1.md).
- The build verifies every edition listed in the catalog against its digest and schema, and fails on any mismatch.
- Publish an edition by pull request: add the JSON and digest, then update the catalog. A competition with no current edition shows "first edition pending".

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

The fixture is synthetic and does not describe real Kalshi data.

## Design

The page body, charts and icon follow the Trilemma Foundation brand (ink, paper, blue labels, one gold highlight; Poppins and Inter). Its colours and text styles are defined in `src/app/globals.css`. The header and footer follow the Trilemma Foundation design contract. `src/design/` is a vendored copy of contract 2.0.6 from `TrilemmaFoundation/website_v2`, with its checksums. Do not edit it. To update it, run `node scripts/sync-design.mjs --to ../oddsfox-website` from a `website_v2` checkout, then `npm run check:design`. `npm run lint` runs the same check.

## Checks

```sh
npm run lint
npm run typecheck
npm test         # Vitest: edition loader, digests, formatting
npm run test:e2e # Playwright: pages, fixture headline numbers, size statistics, accessibility, broken-digest build
```

## Contributing

Issues and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md), and please follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report security problems privately as described in [SECURITY.md](SECURITY.md). A figure that looks wrong belongs in the [pipeline repository](https://github.com/TrilemmaFoundation/oddsfox/issues/new/choose).

## License

MIT. Copyright (c) 2026 Trilemma Foundation. See [LICENSE](LICENSE).
