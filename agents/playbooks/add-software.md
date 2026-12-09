# Add software

## Inputs

Candidate identity, official public sources, requested scope, and the current
manifest and policy version.

## Steps

1. Read inclusion, forks, identity, classification, evidence, and data
   dictionary docs.
2. Verify the project has a direct Minecraft software purpose and a public
   usage path or credible historical evidence.
3. Search names, aliases, repository identity, canonical URLs, and family
   relationships for duplicates.
4. Write only supported claims. Use source IDs, current checked dates, explicit
   date precision, and stable external links. Do not copy source prose.
5. Choose a level with rule IDs and rationale. Leave lifecycle unknown until
   it is reviewed.
6. Update the manifest and generated counts only when required by schema.
7. Run `pnpm validate:data`, `pnpm test`, `pnpm typecheck`, `pnpm build`, and
   `pnpm check:size`.

## Output and permissions

Prepare a data-only change with evidence links and unresolved questions. A
maintainer accepts the record. Do not run a candidate binary, merge, or change
policy to fit the candidate. Insufficient evidence means request changes or
watchlist if the purpose and identity are credible.
