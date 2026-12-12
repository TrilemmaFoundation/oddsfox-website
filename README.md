# OddsFox website

Static site for [oddsfox.io](https://oddsfox.io). OddsFox analyzes prediction markets and publishes dated **editions**: aggregate reports on who lost money trading Kalshi markets. The first edition covers the 2026 FIFA World Cup.

Pages: `/` (intro and latest report), `/world-cup-2026` (report), `/world-cup-2026/methods`, and `/privacy`. The output is fully static, with no runtime secrets and no analytics.

## Editions

- `public/data/editions/catalog.json` lists editions per competition and names each competition's `current_edition_id`.
- Each edition is `<competition id>/<edition id>.json` with an adjacent `<edition id>.sha256` holding the lowercase SHA-256 of the JSON bytes and a newline.
- The data contract is the [loss edition schema](https://github.com/TrilemmaFoundation/oddsfox/blob/main/kalshi-sports/docs/loss-edition-v1.md).
- The build verifies every edition listed in the catalog against its digest and schema, and fails on any mismatch.
- Publish an edition by pull request: add the JSON and digest, then update the catalog. The catalog ships empty, so production shows "first edition pending" until an edition lands.

## Develop

Use Node 24 and the lockfile.

```sh
npm ci
npm run dev
```

Build against the synthetic test edition instead of the (empty) production catalog:

```sh
ODDSFOX_EDITIONS_DIR="$PWD/tests/fixtures/editions" npm run build
```

The fixture is synthetic and does not describe real Kalshi data.

## Checks

```sh
npm run lint
npm run typecheck
npm test         # Vitest: edition loader, digests, formatting
npm run test:e2e # Playwright: pages, fixture headline numbers, accessibility, broken-digest build
```

## License

MIT. Copyright (c) 2026 Trilemma Foundation. See [LICENSE](LICENSE).
