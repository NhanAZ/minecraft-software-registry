# Troubleshooting

| Symptom | Check |
|---|---|
| Frozen install fails | Confirm Node 24.19+ and pnpm 11.25.0, then compare the lockfile to `package.json`. Do not remove the lockfile to silence an error. |
| Data validation fails | Read the JSON pointer in the error, verify source IDs and policy IDs, then run `pnpm validate:data` again. |
| Scores are unranked | Inspect coverage, freshness, listing level, lifecycle, and profile. Missing or stale inputs are never changed to zero. |
| No previous metrics exist | The first build has no fabricated history. Run a trusted collection or build with explicit missing metrics. |
| Font or binary output check fails | Inspect the files reported by `pnpm check:size`. Build output uses system fonts and excludes bundled project binaries. |
| GitHub Pages project site appears unstyled or its routes return 404 | Check `build.basePath` in the published manifest. An unset or empty `BASE_PATH` must infer `/<repository>` for a project site. Confirm CSS and JavaScript URLs in the homepage start with that path and exist in the Pages artifact. |
| Links break on project pages | Set the correct `BASE_PATH`, build, and run `pnpm smoke`. Project sites need `/<repo>`; user sites use `/`. |
| Pages deploy fails | Check Actions permissions, Pages source, environment protection, artifact size, and the deployment job summary. |
| Daily schedule stopped | GitHub may disable scheduled workflows after a long inactive period. Re-enable it in Actions and run `publish` manually. |
| Snapshot checksum or schema fails | Reject the state and keep the prior published site. Bootstrap only with missing metrics or restore a trusted known-good state. |

See [MAINTENANCE.md](../MAINTENANCE.md) for recovery and rollback steps.
