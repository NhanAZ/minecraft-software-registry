# Decision 0004: Expand the software catalog

Date: 2026-12-09

## Decision

Expand the initial 15-record seed to 45 unique software records. The catalog
now includes 20 Bedrock-primary records, 21 Java-primary records, and four
multi-edition records. Of the server-software category, 19 records are
Bedrock-primary, 13 are Java-primary, and one is multi-edition. The Bedrock
Wiki's Active Software names are represented; two records in the whole catalog
are watchlist candidates because their official sources do not establish a
complete runnable-server path.

Use the Bedrock Wiki page supplied by the maintainer as a discovery index.
Evaluate each candidate under this repository's inclusion, evidence, identity,
classification, and fork policies. The Wiki's own age, activity, and popularity
thresholds are not adopted as registry requirements.

Represent official server downloads without public GitHub repositories as
normal records. A missing GitHub repository means GitHub metrics and the
`basic-v1` score are not applicable. It does not remove the software from the
catalog or imply a score of zero.

## Assumptions and implementation choices

- Official project repositories, documentation, release pages, and publisher
  download pages are primary sources for factual claims.
- The active Bedrock list is a discovery aid rather than a lifecycle decision.
  Lifecycle remains `unknown` unless a project source establishes a stronger
  conclusion. SpongeVanilla is marked discontinued because its official
  repository is archived and its maintainers call it obsolete.
- A project with both Java and Bedrock support uses `multi-edition` as its
  primary edition when its concrete editions include both. The integrity
  validator allows this grouping while still requiring more than one concrete
  edition.
- Forks remain separate records only where the project has its own identity,
  runnable path, and documented differences. Known upstreams are linked using
  source-backed relationships.
- The GitHub API budget remains capped at 60 requests per run. The collector
  rotates batches of at most 30 primary repositories by UTC date to avoid
  permanently skipping entries beyond the first batch.

## Limitations and unresolved research

- Forty-five records broaden the initial catalog but do not claim exhaustive
  coverage of Java, Bedrock, historical, or niche software.
- The category totals include watchlist entries. Magma-Neo and Vedrock remain
  watchlist until their current official sources establish a complete runnable
  server path; their availability stays `unknown`.
- Several optional fields remain unknown, including maturity, lifecycle,
  compatibility matrices, exact start dates, and license expressions where
  primary sources did not establish them.
- Bedrock Wiki candidates may be renamed, relocated, discontinued, or duplicated
  across projects. The registry records source-backed identities individually
  and does not import the Wiki's lifecycle labels.
- Three records do not have a GitHub primary repository: the official Bedrock
  server, the official Java server, and Spigot. Their GitHub-derived metrics are
  not applicable.

## Verification

All newly added production records cite official project repositories,
documentation, releases, or publisher pages checked on 2026-12-09. Validation,
tests, lint, typecheck, build, size, and browser smoke results are recorded in
[the implementation report](../implementation-report.md).
