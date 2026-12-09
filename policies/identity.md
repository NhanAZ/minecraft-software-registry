# Identity policy

Policy version 0.1.0.

| Rule | Check and examples |
|---|---|
| IDN-001 Stable ID | Pass by retaining an ID through a continuous rename, rebrand, transfer, or move and recording aliases or events. Fail by changing the ID for a rename. Insufficient continuity evidence needs review. |
| IDN-002 Successor identity | Pass when a distinct successor has evidence and a typed relationship. Fail when a mirror, split module, or rename is duplicated. Insufficient evidence does not create a second record. |
| IDN-003 Unavailable source | Pass by checking for relocation or access change before a removal or lifecycle conclusion. Fail by treating one 404, private repo, or archive flag as proof of death. Insufficient evidence becomes `unknown` and a review candidate. |

IDs are lowercase ASCII kebab case and are never reused. Normalize host case,
default ports, and trailing slashes for identity comparison. Preserve
meaningful paths and query parameters when they identify a project.
