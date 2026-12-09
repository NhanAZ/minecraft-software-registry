# Minecraft Software Registry design

The registry is a public software index. Home pairs search with a census of the actual dataset. Explore puts its filters above full-width ruled results. Record pages use a separate margin for classification and keep lifecycle claims beside their evidence. A single grid ties together search, records, comparisons, and sources.

## Structural exploration

| Concept | Home | Explore | Record |
| --- | --- | --- | --- |
| Public index | Search and a compact dataset census | Full-width results beneath filters | Evidence stream with a metadata margin |
| Facet atlas | Editions, categories, and families grouped as an index | Permanent taxonomy rail beside the results | Single-column reading page with section links |
| Search and inspect | Search with immediate suggestions | Results beside an inspection pane | A separate URL for the full record |
| Evidence register | Chronological list of evidence reviews | Date-first history with record filters | Lifecycle and sources lead the record |

The public index gives search and comparison room at every viewport and retains a straightforward reading order on a narrow screen. The atlas serves taxonomy-led browsing but takes width from results. An inspection pane suits sequential desktop browsing and adds a second focus and history surface. The evidence register suits historical research, which Archive and individual records already support.

## Theme tokens

| Role | Light | Dark |
| --- | --- | --- |
| Canvas | `#F9FAF8` | `#14191D` |
| Primary text | `#1C2420` | `#EAF0EE` |
| Secondary text | `#505C54` | `#B5C2C2` |
| Muted and placeholder | `#616D65` | `#9EADAF` |
| Action and link | `#285A47` | `#A6D5C0` |
| On primary action | `#FAFCFB` | `#14241C` |
| Focus | `#235E9C` | `#97C9FF` |
| Supplementary rule | `#D8DFDA` | `#333D43` |
| Essential control border | `#7B887F` | `#71818A` |
| Hover surface | `#EEF2EF` | `#202A30` |
| Selected surface | `#E6EEE9` | `#233731` |
| Input surface | `#FFFFFF` | `#1A2227` |
| Error text | `#9F293D` | `#FF9EA9` |

Light mode uses a mineral paper canvas and olive-toned ink. Dark mode uses a blue-charcoal canvas, lighter mint actions, and a wider separation between page and input. Lifecycle states have explicit text. A rule and weight communicate navigation state alongside color. Use the supplementary rule where a border serves only as visual separation.

Use the system sans stack with tabular numerals for measurements. Reserve system monospace for code, endpoint paths, and identifiers. Target 48/52 px for the home title, 36/40 px for other titles, 22/28 px for sections, 16/25 px for body, 14/20 px for controls and tables, and 13/20 px for supporting notes. Reduce title sizes on narrow screens. Keep long prose to roughly 66 characters per line.

The shell uses a 1,200 px max width. Use 40 px desktop gutters, 24 px at medium widths, and 16 px at narrow widths. Use a 12-column grid from 960 px, eight columns from 640 px, and four below. Home uses seven columns for search, one for whitespace, and four for census. Detail uses eight for evidence, one for space, and three for metadata. Lists take the full width. Use 24 px desktop grid gaps and 16 or 12 px on smaller screens. Give sections 40 px of vertical separation on desktop and 32 px on mobile.

Controls use a small radius, a 44 px minimum target, and a 2 px focus outline with an offset. Use thin row rules and regular spacing. Align numeric values and allow names to wrap. Give tables a labeled, keyboard-focusable scroll region when they need more width. Let native links open in a new tab and keep browser history useful.

## Layout and behavior

- **Shell.** The full registry name links home. Primary links reach Explore, Archive, Rankings, and Compare. Reference links go in the footer. The masthead wraps at narrow widths. A labeled native selector offers System, Light, and Dark. A guarded inline script applies persisted preferences before first paint. CSS follows the operating system by default, including when JavaScript or storage is unavailable.
- **Home.** Lead with the product name and a concise description, then a labeled search form that goes to Explore. Census counts link to the matching edition or lifecycle filter. Show metrics freshness from the actual snapshot and provide a direct path to open data.
- **Explore.** Put the main filters near search and disclose secondary filters using native HTML. Keep result counts, sorting, and pagination near the data. Give the software name a real record link and retain edition, category, lifecycle, and observed stars. Preserve unknowns, zero, filter state, and the sort when clearing filters. Announce changes and give empty results a direct recovery action.
- **Software.** Begin with identity, description, and official, comparison, and JSON actions. Use the metadata margin for classification and license. Present lifecycle, compatibility, lineage, observations, score, and sources in a readable stream. On mobile the metadata follows the record identity in the document flow. Keep evidenced relationships and cited URLs usable when names and URLs wrap.
- **Archive and rankings.** Reuse the table and filtering language. Use distinct historical scopes. Keep five generated boards with readable measurement limits and independent pagination. Preserve board anchors.
- **Compare.** Provide labeled selectors for two to four distinct stable IDs. Put the selection in the URL. Read across a semantic matrix and link back to the underlying records. Give incomplete or invalid selections actionable feedback.
- **Reference and 404.** Use a narrow reading measure for scoring, open data, policy, and licensing. Links go to actual exports or source text. Direct people from a missing route to Explore or Home.

Use immediate focus, selection, disclosure, and results. A roughly 100 ms ease-out color transition can signal hover without delaying the operation. Respect reduced motion. The initial render carries meaning with JavaScript disabled. A transient state belongs only to an interaction with real pending work.

## Reference use

- Direction setting used Taste Skill and Hallmark for a content-led opening, and Variate to compare structural alternatives. [Taste Skill](https://github.com/Leonxlnx/taste-skill), [Hallmark](https://github.com/Nutlope/hallmark), [Variate](https://github.com/Nutlope/variate)
- System specification used UI UX Pro Max and Interface Design for consistent token roles and interaction states. Linear informed relative emphasis, Attio informed visible filtering, Geist informed typographic roles, and Raycast informed search access. [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), [Interface Design](https://github.com/Dammyjay93/interface-design), [Linear design refresh](https://linear.app/now/behind-the-latest-design-refresh), [Attio table views](https://attio.com/help/reference/managing-your-data/views/create-and-manage-table-views), [Geist typography](https://vercel.com/geist/typography), [Raycast Quicklinks](https://www.raycast.com/core-features/quicklinks)
- Review uses Impeccable for generic components and token drift, Emil Kowalski's guidance for purposeful motion, and Vercel's guidelines for focus, shareable state, and rendering. The external guidance was read as reference material. [Impeccable](https://github.com/pbakaus/impeccable), [Emil's skills](https://github.com/emilkowalski/skills), [Animations on the Web](https://animations.dev/), [Vercel agent skills](https://github.com/vercel-labs/agent-skills), [Web Interface Guidelines](https://vercel.com/design/guidelines)
