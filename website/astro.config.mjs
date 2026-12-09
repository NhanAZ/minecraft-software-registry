import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(fileURLToPath(new URL("../", import.meta.url)));
const repository = process.env.GITHUB_REPOSITORY ?? "";
const [owner, repoName] = repository.split("/");
const isUserSite = Boolean(owner && repoName?.toLowerCase() === `${owner}.github.io`.toLowerCase());
let base = process.env.BASE_PATH || (repoName && !isUserSite ? `/${repoName}` : "/");
if (!base.startsWith("/")) throw new Error("BASE_PATH must start with a slash.");
const inferredSite = owner ? `https://${owner.toLowerCase()}.github.io` : undefined;
const site = process.env.SITE_URL || inferredSite;
if (site) {
  const parsed = new URL(site);
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.pathname !== "/" || parsed.search || parsed.hash) {
    throw new Error("SITE_URL must be an HTTPS origin without path, query, fragment, or credentials.");
  }
}

export default defineConfig({
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
  ...(site ? { site } : {}),
  base,
  trailingSlash: "always",
  compressHTML: true,
  build: { format: "directory" },
  outDir: resolve(process.env.DIST_DIR ?? resolve(repositoryRoot, "dist")),
});
