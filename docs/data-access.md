# Data access

Curated JSON lives in `data/` in this repository. The static website exposes
base-path-aware files below `/api/v1/`.

| Endpoint | Contents |
|---|---|
| `api/v1/manifest.json` | Dataset version, record IDs, schema links, and path conventions. |
| `api/v1/index.json` | Compact IDs, names, summaries, classifications, and lifecycle states. |
| `api/v1/software/<id>.json` | Canonical software record for one stable ID. |
| `api/v1/metrics-state.json` | Latest compact observation snapshot, with checksum and freshness metadata. |
| `api/v1/rankings/basic-v2.json` | Current deterministic Basic Score explanations and cohort rankings. |
| `api/v1/rankings/basic-v1.json` | Retired-profile deprecation notice with the replacement path; contains no scores. |
| `api/v1/leaderboards.json` | Popularity, recent development, latest-release downloads, and observed growth tables with eligibility limits. |
| `api/v1/statistics.json` | Unique record counts and observed coverage. |
| `api/v1/review-candidates.json` | Deduplicated operational candidates from the latest successful collection. |

These are static file URLs. They do not accept search queries or mutate data.
Clients must resolve them relative to the manifest and site base path. Raw
GitHub source links are public and do not require a browser token.
