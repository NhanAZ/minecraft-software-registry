# Decision 0003: Expand the source-backed catalog seed

Date: 2026-12-09

## Decision

Set the first useful public catalog seed to 15 software records. Keep one
canonical JSON record per project, with official repository or documentation
sources for the claims used to identify, classify, and link each entry.

The selected entries represent Java and Bedrock server software, proxies,
protocol tooling, mod loaders, and server extensions. The seed includes
Paper-based variants and a preserved archived project so the initial directory
shows both differentiated lineage and historical software.

## Assumptions

- Public project repositories and official documentation are suitable sources
  for factual descriptions when they directly support the record claims.
- A public repository is enough to establish source availability, but not an
  open-source license. BungeeCord is marked `source-available` because the
  checked repository says its code is available but does not publish a verified
  license claim in the reviewed source.
- Categories and editions are assigned from the project's stated function and
  platform support. A category may contain multiple records while the registry
  still counts each stable software ID once.
- Purpur and Folia are useful `variant` entries because their official sources
  describe user-visible differences from Paper. Their lifecycle remains
  independent of Paper's lifecycle.
- PocketMine-MP's primary repository is archived and contains an end-of-support
  announcement. The record preserves these as repository facts while leaving
  its editorial lifecycle status unknown pending a separate lifecycle review.
- Lifecycle status and maturity remain `unknown` for all newly added projects
  until a separate review applies the lifecycle policy. The presence of releases
  or repository activity alone does not set those fields.

## Limitations and unresolved review

- The catalog is not exhaustive. Fifteen entries are a starter directory, not a
  complete list of Minecraft software.
- Compatibility is intentionally omitted when this research pass did not verify
  a durable, source-backed support matrix. Check the linked project sources for
  current version support.
- Activity metrics are separate generated observations and do not validate
  project quality, maintenance status, or compatibility.
- Detailed lifecycle review, project start dates, release dates, and complete
  platform support remain to be researched where useful.
- Third-party software names and factual record data are separate from the
  registry's original data license. The linked projects retain their own
  licenses and terms.

## Source review

All new repository and documentation links were checked on 2026-12-09. Each
record stores the specific factual claims used during this seed pass and keeps
unsourced optional fields empty or unknown.
