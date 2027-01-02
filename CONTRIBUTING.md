# Contributing

Thank you for helping improve the OddsFox website. This repository renders the reports at [oddsfox.io](https://oddsfox.io). The numbers come from dated edition files produced by the pipelines in [oddsfox](https://github.com/TrilemmaFoundation/oddsfox).

## Where a Change Belongs

- **How a page looks, reads or behaves**: here.
- **A figure that looks wrong**: open an issue in [oddsfox](https://github.com/TrilemmaFoundation/oddsfox/issues/new/choose). The site only displays what an edition file holds, so a wrong number is fixed in the pipeline. If the page shows something different from the edition file, that is a bug here.
- **A new field or statistic**: it needs a pipeline change first, then a change here to validate and display it. Open an issue in either repository to agree the approach.

## Set Up

You need Node 24 (see `.nvmrc`).

```sh
npm ci
npm run dev
```

`npm run dev` serves the published editions in `public/data/editions`. No environment variables, accounts or keys are needed.

## Checks

Run these before opening a pull request. CI runs the same ones.

```sh
npm run lint       # ESLint, design contract and title case checks
npm run typecheck
npm test           # Vitest unit suites under tests/
npm run test:e2e   # Playwright: pages, fixture figures, accessibility, broken-digest build
```

Install Chromium with `npx playwright install chromium` before the first e2e run. The e2e suite builds the site three times against synthetic editions in `tests/fixtures`. The `editions-no-people` and `editions-stats` variants are generated from the main fixture — edit `tests/fixtures/editions`, then run `node scripts/generate-fixtures.mjs`; never hand-edit a generated variant. The main build has a Kalshi and a Polymarket edition. The other two have Kalshi only. Fixture downloads are embedded in each build so different examples can share an edition ID without overwriting published files. The browser tests compare downloaded bytes with the fixture. The unit tests separately check the published links and digest.

## What a Change Needs

- **Tests.** New logic in `src/lib` gets a Vitest test. A change a reader can see gets an e2e assertion, and pages must keep passing the axe accessibility checks.
- **Title case.** Headings, page and metadata titles, and Markdown headings use Chicago title case (CMOS 8.157–8.162): capitalize the first and last word and every major word; lowercase articles, short conjunctions, and short prepositions elsewhere (so "How to Read the Figures", "Limits of the Data", "What We Know About People"). `npm run lint` runs `scripts/check-title-case.mjs` and fails on violations it finds. The checker scans `.ts`/`.tsx` under `src/app` and `src/components` plus root Markdown; expression-only headings (the landing hero's data-driven headline) and Markdown outside the root are not scanned — see the checker header for its exact scope. Body copy, buttons, links, and chart/table labels stay sentence case. The vendored `src/design/` and the generated `AGENTS.md` are exempt.
- **Wording that the data supports.** Titles and sentences are computed from the edition, and a claim appears only when its condition holds (for example, a comparison is stated only when its 95% interval is clear of zero). Do not hard-code a conclusion. Kalshi's public data has no account IDs, and Polymarket's identifies wallets, not people, so say what the data shows and state the limit. Never call a wallet a person, trader or user.
- **Venue copy in one place.** Anything a page says about Kalshi or Polymarket by name comes from `src/lib/venues.ts`, so both venues share one set of components. Do not add the two venues' figures together, except in the landing hero, which combines them through `src/lib/combined.ts`.
- **Small screens.** Pages must not scroll sideways at 360px.
- **Leave `src/design/` alone.** It is a vendored copy of the Trilemma Foundation design contract, checked by checksum. `npm run lint` fails if it is edited.
- **Leave published editions alone.** Files under `public/data/editions` are verified against their SHA-256 digests at build time, and maintainers publish them from the pipeline. To try a data shape, edit or add a fixture under `tests/fixtures`.

## Pull Requests

1. Fork the repository and branch from `main`.
2. Keep the change focused: one topic per pull request.
3. Describe what changed and why. For a visible change, add before and after screenshots at phone and desktop widths.
4. Pull requests are squash-merged, so the title becomes the commit message. Write it as a plain sentence about what the change does.

Every pull request gets a maintainer review. Ordinary branches are previewed locally, as described under Deployment Review.

## Conduct and Security

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report security problems privately as described in [SECURITY.md](SECURITY.md), not in a public issue.

## License

By contributing you agree that your contribution is licensed under the [MIT License](LICENSE).

## Deployment Review

Batch related fixes into one push after the local checks pass. Ship urgent fixes immediately.
Use local previews for ordinary branches. Request a protected CLI preview of the verified revision for integration or design review. Confirm the team, project and preview environment before uploading. Never include production credentials.
Main deploys automatically. The production filter skips only known project maintenance files across the full deployed range. Unknown history, application changes and explicit redeploys build.
Keep Dependabot eligible for previews until equivalent checks pass and the dashboard command has been reconciled. Keep mandatory review checks in place.
