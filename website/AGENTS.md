# Website agent instructions

The website is a static presentation of the repository dataset. Keep it read-only.
Use build-time data and avoid runtime services, accounts, analytics, and GitHub API calls.

Read [the functional specification](../FUNCTIONAL-SPEC.md),
[the design](../DESIGN.md), [frontend](../docs/frontend.md),
[accessibility](../docs/accessibility.md), [performance](../docs/performance.md),
and [security](../policies/security.md) before changing public pages.

Use Astro components, semantic HTML, and the shared CSS tokens. Use base-aware
local URLs, validated HTTPS destinations, escaped source text, and explicit
unknown states. Core content and navigation must work without JavaScript.

Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`,
`pnpm check:size`, `pnpm smoke`, and `pnpm test:browser` after a meaningful
frontend change. Local builds and browser checks verify the artifact.
