# Security

The registry is a static, read-only site. It has no account system, visitor
analytics, API tokens in browser code, or submission endpoint.

Report vulnerabilities through GitHub private vulnerability reporting if it is
enabled for the repository. Otherwise, contact the repository owner through a
private channel. Do not open a public issue containing a secret or an exploit
that affects users.

CI for pull requests uses read-only permissions and no secrets. Research agents
must not execute software binaries or code from listed projects. See
[security policy](policies/security.md) and [workflow policy](policies/automation.md).
