# Quarterly registry audit

## Inputs

Current registry manifest and records, latest validated metric snapshot,
scoring profile, prior quarter notes, CI summaries, and the current quarter
tracking issue if one exists.

## Steps

1. Read root `AGENTS.md`, the policies index, scoring docs, storage policy, and
   security policy.
2. Check taxonomy coverage, watchlist and variant size, duplicate families,
   stable IDs, and unresolved candidates.
3. Inspect lifecycle evidence, revivals, stale sources, missing metrics, and
   review queue. Automation signals are candidates only.
4. Recompute scores from the same snapshot and versioned profile. Compare
   cohorts and data coverage. Do not alter weights to move a project.
5. Review dependency, license, workflow permission, asset, build, and published
   size summaries.
6. Propose changes with evidence, impact, migration, tests, and a version bump
   where appropriate. Separate policy and scoring proposals.

## Output and permissions

Use the report template in `templates/research-report.md`, with sections for
coverage, metrics, fairness, security, size, decisions, and unresolved cases.
No project quota applies. Do not edit methodology or policy without a separate
maintainer-approved change. Do not close the issue or merge a pull request.
