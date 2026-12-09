# ADR 0002: Separate licenses for original project materials

**Status:** Accepted by the repository owner on 2026-12-09.

## Context

The repository contains software, a curated dataset, authored documentation,
and third-party dependencies. One license would not describe the different
rights and reuse expectations for each type of material.

## Decision

- Apply MIT to original source code.
- Apply CC0 1.0 Universal to original curated data and its factual selection
  and arrangement.
- Apply CC BY 4.0 to original project prose, policies, and documentation.
- Exclude third-party expressive text, images, icons, fonts, software, names,
  trademarks, and linked content from these grants.
- Keep OreUI's MPL-2.0 notice with the generated website and exclude its
  bundled Minecraft fonts whose license is unknown.

The repository owner confirmed both the proposed license set and the right to
make the grants for original project materials. The full scope and reuse notes
are in [DATA_LICENSE.md](../../DATA_LICENSE.md).

## Consequences

The site and repository identify separate code, data, and documentation
licenses. Curated project descriptions must not copy third-party expressive
text. Future contributions must include compatible rights or retain their own
license notices. This record is not a legal opinion about third-party material.
