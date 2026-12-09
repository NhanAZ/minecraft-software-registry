# Metric definitions

| Metric | Meaning and collection limit |
|---|---|
| GitHub stars | Public repository stars at observation time. A popularity signal only. |
| GitHub forks | Public fork count. It can include low-value copies and is not quality. |
| GitHub subscribers | Repository watchers/subscriptions where the API exposes them. Do not substitute GitHub `watchers_count`, which aliases stars. |
| Repository creation | Repository creation timestamp. It is not a verified project start. |
| Repository push | Latest repository push timestamp. A limited proxy that does not imply meaningful work. Not used by the basic score. |
| Latest release | Most recent GitHub release for the selected primary repository. A missing release is not a zero release score. |
| Project age | Derived from an editorially verified `projectStart` with precision `day`. Year or month precision is not promoted to an invented date. |
| Activity recency | A future adapter may provide a qualifying, project-specific event. Until one exists, the component is missing. |

Every observation has value, status, `observedAt`, source, scope, and method.
Failures preserve the last valid value and timestamp. Per-source TTL is in
`profiles/basic-v1.json`. A `missing`, `error`, or stale value has no score
contribution.
