# Audit scoring

## Inputs

Versioned profile, methodology, validated observation snapshot, generated
score output, and test fixtures.

## Steps

1. Read scoring methodology, metrics, limitations, and anti-gaming docs.
2. Verify snapshot schema, checksum, freshness, and source scope.
3. Recompute all components from the same `asOf` date and compare outputs.
4. Inspect missingness, stale data, profile eligibility, ties, cohort sizes,
   forks, archived projects, and anomalies.
5. Test that missing data is not zero and no project inherits upstream metrics.
6. Propose formula changes with before and after effects, version bump,
   changelog, migration, and tests. Keep experimental profiles out of official
   rankings until approved.

## Output and permissions

Report reproducibility, coverage, fairness risks, and candidate formula
changes. Do not change weights solely to alter a rank. Do not use AI to assign
scores or edit curated lifecycle.
