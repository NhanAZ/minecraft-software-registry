# Fork policy

Policy version 0.1.0. Evaluate each downstream project on its own evidence.

| Rule | Check and examples |
|---|---|
| FRK-001 Meaningful difference | Pass when at least one sourced change helps users, such as compatibility, a feature, supported hardware, or ongoing maintenance after upstream stopped. Fail when no difference is claimed. Insufficient when the claim has no supporting source. |
| FRK-002 Cosmetic changes | Pass when differences change useful behavior. Fail independent status for only a new name, logo, README, default, sync, or trivial patch. Insufficient when the code or user impact cannot be checked. A sourced narrow benefit may qualify as `variant`. |
| FRK-003 Identity and usability | Pass independent status when the downstream has clear identity, usage path, and evidence of its key differences. Fail when it is only a mirror. Insufficient cases belong in watchlist or request changes. |
| FRK-004 Lineage | Pass when direct upstreams and relationship types are sourced. Fail when technical fork, successor, and dependency are conflated. Insufficient lineage stays unlinked. |
| FRK-005 Family graph | Pass when curated inheritance links are acyclic and variants are grouped. Fail on an inheritance cycle. Insufficient family evidence is omitted. Dependency cycles are tracked separately. |
| FRK-006 Independent lifecycle and score | Pass when each fork uses its own observations. Fail when upstream commits, age, popularity, release, or status are inherited. If a reliable project-specific observation is unavailable, record it as unknown. |

One well-supported difference can be enough. Popularity and line count do not
replace evidence of user value.
