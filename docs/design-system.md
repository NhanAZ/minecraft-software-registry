# Design system

The interface is a software field guide. OreUI's real Web Components provide
Minecraft's block and bevel cues. The registry's tables and long descriptions
stay quiet and readable.

## Tokens

| Token | Value | Use |
|---|---|---|
| `--ink` | `#15211B` | Main text on light surfaces. |
| `--paper` | `#F3F5EE` | Warm neutral page surface. |
| `--moss` | `#315B3B` | Primary actions and links. |
| `--leaf` | `#A5C86A` | Small emphasis and focus details. |
| `--stone` | `#7C8578` | Secondary text and quiet borders. |
| `--night` | `#1C2922` | Dark header and dark-theme surfaces. |

The typography uses system UI fonts. OreUI's bundled Minecraft fonts have an
unknown license, so they are removed from the output. Headings use compact
weight and scale. Long-form descriptions use ordinary sentence case and a
comfortable line length.

## Layout concept

```text
┌─────────────────────────────────────────────────────────────┐
│ Registry name       Explore  Rankings  Archive  Open data   │
├─────────────────────────────────────────────────────────────┤
│ SOFTWARE FIELD GUIDE                                         │
│ Find the tool that fits your Minecraft stack.                 │
│ [Search name, project, or capability]  [Browse software]     │
├───────────────────────────┬─────────────────────────────────┤
│ Edition / category filters│ Recently reviewed records       │
│ Lifecycle / language      │ Name, role, status, evidence    │
├───────────────────────────┴─────────────────────────────────┤
│ Snapshot date and data limitations                           │
└─────────────────────────────────────────────────────────────┘
```

Content is left aligned with a bounded reading width. Directory controls sit
beside results on wide screens and above them on mobile. Tables scroll within
their own region at narrow widths. The memorable element is an OreUI framed
search panel. Repeated cards, noisy textures, and pixel fonts for long text are
avoided.

## Component rules

- Use OreUI buttons, text fields, tags, and tables when they improve a native
  control. Keep labels and keyboard behavior explicit.
- Use status text and a distinct icon or shape. Color alone never encodes state.
- Cards show name, summary, category, edition, lifecycle, and a short lineage
  note. Detailed evidence belongs on the software page.
- Buttons say what action they perform. A visible button or link must work.
