# Editorial review policy

Policy version 0.1.0.

| Rule | Check and examples |
|---|---|
| REV-001 Human decision | Pass when an agent provides a recommendation for a maintainer. Fail when automation accepts, rejects, merges, or deletes an editorial record. Insufficient information is escalated. |
| REV-002 Independent evidence | Pass when review checks the relevant policy against source material. Fail when a PR's own policy change is used to approve itself. Insufficient evidence requests changes or marks uncertain. |
| REV-003 Fairness | Pass when the same criteria apply to small, popular, commercial, open, and forked projects. Fail when popularity is the inclusion gate. Insufficient evidence is not a negative conclusion. |
| REV-004 Output | Pass with rule IDs, sources, missing data, confidence, and alternatives. Fail if recommendation is unsupported. Unresolved cases remain explicitly uncertain. |

Valid recommendations are accept-independent, accept-variant, accept-watchlist,
accept-historical, request-changes, reject, and escalate. Reports require
`requiresHumanReview: true`.
