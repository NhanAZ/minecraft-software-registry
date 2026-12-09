# Minecraft Software Registry

An open, evidence-based registry for Minecraft Java Edition, Bedrock Edition,
and related software. The repository is the source of truth. The website is a
read-only static directory with machine-readable exports.

The registry covers server software, proxies, protocol bridges, mod loaders,
server extensions, and protocol libraries first. It preserves useful historical
records and distinguishes unknown lifecycle data from unsupported software.
Popularity is a discovery and activity signal. It is not a measure of quality.

The initial seed contains three projects with official source links. Their
lifecycle is `unknown` until reviewed. Automated observations are not editorial
decisions. No metrics are checked into the curated dataset.

## Work locally

Use Node.js 24.19 or newer and pnpm 11.25.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm lint
pnpm typecheck
pnpm validate:data
pnpm test
pnpm sync -- --dry-run
pnpm score -- --as-of 2026-12-09
pnpm generate
pnpm build
pnpm check:size
pnpm smoke
pnpm preview
```

`pnpm sync` is offline and non-mutating with `--dry-run`. Live collection is
explicit and requires public GitHub API access. Set `GITHUB_TOKEN` only in a
trusted Actions runner to improve the API request budget. Do not put a token in
the website or commit it.

## Data and policy

- Curated records live in [`data/software/`](data/software/).
- The [manifest](data/manifest.json), [JSON Schemas](schemas/), and
  [data dictionary](docs/data-dictionary.md) define machine-readable access.
- Editorial rules live in [`policies/`](policies/). Agent workflows are in
  [`agents/`](agents/).
- The [scoring methodology](scoring/methodology.md) defines what rankings mean
  and when a project is unranked.

The site publishes static files under `/api/v1/`. It does not query GitHub at
runtime, collect visitor data, or provide a write API. See
[`docs/data-access.md`](docs/data-access.md) for paths and semantics.

## Contribute

Open an issue or pull request. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the
relevant policies before proposing a record. Include stable source URLs and a
checked date for each claim. Unknown values should stay unknown. Maintainers
review software listings, lifecycle changes, policy, and scoring changes.

The repository's working name and licensing status are not final. See
[DATA_LICENSE.md](DATA_LICENSE.md) and [GOVERNANCE.md](GOVERNANCE.md). The
project is independent and is not affiliated with Mojang or Microsoft.

## Automation status

CI validation, a daily observation and Pages publication workflow, and a
quarterly tracking Issue workflow are included. GitHub Pages has not been
enabled for this repository. Scheduled workflows and a live deployment have
not been run from this local checkout. Follow [MAINTENANCE.md](MAINTENANCE.md)
for one-time setup and recovery steps.
