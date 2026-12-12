# Minecraft Software Registry design

## Brief

The registry serves Minecraft Java and Bedrock server owners, software developers, maintainers, and researchers. Their main tasks are to find a project, compare its classifications and observed signals, inspect editorial claims with their evidence, and reuse the static exports. The site is a read-only reference, not a game client or a project promotion page. It must remain useful on narrow screens, with keyboard input, with JavaScript disabled, and in English or Vietnamese.

## Direction

Use shadcn/ui **Lyra** on the existing Radix component base, with shadcn's **Neutral** theme in Light, Dark, and System modes. The selected shadcn preset is [`buFyyjQ`](https://ui.shadcn.com/create?preset=buFyyjQ): `radix-lyra`, Neutral base and theme, JetBrains Mono, and square component geometry. The site has no chromatic brand accent. Interactive primary actions use the preset's neutral foreground/background pair; destructive feedback keeps its semantic error color.

Use [Arena's all-leaderboards page](https://arena.ai/leaderboard/all) as an inspiration for a grouped desktop sidebar, a compact global bar, and clearly bounded ranking panels. Sidebar groups use high-contrast section labels, a neutral rail to visually nest their links, and a separator between groups; the current destination uses the Neutral primary pair. Adapt those structural qualities to this registry: keep its real software records, filter behavior, table columns, stable board anchors, and static HTML. Ranking panels become a responsive board grid; the complete tables remain reachable in their own labeled scroll regions. Do not reuse Arena's brand, chart colors, data, icons, or exact composition. At small widths, a native `details` disclosure keeps the grouped navigation available without JavaScript.

The home page emphasizes search, the dataset census, categories, archive, and rankings. Explore and Archive keep filters above full-width directories. A software record keeps its evidence in the main column and classification/provenance beside it at wide widths. Reference pages use a reading measure and ruled indexes. Avoid decorative metrics, game-like status colors, blank hero space, nested cards, and content that is not backed by the dataset. Keep the existing favicon assets and icon metadata unchanged.

## Foundation and assets

- Runtime: Astro static output with existing React islands for theme, language, and accessible selectors. Core navigation, content, and tables work without JavaScript.
- Component base and style: existing local shadcn/ui components on Radix, styled to `radix-lyra`; `website/components.json` declares the Neutral base. Do not add a new component dependency.
- The official Radix Sidebar candidate was reviewed with `pnpm dlx shadcn@latest view sidebar`. Its current client provider includes React state, a mobile Sheet, a cookie-backed collapsed state, mobile hooks, and extra component dependencies. The registry instead uses semantic Astro links plus native `details` on mobile, preserving static navigation and avoiding an unnecessary client sidebar. The candidate's default sidebar ring palette also does not meet the Neutral-only direction.
- Semantic tokens live in `website/src/styles/global.css`, with this file as their design contract.
- Keep the current wordmark, favicon files, manifest, and icon metadata. They are not part of this redesign.
- Self-host JetBrains Mono Variable through `@fontsource-variable/jetbrains-mono` version `5.3.1`. The font CSS includes Latin and Vietnamese subsets and variable weights 100–800. Keep its SIL Open Font License 1.1 at `website/public/fonts/OFL-JetBrains-Mono.txt`.
- Use the installed Lucide icons for interactive controls. Icons are 16 px by default with a 1.5 to 2 px stroke and an 8 px label gap. Do not use emoji as UI icons.

## Color tokens

All chromatic colors are removed from the interface palette. Neutral values follow the shadcn Neutral theme; controls and focus use darker neutral grays than the default preset where needed for clearer contrast. Destructive feedback retains its semantic red.

| Semantic role | Light | Dark |
| --- | --- | --- |
| Background | `oklch(1 0 0)` | `oklch(.145 0 0)` |
| Foreground | `oklch(.145 0 0)` | `oklch(.985 0 0)` |
| Card and popover | `oklch(1 0 0)` | `oklch(.205 0 0)` |
| Primary | `oklch(.205 0 0)` | `oklch(.922 0 0)` |
| Primary foreground | `oklch(.985 0 0)` | `oklch(.205 0 0)` |
| Secondary, muted, and accent surfaces | `oklch(.97 0 0)` | `oklch(.269 0 0)` |
| Secondary foreground | `oklch(.205 0 0)` | `oklch(.985 0 0)` |
| Muted foreground | `oklch(.456 0 0)` | `oklch(.708 0 0)` |
| Divider | `oklch(.922 0 0)` | `oklch(1 0 0 / 10%)` |
| Control outline | `oklch(.72 0 0)` | `oklch(.55 0 0)` |
| Focus ring | `oklch(.42 0 0)` | `oklch(.76 0 0)` |
| Destructive | `oklch(.577 .245 27.325)` | `oklch(.704 .191 22.216)` |

Lifecycle and evidence states always include visible text. Color alone never conveys meaning. System theme follows the operating system. Light and Dark are explicit persisted choices. Portal surfaces use the same semantic tokens.

## Type and layout

- Use JetBrains Mono Variable for all interface and content text as defined by the selected Lyra preset. Numeric observations use tabular numerals. Vietnamese glyphs use the bundled Vietnamese font subset.
- Body text: 16 px with 25–26 px line height. Page titles: 32–44 px with about 1.1 line height. Section titles: 20 px with about 1.35 line height. Controls and table text: 13–14 px with 19–22 px line height. Notes: 13 px with about 20 px line height.
- Spacing scale: 4, 8, 12, 16, 24, 32, 40, 48, and 64 px. Desktop section gaps use 44 px and mobile uses 32 px.
- Global bar: 64 px. Desktop sidebar: 232 px. Workspace maximum width: 1920 px. Main content maximum width: 1520 px. Gutters: 16 px below 640 px, 28 px from 640 px, and 40 px from 960 px. Use a four, eight, and twelve-column content grid at those same breakpoints.
- Ranking panels use two columns only when the viewport is at least 1440 px; below that they stack to preserve table readability. Tables scroll inside their labeled region when wider than their container. The page itself reflows without horizontal overflow.
- Controls have a 44 px minimum height, square corners, a visible 2 px focus ring, and at least 2 px focus offset. Primary actions use neutral fill; outline actions use the surface and neutral control border.
- Use borders for related index and table rows. Use surfaces only to group an actual task area such as the census, filter band, ranking board, or metadata summary. Mobile record metadata follows the identity and precedes the evidence stream.

## States and motion

Controls define hover, active, selected, disabled, focus-visible, invalid, empty, and loading states only where the interaction supports them. Filters remain labeled, expose their current state, and preserve shareable URLs. Search, comparison, and theme interactions stay operable by keyboard.

Transitions are limited to color and border changes at 100 ms ease-out. Scroll navigation is smooth only when reduced motion is not requested. No continuously animated or decorative loading state is used.
