# Security policy

Policy version 0.1.0.

| Rule | Check and examples |
|---|---|
| SEC-001 Untrusted input | Pass when imported text is escaped, URLs are validated, and names cannot escape their intended path. Fail when raw external HTML is injected. |
| SEC-002 Network access | Pass when collectors use allowlisted GitHub API endpoints, HTTPS, bounded time and response size, and safe redirects. Fail when arbitrary record URLs are fetched by a privileged runner. |
| SEC-003 External projects | Pass when research never runs contributed binaries or code. Fail when a workflow executes a software record's build instructions. |
| SEC-004 Credentials | Pass when tokens are runner-only, least privilege, and absent from logs and artifacts. Fail when a token enters source or browser code. |
| SEC-005 Workflow boundary | Pass when fork PR CI has no secrets, write permissions, or deploy path. Fail for `pull_request_target` execution of untrusted code. |
| SEC-006 Assets and fonts | Pass when third-party licenses are reviewed, SVG is trusted or sanitized, and OreUI fonts with unknown license are excluded. Fail when those fonts or unknown assets are published. |

Security reports go through GitHub's private vulnerability reporting when it is
enabled, or to the repository owner through a private channel. Do not include
secrets or exploit payloads in public issues.
