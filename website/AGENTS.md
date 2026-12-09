# Website agent instructions

The website is a static presentation of the repository dataset. Do not add a
server, login, analytics, write API, AI service, or runtime GitHub API call.

Read `../docs/frontend.md`, `../docs/design-system.md`,
`../docs/accessibility.md`, `../docs/performance.md`, and `../policies/security.md`
before changing routes or user-facing data rendering.

Use Astro pages and native HTML first. OreUI components are imported only where
used. `prepare-oreui.mjs` removes OreUI's bundled Minecraft fonts before
publication. Keep source text escaped, use base-aware internal links, label
unknown values, and ensure every visible control works without a backend.

Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm check:size`,
and `pnpm smoke` after a meaningful frontend change. Do not claim that a live
Pages deployment was tested from a local build.
