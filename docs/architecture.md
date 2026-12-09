# Architecture

The project stores curated facts in JSON, validates them against JSON Schema
Draft 2020-12, observes a bounded set of public metrics, calculates versioned
scores, and builds a static Astro site. No browser request is required to
retrieve metrics or project records.

```mermaid
flowchart LR
  C[Curated JSON and policies] --> V[Schema and integrity checks]
  API[Official public APIs] --> O[Validated observation snapshot]
  O --> V
  V --> S[Deterministic score and exports]
  S --> A[Astro static output]
  A --> P[GitHub Pages]
  R[Agent research and PR] --> H[Maintainer review]
  H --> C
```

`data/software/` is the editorial source of truth. `.state/` and `.generated/`
are disposable runtime state. The published metrics endpoint is the latest
observation snapshot and is not an alternate curated database. Build scripts
can bootstrap with explicit missing observations when no snapshot exists.

Astro uses `BASE_PATH` and `SITE_URL` when provided. The default Actions build
infers a root or repository path from GitHub context. The same config supports
local root builds, project sites, and an owner-configured custom domain.

GitHub Pages is configured to publish through Actions, and the public site has
been deployed. Repository settings are external state, so verify Pages and
workflow permissions again after a repository transfer or recreation.
