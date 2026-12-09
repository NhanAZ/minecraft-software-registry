# Metric definitions

| Metric | Meaning and collection limit |
|---|---|
| GitHub stars | Public repository stars at observation time. A popularity signal only. |
| GitHub forks | Public fork count. It can include low-value copies and is not quality. |
| GitHub subscribers | Repository watchers/subscriptions where the API exposes them. Do not substitute GitHub `watchers_count`, which aliases stars. |
| Repository creation | Repository creation timestamp. It is not a verified project start. |
| Repository push | Latest repository push timestamp. A limited observation that does not imply meaningful work. Not used by the Basic Score. |
| Latest release | Most recent GitHub release for the selected primary repository. A missing release is not a zero release score. |
| Repository age | Days since the GitHub primary repository was created. It is not software age and is shown only as a raw observation. |
| Project age | Derived only from an editorially verified `projectStart` with day precision. Year or month precision is not promoted to an invented date. It is not in the current score. |
| Activity recency | Latest named, non-bot commit on the primary repository's default branch. This is a reproducible activity proxy, not a lifecycle verdict. |
| Recent commits | Named non-bot commits observed on the default branch in the previous 90 days. Oversized histories are marked as lower bounds and excluded from comparable activity ranks. |
| Recent contributors | Distinct named human authors in the scanned 90-day default-branch commit history. Anonymous authors are omitted. |
| Release downloads | Sum of asset download counts on the latest published GitHub release only. Package registries, mirrors, and older releases are not included. |

Every observation has value, status, `observedAt`, source, scope, and method.
Failures preserve the last valid value and timestamp. Per-source TTL is in
`profiles/basic-v2.json`. A `missing`, `error`, `incomplete`, or stale value has no score
contribution.
