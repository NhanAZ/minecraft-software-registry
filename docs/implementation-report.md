# Product implementation report

Date: 2026-12-09

This report describes the repository after the current catalog, metrics, and
interface changes. A passing build is treated as implementation evidence only;
it does not establish that ecosystem research is exhaustive.

## Catalog and research

- The catalog contains 156 unique software records. Primary edition counts are
  88 Bedrock, 59 Java, and 9 multi-edition.
- Primary categories are: server software 109, launchers 13, mod loaders 8,
  proxies 7, management panels 5, developer tools 5, protocol libraries 3,
  protocol bridges 2, general libraries 2, and server extensions 2.
- `research/bedrock-wiki-2026-12.json` records all 102 entries in the Bedrock
  Wiki Active and Discontinued lists: 85 accepted, 9 merged into existing
  canonical records, 7 rejected with reasons, and 1 requiring identity
  verification. The ledger includes projects outside the wiki list as well.
- Independent Bedrock discovery and the Java discovery ledger cover official
  websites, documentation, GitHub, GitLab, and closed-source offerings where
  located. The Java ledger records 61 accepted and 3 rejected candidates.
  These are documented discovery sets, not a claim that every Minecraft
  project has been found.
- Forks are retained when they have a distinct identity, history, or useful
  software role. Redundant mirrors and unsubstantiated successor relationships
  are not treated as separate software. BetterPMMP's repository lineage and
  Turanic's current project identity remain unresolved rather than asserted.

## Lifecycle and maintenance evidence

Lifecycle classifications currently total 55 active, 20 maintained, 45
dormant, 23 presumed abandoned, 12 discontinued, and 1 unknown. Evidence is
recorded per software record; an archived repository or stale push timestamp
alone is not treated as proof of project status. Fork activity is assessed
separately from upstream activity.

There are 138 records without a reviewed `lastMeaningfulActivity` date. The
generator now creates a review candidate for each. Review must inspect a code,
release, official status, or successor source; it must not copy a raw push
timestamp into the field. These records remain a material research backlog.
“Unknown” is retained where source evidence does not support a stronger claim.

## Metrics and ranking

The full local refresh observed 139 GitHub-primary projects using 1,021 API
requests, with no failed projects. Its resulting snapshot reports 2,273
observed values, 282 missing values, 236 not-applicable values, zero stale
values, and zero errors. Missing and not-applicable values are not converted
to zero. The collector includes repository stars, forks, issues, pull
requests, releases, contributors, project age, commit and maintenance
activity, and release-asset downloads where the repository provides them.
Snapshot state is retained as an Actions artifact and exported for the static
site; daily observations are not committed into Git history.

The deterministic Basic Score currently has 54 ranked and 80 provisional
records, 5 records with insufficient data, and 17 not applicable because they
do not have a comparable GitHub primary repository. Separate leaderboards
contain 140 popularity, 111 development-activity, and 72 release-download
records. Trending is empty until at least seven days of comparable snapshots
exist; no trend values are fabricated. GitLab and non-repository download
sources are not yet included in comparable ranking profiles.

## Interface and storage

The Astro site consumes the actual `oreui-web` package and its documented
components and stylesheet. Project-specific code handles data tables, search,
filters, sorting, pagination, record details, and responsive layout where the
package has no corresponding registry feature. Internal links retain Astro's
trailing-slash routes, and the navigation switches to its compact layout below
900px.

The latest local production output measured 4,678,256 bytes across 357 files;
the largest directory was the static API export at 2,153,939 bytes. Gzipped
JavaScript was 13,406 bytes and gzipped CSS was 18,076 bytes. The working
metrics snapshot was about 979 KB and is not committed to the repository.
These measurements are a snapshot, not a projection of long-term Pages
bandwidth.

## Automation

The existing publish workflow supports daily refresh, push deployment, and
manual `publish`, `refresh-due`, and `full-refresh` modes. It restores the
previous successful state artifact, validates records before API requests,
collects bounded observations with retry handling, builds exports and rankings,
checks static output limits, smoke-checks both root and project paths, retains
state as an artifact, and deploys GitHub Pages. The quarterly issue workflow
supports repeated research rounds and checks existing issue markers to avoid
duplicates. Local quarterly dry-run uses no network write and cannot establish
the remote repository configuration; remote workflow results are recorded in
the deployment section below.

## Interface verification

The local site was opened in a real browser after the final route and layout
fixes. Search, Bedrock filtering, sorting, pagination, Rankings navigation,
archive, open-data endpoints, and a software detail page were exercised.
Tablet navigation was checked at 768px, mobile overflow at 375px, and keyboard
focus on the skip link. The tested pages had no browser console errors or
warnings.

## Public deployment verification

The catalog and ranking revision (`ec82a95b791bfef704dd68b41ef28f7367706475`)
passed [Registry CI](https://github.com/NhanAZ/minecraft-software-registry/actions/runs/48277089799)
and was published by the [push deployment](https://github.com/NhanAZ/minecraft-software-registry/actions/runs/48277089677).
The push run's bounded refresh processed 50 of 139 due repositories in its
361-of-600-request budget and retained 89 for subsequent refresh. A separate
[full refresh](https://github.com/NhanAZ/minecraft-software-registry/actions/runs/48277993787)
then processed all 139 metric-eligible GitHub projects: 1,021 of 1,800 logical
requests, zero project errors, zero pending projects, and three retained
history points. Artifact restore and persistence, static export, and Pages
deployment succeeded.

The published
[website](https://nhanaz.github.io/minecraft-software-registry/) loaded its
OreUI stylesheet, page JavaScript, favicon, and icon assets; browser console
errors and warnings were empty. Live rankings displayed 134 Basic Score, 140
Popularity, 111 Development Activity, and 72 release-download rows. Trending
displayed zero rows and explained that seven days of snapshots are required.
The public archive listed 35 discontinued or presumed-abandoned records; open
data reported 156 unique records. Search, edition filtering, sorting, page
navigation, archive, open data, and a software detail were exercised. At 768px
the navigation wrapped without overlap; at 375px the document stayed within the
viewport width. Keyboard skip-link focus worked. A live MiNET detail showed
the latest named human commit as Oct 20, 2026, matching the published metrics
snapshot. Local and public browser checks had no console errors or warnings.

The daily push refresh, full refresh, and Registry CI have successful remote
runs. The quarterly issue workflow also had two successful remote runs on the
preceding published revision; the workflow checks issue markers to avoid
duplicate quarterly issues while permitting multiple research rounds. Its
remote behavior was exercised, but it was not separately dispatched for this
catalog-only revision. GitHub Actions reported an upstream artifact action
Node 20 deprecation annotation; it did not fail the runs.

## Validation evidence

Run after current code changes on 2026-12-09:

| Check | Result |
|---|---|
| `pnpm validate:data` | Pass: 156 records, taxonomies, manifest, provenance, relationships, and editorial examples |
| `pnpm test` | Pass: 22 tests, 0 failures |
| `pnpm lint` | Pass |
| `pnpm typecheck` | Pass: TypeScript and Astro checks, 0 errors, warnings, or hints |
| `pnpm build` | Pass: 166 static pages |
| `pnpm check:size` | Pass: 4,678,256 bytes across 357 files; see storage measurements above |
| `pnpm smoke` | Pass: root and project base-path builds |
| `pnpm quarterly:dry-run` | Pass as a local no-write check; remote deduplication is verified separately |
| `git diff --check` | Pass |

These checks validate repository behavior. They do not establish complete
catalog coverage, complete lifecycle review, or metric coverage for all
software.

## Remaining limits

- Research breadth remains bounded by the recorded discovery sources and
  candidate sets. New monthly research rounds can add candidates; the quarterly
  issue is an audit checkpoint, not a claim of completeness.
- The 138 unreviewed meaningful-activity dates are visible as review work.
- One Bedrock Wiki lineage candidate remains unresolved.
- GitHub metrics are not comparable to GitLab or closed-source products, and
  downloads are only recorded for supported public release assets.
- Trending requires at least seven days of retained observations.
- Closed-source Bedrock and Java offerings are included when a verifiable
  official product source was found, but there is no single authoritative
  source covering all such products.
