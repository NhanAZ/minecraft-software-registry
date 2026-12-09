# Frontend

Astro produces pre-rendered HTML and static JSON. The first release uses native
HTML for search forms, filters, tables, pagination links, and details. A small
client script enhances search and filter behavior after hydration. The default
directory and record content remain readable without JavaScript.

Routes include home, explore, software detail, archive, rankings, open data,
about, and a static 404 page. Detail routes are generated from the manifest.
The archive and directory use the same records. A variant remains searchable
but is labeled. Rank pages explain unranked reasons and never call scores a
quality rating.

All internal links use Astro's base-aware URL helper. No page fetches GitHub or
another service at runtime. External project text is escaped by Astro. Allow
only HTTPS links from curated sources. User filters are query parameters and
never reach a server.

OreUI's actual Web Components provide shared navigation, cards, containers,
buttons, tags, text input, and tables. The package stylesheet is prepared
before build; font faces with unclear reuse terms are removed and replaced by
system font stacks. The site's dark theme overrides OreUI's public design
tokens, and the package's MPL notice is included in publication. See [design
system](design-system.md), the architecture decision, and [dependency
notes](dependencies.md).
