import { copyFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const destination = new URL("../website/public/licenses/", import.meta.url);
const projectLicenses = [
  ["LICENSE", "MIT.txt"],
  ["LICENSE-DATA", "CC0-1.0.txt"],
  ["LICENSE-DOCUMENTATION", "CC-BY-4.0.txt"],
];

await mkdir(fileURLToPath(destination), { recursive: true });
await Promise.all(projectLicenses.map(([source, name]) => copyFile(
  fileURLToPath(new URL(`../${source}`, import.meta.url)),
  fileURLToPath(new URL(name, destination)),
)));
