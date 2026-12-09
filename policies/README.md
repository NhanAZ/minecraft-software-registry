# Registry policies

Policy version 0.1.0. These policies govern additions, changes, lifecycle,
provenance, automation, storage, and security. They are the canonical rules.
Playbooks explain how to apply them and do not override them.

## Decision authority

CI enforces JSON shape, stable IDs, references, rule IDs, size limits, and
deterministic score math. Inclusion level, fork value, lifecycle, and evidence
quality require editorial review. CI does not make those decisions. A
maintainer approves software, policy, scoring, security, and removal changes.

## Policy index

- [Inclusion, INC](inclusion.md)
- [Forks, FRK](forks.md)
- [Identity, IDN](identity.md)
- [Classification, CLS](classification.md)
- [Lifecycle, LIF](lifecycle.md)
- [Archive and removal, ARC](archive.md)
- [Evidence, EVD](evidence.md)
- [Review, REV](review.md)
- [Automation, AUT](automation.md)
- [Storage, STO](storage.md)
- [Security, SEC](security.md)

An evidence-backed pass means a source supports the claim and the relevant
rule. A fail means available evidence contradicts the rule or required scope.
Insufficient evidence means the reviewer records `unknown`, requests changes,
or escalates. It does not mean fail by default.
