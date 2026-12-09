# Catalog expansion implementation report

Date: 2026-12-09

## Delivered

- Expanded the source dataset from the original 15-record seed to 45 unique
  records: 20 Bedrock-primary, 21 Java-primary, and four multi-edition.
- The server-software category contains 19 Bedrock-primary records, 13
  Java-primary records, and one multi-edition record. Two projects in the full
  catalog are marked `watchlist` while a complete runnable-server path remains
  unverified in their official sources.
- Used the Bedrock Wiki Active Software list supplied by the maintainer as a
  discovery checklist. It is not treated as a governing policy or evidence
  source for individual factual claims. Each accepted factual claim links to
  an official project repository, documentation page, release page, or
  publisher source.
- Added official Bedrock and Java server downloads without GitHub repositories.
  Repository collection and `basic-v1` scoring now handle missing GitHub
  repositories as not applicable.
- Rotated the daily GitHub observation batch across 42 GitHub-primary records
  within the existing 60-request budget.
- Preserved unknown lifecycle and compatibility values rather than inferring
  them from discovery lists or repository activity.
- Kept the OreUI-based interface and verified the generated stylesheet and
  module URLs under both the root and project Pages base paths. The bundled
  fonts remain excluded because the package does not provide a clear license
  grant for redistribution.

## Assumptions and limitations

- “Bedrock-primary” describes the record's primary edition, not an endorsement
  or a claim that the record is a mature or complete implementation.
- The category counts include watchlist candidates. Magma-Neo's official README
  says installation guidance will follow when a ready release exists. Vedrock
  is described as early development and its README documents developer setup,
  but not a complete server launch path. Both availability values remain
  `unknown`.
- Three records have no GitHub primary repository: Bedrock Dedicated Server,
  Mojang's Java server, and Spigot. GitHub-derived metrics are not applicable
  for these records.
- The local metrics snapshot has never completed a successful live collection.
  The score calculation therefore reports 42 records as insufficient-data and
  three as not-applicable; it produces no ranks. No popularity values or score
  results were invented.
- The quarterly Issue dry run cannot resolve a repository from this local
  checkout. GitHub configuration and successful remote workflow execution are
  checked after the push.

## Validation evidence

All commands below were run on 2026-12-09 after the final data and code edits.

| Check | Result |
|---|---|
| `pnpm validate:data` | Pass: 45 records, four taxonomies, manifest, provenance, relationships, and 17 editorial examples |
| `pnpm test` | Pass: 20 tests, 0 failures |
| `pnpm lint` | Pass |
| `pnpm typecheck` | Pass: TypeScript and 50 Astro files, 0 errors, 0 warnings, 0 hints |
| `pnpm sync -- --dry-run` | Pass: no network or file write; 42 GitHub repositories, at most 60 requests, 45 records |
| `pnpm score -- --as-of 2026-12-09` | Pass: 45 records; 0 ranked, 0 provisional, 42 insufficient-data, 3 not-applicable |
| `pnpm quarterly:dry-run` | Pass: no network or Issue write; local repository is not configured |
| `pnpm audit` | Pass: no known vulnerabilities found |
| `pnpm build` | Pass: 55 static pages generated, including 45 software detail pages |
| `pnpm check:size` | Pass: 1,152,788 bytes across 127 files; JavaScript gzip 8,132 bytes; CSS gzip 16,819 bytes |
| `pnpm smoke` | Pass: root and `/registry-smoke` base-path builds |
| `git diff --check` | Pass |

OreUI preparation reports a 120,352-byte stylesheet and 15 SVG icons. The
production output is checked separately for total size and prohibited font or
binary assets.

The live metrics collector was not run from the local machine. The publish
workflow performs bounded public GitHub API collection when triggered from the
default branch and retains the resulting state snapshot as an Actions artifact.

## Deployment verification

- Commit `60db948` was pushed to `main` on 2026-12-09.
- GitHub Actions run [48245039093](https://github.com/NhanAZ/minecraft-software-registry/actions/runs/48245039093)
  completed successfully. Both the bounded build/collection job and Pages
  deployment job passed.
- The public homepage returned HTTP 200 and displayed 45 sourced project
  records. The public `/api/v1/index.json` returned 45 records.
- The deployed OreUI stylesheet returned HTTP 200 at the project Pages base
  path, was 117,905 bytes, and contained the expected `ore-navbar` styles.
- A live browser check showed the 45-record homepage with its styled OreUI
  navigation, catalog cards, and statistics. This confirms the earlier
  screenshot's three-record page was an older deployment.
- GitHub reported a Node.js 20 deprecation annotation for the nested
  `actions/upload-artifact` used by `actions/upload-pages-artifact`. The Pages
  build and deployment still succeeded; see [MAINTENANCE.md](../MAINTENANCE.md).

## Related decision

See [Decision 0004: Expand the software catalog](decisions/0004-catalog-expansion.md)
for the policy choices and record counts.
