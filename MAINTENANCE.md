# Maintenance and recovery

The repository has a daily observation and Pages workflow and a daily
quarterly-Issue catch-up workflow. They do not require AI credentials. GitHub
may delay schedules or disable them after a long period without repository
activity. The site displays the age of its last successful snapshot.

## One-time setup

1. Decide whether to make the private repository public and whether to keep the working title.
2. Verify the license grants and third-party exclusions in [`DATA_LICENSE.md`](DATA_LICENSE.md) before adding or replacing source material.
3. Enable Actions. When ready to publish the site, enable GitHub Pages with GitHub Actions as the source and set the repository variable `PAGES_ENABLED` to `true`.
4. Allow the workflow to read repository contents. The publish deploy job receives Pages write and OIDC permissions only when enabled. Allow Issues write only for the quarterly workflow.
5. If needed, set repository variables `SITE_URL` and `BASE_PATH`. A project Pages site uses `/<repo>`. A `<owner>.github.io` site uses `/`.
6. Run the publish workflow once with `publish` mode and inspect its summary, output size, and deployed Pages URL.
7. Run the quarterly workflow once and confirm that one marker issue exists for the current UTC quarter.
8. Consider branch protection and required CI checks. These settings are not configured by this repository.

## Snapshot and workflow recovery

The latest snapshot is published as `api/v1/metrics-state.json`. A successful
publish also retains an Actions state artifact for 30 days. The workflow checks
the official Pages origin and artifact provenance, schema, checksum, and size
before using old state. A checksum detects accidental corruption. It is not a
signature or independent trust proof.

If both sources are missing, the collector bootstraps with missing metric
values. It does not invent historical points. If validation fails, the deploy
job stops and the previous Pages deployment remains in place. Inspect the
Actions summary and restore a trusted snapshot if needed. Do not download state
from a user-supplied URL.

If a schedule stops, re-enable the workflow in Actions, check that the default
branch still contains the workflow file, and use `workflow_dispatch`. A failed
API request should preserve the prior valid observation and timestamp. Review
rate-limit headers and avoid raising concurrency or rotating tokens to evade
limits.

## Rollback

GitHub Pages keeps deployment history in Actions. Identify the last known-good
trusted deployment and redeploy its source commit through the publish workflow
after confirming that it contains no compromised change. Restore only a
validated state snapshot. Do not rewrite default-branch history or force-push a
state branch. For a source rollback, open a reviewed revert pull request and
run CI before publishing.

## Regular review

- Review security and dependency alerts, license notices, and Action pins.
- Check `dist` size and API budgets in workflow summaries.
- Review candidate items and quarterly audit checklists. Candidates do not
  change editorial records automatically.
- Confirm Pages, Actions schedules, repository permissions, and custom domain
  configuration after repository transfers or renames.
