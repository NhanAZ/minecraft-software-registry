# ADR 0001: Static, data-first registry

**Status:** Accepted as an implementation default. Owner approval is still
needed for public hosting and legal terms.

## Context

The registry must remain readable, machine-accessible, inexpensive to operate,
and maintainable without a backend. Curated editorial data must remain separate
from observations. A project-site base path is not known.

## Decision

Use Astro static output with TypeScript strict checks, pnpm, JSON Schema
Draft 2020-12, Ajv, a Node collector, and GitHub Actions. Publish JSON and HTML
from the same validated snapshot. Keep scores deterministic and versioned.
Use OreUI Web Components with package fonts stripped because OreUI reports the
Minecraft font license as unknown. Infer site path at build time, with optional
owner configuration for a custom domain.

## Consequences

The browser needs no secret or server. Searches use static indexes. Workflow
state can be lost after artifact retention and Pages publication loss. No
unlicensed font is included. Licensing for original code, data, and prose
remains unresolved and must be chosen by the owner before public release.
