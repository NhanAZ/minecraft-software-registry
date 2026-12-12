import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { resolve, join, relative } from "node:path";
import { spawnSync } from "node:child_process";

const isApprovedFont = (path: string) => /^jetbrains-mono-(?:latin|latin-ext|vietnamese)-wght-normal(?:\.[\w-]+)?\.woff2$/i.test(path.replaceAll("\\", "/").split("/").at(-1) ?? path);

const root = resolve(".");
const astroCli = join(root, "node_modules", "astro", "bin", "astro.mjs");
if (!existsSync(astroCli) || !existsSync(join(root, ".generated", "api", "v1", "manifest.json"))) throw new Error("Run pnpm build before pnpm smoke so generated data and Astro are available.");
const repoName = process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "registry-smoke";
const variants = [
  { name: "root", basePath: "/", output: join(root, ".tmp", "smoke", "root") },
  { name: "project", basePath: `/${repoName}`, output: join(root, ".tmp", "smoke", "project") },
];
for (const variant of variants) {
  const environment = { ...process.env, SITE_URL: process.env.SITE_URL || "https://registry.example", BASE_PATH: variant.basePath, DIST_DIR: variant.output };
  const generated = spawnSync(process.execPath, ["--experimental-strip-types", join(root, "scripts", "generate.ts")], {
    cwd: root,
    env: environment,
    encoding: "utf8",
    stdio: "inherit",
  });
  if (generated.status !== 0) throw new Error(`${variant.name} base-path generation failed with exit ${generated.status}.`);
  const result = spawnSync(process.execPath, [astroCli, "build", "--root", "website"], {
    cwd: root,
    env: environment,
    encoding: "utf8",
    stdio: "inherit",
  });
  if (result.status !== 0) throw new Error(`${variant.name} base-path build failed with exit ${result.status}.`);
  const htmlPath = join(variant.output, "index.html");
  if (!existsSync(htmlPath)) throw new Error(`${variant.name} build did not emit the expected homepage at ${relative(root, htmlPath)}.`);
  const html = await readFile(htmlPath, "utf8");
  const expectedPath = variant.basePath === "/" ? "/en/explore" : `${variant.basePath}/en/explore`;
  if (!html.includes(expectedPath) || !html.includes("Minecraft Software Registry")) throw new Error(`${variant.name} homepage is missing its base-aware directory link or project title.`);
  const assetPrefix = variant.basePath === "/" ? "/_astro/" : `${variant.basePath}/_astro/`;
  const directory = await readFile(join(variant.output, "explore", "index.html"), "utf8");
  const stylesheet = html.match(/<link rel="stylesheet" href="([^"]+\.css)">/)?.[1];
  const scriptAssets = Array.from(directory.matchAll(/<script type="module" src="([^"]+\.js)"><\/script>/g), (match) => match[1]);
  if (!stylesheet) throw new Error(`${variant.name} homepage is missing its stylesheet.`);
  for (const asset of [stylesheet, ...scriptAssets]) {
    if (!asset.startsWith(assetPrefix)) throw new Error(`${variant.name} asset URL is missing its base path: ${asset}.`);
    const assetPath = join(variant.output, asset.slice(variant.basePath === "/" ? 1 : variant.basePath.length + 1));
    if (!existsSync(assetPath)) throw new Error(`${variant.name} asset URL does not map to a built asset: ${asset}.`);
  }
  if (!existsSync(join(variant.output, "404.html"))) throw new Error(`${variant.name} 404 page is missing.`);
  for (const localizedPath of ["en/index.html", "vi/index.html", "en/explore/index.html", "vi/explore/index.html", "en/software/paper/index.html", "vi/software/paper/index.html"]) {
    if (!existsSync(join(variant.output, localizedPath))) throw new Error(`${variant.name} build is missing localized route ${localizedPath}.`);
  }
  const englishPage = await readFile(join(variant.output, "en", "explore", "index.html"), "utf8");
  const vietnamesePage = await readFile(join(variant.output, "vi", "explore", "index.html"), "utf8");
  if (!englishPage.includes('<html lang="en">') || !vietnamesePage.includes('<html lang="vi">')) throw new Error(`${variant.name} localized routes have incorrect HTML language metadata.`);
  const sitemap = await readFile(join(variant.output, "sitemap.xml"), "utf8");
  if (!sitemap.includes(`${environment.SITE_URL.replace(/\/$/, "")}${expectedPath}/`) || !sitemap.includes(`${environment.SITE_URL.replace(/\/$/, "")}${variant.basePath === "/" ? "/vi/explore" : `${variant.basePath}/vi/explore`}/`)) throw new Error(`${variant.name} sitemap is missing a base-aware localized directory URL.`);
  const files: string[] = [];
  await walk(variant.output, files);
  const apiPath = files.find((file) => file.replaceAll("\\", "/").endsWith("/api/v1/manifest.json"));
  const statePath = files.find((file) => file.replaceAll("\\", "/").endsWith("/api/v1/metrics-state.json"));
  if (!apiPath || !statePath) throw new Error(`${variant.name} build did not emit the required static JSON API files.`);
  const manifest = JSON.parse(await readFile(apiPath, "utf8"));
  if (manifest.build.basePath !== variant.basePath) throw new Error(`${variant.name} generated manifest has the wrong basePath.`);
  const state = JSON.parse(await readFile(statePath, "utf8"));
  if (!Array.isArray(state.errors) || !state.integrity?.value) throw new Error(`${variant.name} metrics output is missing schema or integrity metadata.`);
  const fonts = files.filter((file) => /\.(?:woff2?|ttf|otf)$/i.test(file));
  if (fonts.length !== 3 || fonts.some((file) => !isApprovedFont(file))) throw new Error(`${variant.name} output must contain only the three licensed JetBrains Mono Latin/Vietnamese subsets.`);
  const cssPath = join(variant.output, stylesheet.slice(variant.basePath === "/" ? 1 : variant.basePath.length + 1));
  const css = await readFile(cssPath, "utf8");
  const fontUrls = Array.from(css.matchAll(/url\(\s*["']?([^)'"\s]+\.woff2)["']?\s*\)/gi), (match) => match[1] ?? "");
  if (fontUrls.length !== 3 || fontUrls.some((url) => !url.startsWith(assetPrefix) || !isApprovedFont(url))) throw new Error(`${variant.name} stylesheet has missing, unapproved, or non-base-aware font URLs.`);
  if (!files.some((file) => file.replaceAll("\\", "/").endsWith("/fonts/OFL-JetBrains-Mono.txt"))) throw new Error(`${variant.name} output is missing the JetBrains Mono SIL Open Font License.`);
  if (files.some((file) => /\.(?:jar|exe|zip)$/i.test(file))) throw new Error(`${variant.name} output includes a prohibited binary asset.`);
  console.log(`${variant.name} base-path smoke passed. API manifest=${relative(root, apiPath)}.`);
}

async function walk(path: string, files: string[]) {
  for (const entry of await readdir(path, { withFileTypes: true })) {
    const file = join(path, entry.name);
    if (entry.isDirectory()) await walk(file, files);
    else files.push(file);
  }
}
