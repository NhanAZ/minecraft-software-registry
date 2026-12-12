import { readdir, readFile, stat } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { basename, extname, join, relative, resolve } from "node:path";

const isApprovedFont = (path: string) => /^jetbrains-mono-(?:latin|latin-ext|vietnamese)-wght-normal(?:\.[\w-]+)?\.woff2$/i.test(basename(path));

const dist = resolve(process.env.DIST_DIR ?? "dist");
const files: string[] = [];
async function walk(path: string): Promise<void> {
  for (const entry of await readdir(path, { withFileTypes: true })) {
    const fullPath = join(path, entry.name);
    if (entry.isDirectory()) await walk(fullPath);
    else if (entry.isFile()) files.push(fullPath);
  }
}
await walk(dist);
let total = 0;
let jsGzip = 0;
let cssGzip = 0;
const topLevel = new Map<string, number>();
const violations: string[] = [];
for (const file of files) {
  const info = await stat(file);
  const body = await readFile(file);
  total += info.size;
  const relativePath = relative(dist, file).replaceAll("\\", "/");
  const folder = relativePath.split("/")[0] ?? relativePath;
  topLevel.set(folder, (topLevel.get(folder) ?? 0) + info.size);
  const ext = extname(file).toLowerCase();
  if (ext === ".js" || ext === ".mjs") jsGzip += gzipSync(body).byteLength;
  if (ext === ".css") {
    cssGzip += gzipSync(body).byteLength;
    const text = body.toString("utf8");
    const faces = [...text.matchAll(/@font-face\s*\{([^}]*)\}/gi)].map((match) => match[1] ?? "");
    const fontUrls = [...text.matchAll(/url\(\s*["']?([^)'"\s]+\.(?:woff2?|ttf|otf)(?:[?#][^)'"\s]*)?)["']?\s*\)/gi)];
    for (const match of fontUrls) {
      const url = match[1] ?? "";
      const face = faces.find((candidate) => candidate.includes(url));
      if (!isApprovedFont(url) || !face || !/font-family\s*:\s*["']?JetBrains Mono Variable["']?/i.test(face)) {
        violations.push(`prohibited font reference in ${relativePath}`);
        break;
      }
    }
  }
  if ([".woff", ".woff2", ".ttf", ".otf"].includes(ext) && !isApprovedFont(file)) violations.push(`prohibited binary asset in ${relativePath}`);
  if ([".jar", ".exe", ".zip"].includes(ext)) violations.push(`prohibited binary asset in ${relativePath}`);
}
const report = { distPath: dist, distBytes: total, fileCount: files.length, jsGzipBytes: jsGzip, cssGzipBytes: cssGzip, topLevelBytes: Object.fromEntries([...topLevel.entries()].sort((a, b) => b[1] - a[1])) };
console.log(JSON.stringify(report, null, 2));
if (total >= 250_000_000) console.warn("::warning::Published size reached the 250 MB target threshold.");
if (total >= 400_000_000) console.error("::error::Published size reached the 400 MB critical threshold.");
if (total > 500_000_000) violations.push("published output exceeds the 500 MB deployment cap");
if (jsGzip > 150_000) console.warn("::warning::Total generated JavaScript exceeds the 150 KB gzip target. Inspect the route-level initial payload.");
if (cssGzip > 100_000) console.warn("::warning::Total generated CSS exceeds the 100 KB gzip target. Inspect the route-level initial payload.");
if (violations.length > 0) {
  console.error(violations.map((item) => `- ${item}`).join("\n"));
  process.exitCode = 1;
}
