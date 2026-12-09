import { appendFile } from "node:fs/promises";
import { resolveSiteConfig } from "./lib/site.ts";

const site = resolveSiteConfig();
const entries = [`BASE_PATH=${site.basePath}`, `SITE_URL=${site.siteUrl}`];
if (process.env.GITHUB_ENV) await appendFile(process.env.GITHUB_ENV, `${entries.join("\n")}\n`, "utf8");
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `base_path=${site.basePath}\nsite_url=${site.siteUrl}\n`, "utf8");
console.log(`Resolved site path. BASE_PATH=${site.basePath}, SITE_URL=${site.siteUrl || "not configured"}.`);
