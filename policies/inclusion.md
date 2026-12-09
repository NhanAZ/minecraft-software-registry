# Inclusion policy

Policy version 0.1.0. Maintainers decide final listing levels. A popularity
metric never determines eligibility.

| Rule | Check and examples |
|---|---|
| INC-001 Scope | Pass when the software directly serves a reviewed Minecraft software category. Fail for a public game server, hosting provider, skin, or unrelated repo with a Minecraft keyword. Insufficient when the purpose is unclear. |
| INC-002 Verifiability | Pass when identity and purpose have a public official source, or a credible historical source for an unavailable project. Fail for a fabricated identity. Insufficient when only uncorroborated reposts exist. |
| INC-003 Usability | Pass when an actual release, documented build path, or verified historical use exists. Fail when a claimed usable project has no usable path and no archive rationale. Insufficient when a README describes only a plan. |
| INC-004 Neutrality | Pass for a small, closed-source, paid, or source-only project when other rules pass. Fail when stars or downloads are used as an admission threshold. Insufficient data is not a reason to fail. |
| INC-005 Integrity | Pass when no confirmed integrity concern exists. Fail for verified spam, impersonation, or confirmed malicious software in the default catalog. Suspicion or missing safety evidence requires review, not a malware label. |
| INC-006 Deduplication | Pass after checking stable IDs, aliases, canonical URLs, repository identity, and lineage. Fail for a known duplicate record. Insufficient identity evidence goes to review. |
| INC-007 Minimal burden | Pass with a concise source-backed record even if optional fields are unknown. Fail when a required record field or source is missing. Insufficient optional data can be added later. |

Listing level is independent of development status. `independent` gets a full
detail page. `variant` records a useful but narrow fork. `watchlist` records a
credible candidate whose usability or differentiation still needs evidence.
Do not publish `excluded` entries as software records. A historical project
may be `independent` and `discontinued`.
