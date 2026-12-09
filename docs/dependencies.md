# Dependencies and licensing

The application pins direct package versions in `package.json` and transitive
versions in `pnpm-lock.yaml`. `.npmrc` disables dependency lifecycle scripts.
Review dependency and lockfile changes together. Run `pnpm audit` and inspect
the OreUI package contents before a release.

Astro is the static site framework. `oreui-web` is the OreUI Web Components
package. Ajv validates JSON Schema Draft 2020-12. Node's built-in test runner
keeps test dependencies small. The exact direct versions are visible in
`package.json` and `pnpm list --depth 0`.

The OreUI 0.0.1 tarball contains two Minecraft font files. Their license is
listed as unknown by OreUI's legal documentation. `scripts/prepare-oreui.mjs`
removes both `@font-face` declarations and verifies no font URL remains. SVG
icons are copied for CSS processing. The MPL-2.0 license notice is published.
The built `dist/` output is scanned for WOFF/TTF assets and forbidden font
references.

Direct and transitive security advisories require reachability review. Audit
results and any deferrals are recorded before a release. Automated force fixes
and unreviewed install scripts are not allowed.
