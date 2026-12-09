# Resolve duplicate identities

## Inputs

Candidate IDs, aliases, official project URLs, repository IDs, transfers,
renames, and lineage evidence.

## Steps

1. Read identity, fork, and archive policies.
2. Compare canonical project identity, not just names or repo paths.
3. Check official redirects, owner statements, release continuity, repository
   IDs, and successor evidence.
4. Retain the stable ID for a continuous project and add alias/history events.
5. For distinct projects, preserve separate records and add a sourced typed
   relationship. For a confirmed duplicate, prepare a maintainer-reviewed
   merge and redirect.

## Output and permissions

Report evidence, proposed canonical record, aliases, redirects, affected URLs,
confidence, and unresolved continuity questions. Never delete or change IDs
automatically.
