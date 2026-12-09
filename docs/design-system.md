# Design system

[DESIGN.md](../DESIGN.md) is the source for the registry's layout, typography,
theme tokens, and interaction rules. The shared interactive components come
from the [shadcn/ui New York registry](https://ui.shadcn.com/docs/components).
Astro renders the pages and loads React islands for the theme menu and selects.
The [site stylesheet](../website/src/styles/global.css) maps shadcn/ui semantic
colors to document-level tokens so overlays inherit the current theme.

Use the `/components/` showcase in a local build to inspect interactive and
feedback states. Dialog, Popover, Tooltip, Checkbox, Switch, and Tabs live
there as reference examples until a product workflow needs them.

The filter selects keep hidden HTML form controls for the existing query and
reset logic. The visible controls use shadcn/ui Select. Native disclosure
elements keep supplementary content keyboard-operable with JavaScript
disabled. Links retain standard browser navigation, including opening in a new tab.

Playwright compares reviewed Chromium screenshots at the Pages project path.
Run `pnpm smoke` and then `pnpm test:browser` to verify. To review an intentional
visual change, run `pnpm test:browser components.spec.ts --project chromium-project --update-snapshots`
and inspect the changed images before keeping them. The current baselines were
captured on Windows using system fonts.
