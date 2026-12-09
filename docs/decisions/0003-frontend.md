# ADR 0003. Static registry frontend

## Context

The clean-slate frontend needs a cohesive visual system, accessible discovery,
and reproducible browser checks. The registry publishes static HTML and JSON
to GitHub Pages at a root or project URL. Its underlying data, governance,
and scoring have their own maintenance lifecycle.

## Decision

Keep Astro static output and TypeScript. Use one Astro component system with
native HTML controls, local CSS tokens, and short browser scripts.
Use Playwright and axe to test the generated root and project-site artifacts.

Next.js static export supports build-time routes and is a viable alternative.
Astro already owns the generated routes, base paths, and publish artifact
and ships browser JavaScript only for interactive features. Native controls
cover this site's interactions and keep runtime React, theme packages, and
animation dependencies out of the bundle. System fonts respect the existing
asset budget and licensing constraints.

Astro 7.4.14 works with the existing Node 24.19.0 and pnpm 11.25.0 pins.
TypeScript stays at 6.0.3 because the pinned Astro checker and ESLint parser
declare TypeScript 6 support. Playwright 1.65.2 requires Node 20 or later.

## Consequences

The Pages publication contract and current package manager stay in place.
`pnpm smoke` prepares both artifacts for `pnpm test:browser`.
The previous frontend's MPL notice keeps its public URL.

- [Astro GitHub Pages guide](https://docs.astro.build/en/guides/deploy/github/)
- [Next.js static exports](https://nextjs.org/docs/app/guides/static-exports)
- [Playwright installation](https://playwright.dev/docs/intro)
