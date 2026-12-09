# Frontend

Astro builds HTML, versioned JSON, and discovery files for GitHub Pages.
[The functional specification](../FUNCTIONAL-SPEC.md) records the public
routes, workflows, and compatibility expectations. [The design](../DESIGN.md)
defines the shared component language and visual tokens.

The canonical dataset and generated observations enter Astro at build time.
Software records, evidence, directory results, and archive entries are
readable as HTML. Browser enhancements handle filters, sorting, pagination,
comparisons, and theme preferences locally. Internal URLs respect the
configured base. Source text uses escaped templates and external destinations
pass through HTTPS validation.

## Check a production build

```sh
pnpm build
pnpm check:size
pnpm smoke
pnpm exec playwright install chromium firefox webkit
pnpm test:browser
```

The smoke command creates separate production artifacts for root and project
sites. Playwright previews both artifacts and tests them in Chromium, Firefox,
and WebKit. Reports distinguish these local checks from deployment and field
performance. Browser installs are used for development and test only.
