# Design system

The site uses [OreUI](https://katorly.dev/OreUI/) as its actual component and
visual foundation. The dark stone surfaces, green primary actions, square
corners, and stepped highlights keep the interface close to OreUI. Registry
content remains readable at ordinary system-text sizes.

## Theme and typography

| Token | Value | Use |
|---|---|---|
| `--paper` | `#1E1E1F` | Page background. |
| `--surface` | `#313233` | Raised panels, cards, and data rows. |
| `--ore-color-primary-background` | `#3C8527` | OreUI primary controls. |
| `--ore-color-focus-ring` | `#FFE866` | Keyboard focus. |
| `--ink` | `#F4F6F9` | Main text. |
| `--leaf` | `#A0E081` | Links and small emphasis. |

The bundled Minecraft fonts have an unknown license. The build copies OreUI's
stylesheet while removing its font faces and references, and uses system UI
fonts for the components. This avoids shipping font files whose reuse terms
are unclear. Long descriptions stay in sentence case and use a comfortable
reading width.

## OreUI components

The shared Astro layout imports OreUI's packaged stylesheet (from a generated,
font-sanitized copy) and registers the Web Components used by the site:

- `ore-navbar` for the primary navigation.
- `ore-button` for primary actions and form submission.
- `ore-container` for the home introduction and directory filters.
- `ore-card` for software records and entry-point cards.
- `ore-tag` for lifecycle, edition, category, and language labels.
- `ore-textfield` for the directory search field.
- `ore-table` for score, methodology, and relationship tables.

Theme colors are overrides of OreUI's public CSS variables, so the built-in
bevels, pressed states, focus treatments, and component behavior stay intact.
Native `select` elements remain in the directory filters for browser-native
keyboard and form behavior; their colors follow the same dark theme.

## Layout and content rules

- Keep the main content left aligned with a bounded reading width.
- Place directory filters beside results on wide screens and above them on
  smaller screens. Tables scroll inside their component at narrow widths.
- Cards show project name, summary, status, edition, category, and available
  languages. Detailed evidence belongs on the software page.
- Use visible status text; color and the small status marker are supplementary.
- Buttons and links say what action they perform. Keep labels and keyboard
  behavior explicit.
- Activity scores describe observations. They must not read as software
  quality, safety, or performance ratings.

## Licensing

OreUI is distributed under MPL-2.0. Its notice is published with the site.
Project CSS uses OreUI through its package and overrides supported CSS tokens;
the source component files are not modified. See [licensing notes](../DATA_LICENSE.md)
and [frontend implementation](frontend.md).
