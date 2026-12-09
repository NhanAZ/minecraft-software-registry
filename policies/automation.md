# Automation policy

Policy version 0.1.0.

| Rule | Check and examples |
|---|---|
| AUT-001 Trusted triggers | Pass when pull request workflows are read-only and publish runs only on trusted default-branch or manual events. Fail when privileged workflows execute fork code. |
| AUT-002 Least privilege | Pass when issue, Pages, and contents permissions are scoped to the job that needs them. Fail when a workflow grants broad write access. |
| AUT-003 Snapshot safety | Pass when snapshots are schema-validated, bounded, checksummed, and restored only from trusted Pages or workflow state. Fail when snapshot input can trigger code execution. |
| AUT-004 Editorial boundary | Pass when automation records metrics and review candidates. Fail when it rewrites curated statuses or commits generated daily metrics to the default branch. |
| AUT-005 Idempotency | Pass when quarter keys and snapshot dates deduplicate reruns. Fail when reruns duplicate issues or daily samples. |

Rate limits, failures, stale data, and unavailable GitHub permissions are
reported. Failed sources preserve last valid observations. Scheduled workflows
may be delayed or disabled by GitHub. Recovery is documented in
[MAINTENANCE.md](../MAINTENANCE.md).
