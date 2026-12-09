# Data dictionary

The [software schema](../schemas/software.schema.json) is the structural
contract. Curated records are independent of metrics and generated pages.

| Field | Meaning and update source | Unknown and null rules |
|---|---|---|
| `id` | Stable lowercase ASCII kebab-case identity. Maintainer assigns it. | Never changes or gets reused. |
| `name`, `aliases` | Current public name and verified prior or alternate names. | Empty aliases means none recorded. |
| `summary` | Short factual description supported by a source. | Required. Never fill with marketing copy. |
| `editions`, `categories` | Verified supported editions and direct software roles. | Use `unknown` where scope is not verified. |
| `primaryEdition`, `primaryCategory` | One grouping used for unique counts and default cohort selection. | Must also be present in the corresponding list. |
| `implementationBase` | Standalone, vanilla-based, hybrid, or unknown. | Independent of fork lineage. |
| `deliveryTypes` | Runtime or package role such as server, proxy, bridge, or library. | Empty is not valid. Use `unknown` when needed. |
| `languages` | Programming languages verified for the project. | Empty means no language is recorded, not no language exists. |
| `sourceAvailability` | Whether the source is open, available, closed, or unknown. | Unknown is not closed. |
| `license` | SPDX expression and source IDs. | `null` means not verified. It does not mean unlicensed. |
| `listing` | Editorial level, reason, rule IDs, policy version, and review date. | Required for an accepted record. |
| `lifecycle` | Editorial development status with reason, confidence, sources, and history. | `unknown` means not reviewed or not enough evidence. `discontinuedAt` may be null. |
| `compatibility` | Edition direction and game versions supported by the software. | Missing and unknown do not mean unsupported. Each assertion cites source IDs. |
| `relationships` | Typed links to a software ID or external canonical project URL. | Do not infer from repository fork graphs alone. |
| `sources` | Provenance for factual claims. `checkedAt` is an ISO calendar date. | A dead source remains useful provenance. |
| `addedAt`, `lastReviewedAt` | Date when the curated record was added and last checked by a reviewer. | Metrics collection never updates these fields. |

An absent optional field means it has not been collected. `null` means the
schema allows a value but it is currently unknown. `unknown` is a meaningful
taxonomy state. An empty array means nothing is recorded in that list. Zero and
false mean a source verified zero or false. `not-applicable` is different from
unknown.

## Observations and derived values

Every metric observation includes a value, status, observation timestamp,
source, scope, and method. A failed collection preserves the prior valid value
and its timestamp. `repoPushedAt` is not a meaningful-activity decision.
`githubStars.watchers_count` is not a subscriber count. GitHub release asset
downloads do not represent unique people or all project downloads.

Scores are derived values, not curated facts. They record profile, methodology
version, as-of date, coverage, eligibility, reason, and component breakdown.
The formulas and caveats are in `scoring/`.
