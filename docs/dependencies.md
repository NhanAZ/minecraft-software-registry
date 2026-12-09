# Dependencies and licensing

The application pins direct versions in `package.json` and transitive
versions in `pnpm-lock.yaml`. `.npmrc` disables dependency lifecycle scripts.
Review dependency and lockfile changes together and run `pnpm audit`.

Astro generates the static site. Ajv validates JSON Schema Draft 2020-12.
React and Radix power the vendored shadcn/ui components. Tailwind generates
their utilities at build time. The
[shadcn MIT notice](../website/public/licenses/SHADCN-MIT.txt) travels with the site.
The data checks use Node's built-in test runner. Playwright and axe are
development dependencies for testing the built site in browsers.

The site uses system fonts. The build copies the original work licenses
from the repository and the previous frontend's MPL notice remains available
at its published URL for reference. The output scan checks for font files
and prohibited binaries.

Review the reachability of direct and transitive security advisories.
Record audit results and any deferrals before release.
