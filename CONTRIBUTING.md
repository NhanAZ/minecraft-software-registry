# Contributing

Open an issue for a possible project, correction, duplicate, or policy question.
Use a pull request for reviewed data and code changes. A maintainer makes final
editorial decisions.

## Software records

1. Read [inclusion](policies/inclusion.md), [forks](policies/forks.md),
   [identity](policies/identity.md), [classification](policies/classification.md),
   and [evidence](policies/evidence.md).
2. Check stable IDs, aliases, repositories, and relationships for duplicates.
3. Add only source-backed claims to `data/software/<stable-id>.json`. Keep
   unknown values unknown and add source IDs to claims and relationships.
4. Run `pnpm validate:data`, `pnpm test`, `pnpm typecheck`, and `pnpm build`.
5. Explain uncertainties and link each source in the pull request.

Do not submit binaries, full third-party documentation, raw API payloads,
personal data, or copyrighted logos without permission. Do not edit generated
files to change canonical records. Do not merge your own pull request.

## Code and governance changes

Policy, scoring, dependency, workflow, license, and security changes need a
separate explanation and maintainer review. Do not change policy as part of a
software addition to make that addition pass. CI results do not replace
editorial review.
