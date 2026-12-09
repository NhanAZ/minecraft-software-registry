# Lifecycle policy

Policy version 0.1.0. Status is an editorial conclusion, not a metric.

| Rule | Check and examples |
|---|---|
| LIF-001 Multiple signals | Pass when the reviewer checks official activity, support scope, relocation, and current project evidence. Fail when an old commit, low stars, one 404, or repo archive alone means discontinued. Insufficient sources leave status unknown. |
| LIF-002 Presumed abandoned | Pass only after the longer category threshold and two independent additional signals. Fail when two endpoints describe the same underlying inactivity or when the time threshold is missing. Insufficient evidence stays dormant or unknown. |
| LIF-003 Fork independence | Pass when upstream and downstream have distinct lifecycle reviews. Fail when upstream inactivity determines fork status. Insufficient fork-specific evidence stays unknown. |
| LIF-004 Automation boundary | Pass when automation creates candidates from observations. Fail when a workflow edits canonical status directly. Insufficient data never triggers a status change. |
| LIF-005 Transition record | Pass with reason, confidence, source IDs, review date, and event history. Fail when last push is substituted for a discontinuation date. Unknown dates remain null. |
| LIF-006 Separate dimensions | Pass when lifecycle, availability, repository state, compatibility, and maturity remain separate. Fail when archived means discontinued or unavailable means abandoned. Insufficient dimensions remain unknown. |

Statuses are active, maintained, on-hold, dormant, presumed-abandoned,
discontinued, and unknown. Dormant review thresholds are 180 days for server,
proxy, bridge, loader, and protocol library projects, and 365 days for slower
categories. Presumed-abandoned review thresholds are 365 and 730 days
respectively. These thresholds trigger review. They never auto-change status.

Meaningful activity may include feature work, fixes, compatibility updates,
substantive releases, or maintenance work. Bot commits, cosmetic edits, new
stars, and user issues alone do not qualify. A collector may report push time as
a limited proxy, but that proxy is not a lifecycle verdict.
