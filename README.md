# Minecraft Software Registry

An openly licensed, evidence-based registry for Minecraft Java Edition,
Bedrock Edition, and related software. The repository is the source of truth. The website is a
read-only static directory with machine-readable exports.

**Website:** [Minecraft Software Registry](https://nhanaz.github.io/minecraft-software-registry/).

The registry covers server software, proxies, protocol bridges, mod loaders,
server extensions, and protocol libraries first. It preserves useful historical
records and distinguishes unknown lifecycle data from unsupported software.
Popularity is a discovery and activity signal. It is not a measure of quality.

The catalog contains 45 unique records across Java and Bedrock server software,
proxies, bridges, mod loaders, libraries, and server extensions. Twenty records
are grouped under Bedrock, 21 under Java, and four cover multiple editions.
Within the server-software category, 19 records are Bedrock-primary, 13 are
Java-primary, and one is multi-edition. This is a broad catalog, not an
exhaustive inventory of every historical fork or tool.

The Bedrock Wiki's Active Software list was used as a discovery checklist; its
listed projects are represented in the catalog, including Bedrock-specific
tools. Two candidates across the broader catalog currently use the `watchlist`
level because their official sources do not yet establish a complete runnable
server path.

Lifecycle status remains `unknown` until editorially reviewed, except where
official evidence supports a specific historical status. Automated observations
are not editorial decisions. Records without a public GitHub primary repository
remain visible and are marked not applicable for GitHub-based scoring. No
metrics are checked into the curated dataset.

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
pnpm exec playwright install chromium firefox webkit
pnpm test:browser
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

The original code is under MIT, original curated data is dedicated under CC0
1.0, and original documentation is under CC BY 4.0. These grants exclude
third-party material. See [DATA_LICENSE.md](DATA_LICENSE.md), [the license
files](#licenses), and [GOVERNANCE.md](GOVERNANCE.md). The project is
independent and is not affiliated with Mojang or Microsoft.

## Licenses

- [Code: MIT](LICENSE)
- [Original curated data: CC0 1.0](LICENSE-DATA)
- [Original documentation: CC BY 4.0](LICENSE-DOCUMENTATION)

## Automation status

The public GitHub Pages site is live. The first manual publish completed on
2026-12-09. A daily observation and Pages publication workflow and a quarterly
tracking Issue workflow are configured. Follow [MAINTENANCE.md](MAINTENANCE.md)
for recovery steps and schedule limitations.
