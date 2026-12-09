export type SiteConfig = { siteUrl: string; basePath: string; repository: string | null };

export function resolveSiteConfig(environment: NodeJS.ProcessEnv = process.env): SiteConfig {
  const repository = environment.GITHUB_REPOSITORY ?? null;
  const owner = environment.GITHUB_REPOSITORY_OWNER ?? repository?.split("/")[0] ?? null;
  const repoName = repository?.split("/")[1] ?? null;
  const isUserSite = Boolean(owner && repoName?.toLowerCase() === `${owner}.github.io`.toLowerCase());
  let basePath = environment.BASE_PATH ?? (repoName && !isUserSite ? `/${repoName}` : "/");
  if (basePath === "") basePath = "/";
  if (!basePath.startsWith("/") || basePath.includes("..") || /[?#\\\s]/.test(basePath)) throw new Error("BASE_PATH must be a slash-prefixed URL path without traversal, query, or fragment.");
  if (basePath !== "/") basePath = `/${basePath.split("/").filter(Boolean).join("/")}`;
  const inferredSite = owner ? `https://${owner.toLowerCase()}.github.io` : "";
  const siteUrl = (environment.SITE_URL || inferredSite).replace(/\/$/, "");
  if (siteUrl) {
    const parsed = new URL(siteUrl);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.pathname !== "/" || parsed.search || parsed.hash) {
      throw new Error("SITE_URL must be an HTTPS origin without credentials, path, query, or fragment.");
    }
  }
  return { siteUrl, basePath, repository };
}

export function sitePath(path: string, basePath = "/"): string {
  const cleanPath = `/${path.split("/").filter(Boolean).join("/")}`;
  return `${basePath === "/" ? "" : basePath}${cleanPath}`;
}
