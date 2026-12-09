import { copyFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const packageDir = join(root, "node_modules", "oreui-web", "dist");
const cssPath = join(packageDir, "styles.css");
const outputPath = join(root, "website", "src", "styles", "oreui.sanitized.css");
const iconOutput = join(root, "website", "src", "styles", "icons");
const noticeOutput = join(root, "website", "public", "licenses", "OREUI-MPL-2.0.txt");
const projectLicenses = [
  ["LICENSE", "MIT.txt"],
  ["LICENSE-DATA", "CC0-1.0.txt"],
  ["LICENSE-DOCUMENTATION", "CC-BY-4.0.txt"],
];

let css = await readFile(cssPath, "utf8");
const fontFacePattern = /@font-face\s*\{[^}]*\}/gi;
css = css.replace(fontFacePattern, (rule) => /font-family\s*:\s*["']Minecraft(?: Ten)?["']/i.test(rule) ? "" : rule);
css = css
  .replace(/--ore-font-body\s*:[^;]+;/g, "--ore-font-body: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;")
  .replace(/--ore-font-display\s*:[^;]+;/g, "--ore-font-display: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;")
  .replace(/font-family\s*:\s*["']Minecraft Ten["']/gi, "font-family: system-ui")
  .replace(/font-family\s*:\s*["']Minecraft["']/gi, "font-family: system-ui");

if (/@font-face\s*\{/i.test(css) || /url\([^)]*\.(?:woff2?|ttf|otf)(?:[?#][^)]*)?\)/i.test(css)) {
  throw new Error("OreUI CSS still references a font asset after sanitization.");
}

await mkdir(dirname(outputPath), { recursive: true });
await mkdir(iconOutput, { recursive: true });
await mkdir(dirname(noticeOutput), { recursive: true });
await writeFile(outputPath, css);
for (const icon of await readdir(join(packageDir, "icons"))) {
  if (!icon.endsWith(".svg")) continue;
  await copyFile(join(packageDir, "icons", icon), join(iconOutput, icon));
}
await copyFile(join(root, "node_modules", "oreui-web", "LICENSE"), noticeOutput);
for (const [source, name] of projectLicenses) {
  await copyFile(join(root, source), join(root, "website", "public", "licenses", name));
}
console.log(`Prepared OreUI stylesheet without bundled fonts. ${Buffer.byteLength(css)} CSS bytes, ${await readdir(iconOutput).then((icons) => icons.length)} SVG icons, dependency and project license notices included.`);
