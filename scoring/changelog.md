# Scoring changelog

## 2.1.0 - 2026-12-09

- Removed repository creation age from the score because repository age is not
  project age and repositories can move or be recreated.
- Set a 50% minimum coverage for provisional scores and a three-record minimum
  for category and edition cohort ranks.
- Added observed GitHub popularity, recent development, release downloads, and
  snapshot-based trending leaderboards.
- Changed weights to 35/15/25/10/15 for commit recency, release recency, stars,
  forks, and 90-day commits. These are transparent design weights, not
  ecosystem-calibrated weights.
- Archived the strict v1 endpoint as a deprecation notice without score data.

## 1.0.0 - 2026-12-09

- Defined the basic-v1 profile and its initial proposed weights, transforms,
  freshness windows, and eligibility rules.
- No historical scores or calibration data exist. These weights are not
  calibrated against production coverage.
