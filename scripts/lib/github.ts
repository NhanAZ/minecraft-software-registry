import type { Metric, RecordMetrics } from "./metrics.ts";

export class GitHubApiError extends Error {
  status: number | null;
  rateLimited: boolean;
  requestSent: boolean;
  constructor(message: string, status: number | null = null, rateLimited = false, requestSent = false) {
    super(message);
    this.name = "GitHubApiError";
    this.status = status;
    this.rateLimited = rateLimited;
    this.requestSent = requestSent;
  }
}

export type Fetcher = (input: URL | string, init?: RequestInit) => Promise<Response>;

export async function fetchGitHubJson(path: string, options: { token?: string; fetcher?: Fetcher; timeoutMs?: number } = {}): Promise<any> {
  const url = new URL(path, "https://api.github.com");
  if (url.hostname !== "api.github.com" || url.protocol !== "https:") throw new GitHubApiError("Collector host is not allowlisted.");
  const headers = new Headers({ Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "minecraft-software-registry" });
  if (options.token) headers.set("Authorization", `Bearer ${options.token}`);
  let response: Response;
  try {
    response = await (options.fetcher ?? fetch)(url, { method: "GET", headers, redirect: "manual", signal: AbortSignal.timeout(options.timeoutMs ?? 10_000) });
  } catch {
    throw new GitHubApiError("GitHub API connection or timeout error.", null, false, true);
  }
  if (response.status === 429 || response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0") {
    throw new GitHubApiError("GitHub API rate limit reached. The prior observation was preserved.", response.status, true, true);
  }
  if (response.status !== 200) throw new GitHubApiError(`GitHub API returned HTTP ${response.status}.`, response.status, false, true);
  const size = Number(response.headers.get("content-length") ?? "0");
  if (size > 500_000) throw new GitHubApiError("GitHub API response exceeded the 500 KB cap.", response.status, false, true);
  const body = await response.text();
  if (Buffer.byteLength(body) > 500_000) throw new GitHubApiError("GitHub API response exceeded the 500 KB cap.", response.status, false, true);
  try {
    return JSON.parse(body);
  } catch {
    throw new GitHubApiError("GitHub API returned malformed JSON.", response.status, false, true);
  }
}

export async function collectGitHubMetrics(options: {
  owner: string;
  repo: string;
  source: string;
  attemptedAt: string;
  metrics: RecordMetrics;
  request: (path: string) => Promise<any>;
}): Promise<{ metrics: RecordMetrics; requestCount: number; repositoryFetched: boolean; errors: string[]; rateLimited: boolean }> {
  const metrics = structuredClone(options.metrics);
  const base = `/repos/${options.owner}/${options.repo}`;
  let requestCount = 0;
  const errors: string[] = [];
  let repoData: any;
  const repositoryMetrics = structuredClone(metrics);
  try {
    requestCount += 1;
    repoData = await options.request(base);
    update(repositoryMetrics, "githubStars", repoData.stargazers_count, options, "GitHub REST repository endpoint", isNonnegativeInteger);
    update(repositoryMetrics, "githubForks", repoData.forks_count, options, "GitHub REST repository endpoint", isNonnegativeInteger);
    if (isNonnegativeInteger(repoData.subscribers_count)) {
      update(repositoryMetrics, "githubSubscribers", repoData.subscribers_count, options, "GitHub REST subscribers_count", isNonnegativeInteger);
    } else {
      repositoryMetrics.githubSubscribers = missing(options.source, "GitHub subscribers_count was not present in the API response.");
    }
    update(repositoryMetrics, "repoCreatedAt", repoData.created_at, options, "GitHub REST repository created_at", isDateTime);
    update(repositoryMetrics, "repoPushedAt", repoData.pushed_at, options, "GitHub REST repository pushed_at. This is not qualifying activity.", isDateTime);
    update(repositoryMetrics, "repoArchived", repoData.archived, options, "GitHub REST repository archived flag", (value) => typeof value === "boolean");
    repositoryMetrics.activityAgeDays = { value: null, status: "missing", observedAt: options.attemptedAt, source: options.source, scope: "primary-repository", method: "No qualifying project-specific activity classifier is implemented. Repository push time is not substituted.", reason: "Manual or future source-specific review is required." };
    Object.assign(metrics, repositoryMetrics);
  } catch (error) {
    return { metrics, requestCount, repositoryFetched: false, errors: [describe(error)], rateLimited: isRateLimited(error) };
  }

  try {
    requestCount += 1;
    const release = await options.request(`${base}/releases/latest`);
    metrics.latestReleaseTag = typeof release.tag_name === "string" && release.tag_name.length > 0
      ? observed(release.tag_name, options, "GitHub latest published release tag")
      : missing(options.source, "Latest release has no tag name.");
    metrics.latestReleasePublishedAt = isDateTime(release.published_at)
      ? observed(release.published_at, options, "GitHub latest published release published_at")
      : missing(options.source, "Latest published release has no verified publication timestamp.");
  } catch (error) {
    if (error instanceof GitHubApiError && error.status === 404) {
      if (metrics.latestReleaseTag.status !== "ok") metrics.latestReleaseTag = missing(options.source, "The latest-release endpoint returned 404. No release value is inferred.");
      if (metrics.latestReleasePublishedAt.status !== "ok") metrics.latestReleasePublishedAt = missing(options.source, "The latest-release endpoint returned 404. No release date is inferred.");
    } else {
      errors.push(describe(error));
    }
    return { metrics, requestCount, repositoryFetched: true, errors, rateLimited: isRateLimited(error) };
  }
  return { metrics, requestCount, repositoryFetched: true, errors, rateLimited: false };
}

function update(metrics: RecordMetrics, key: string, value: unknown, options: { source: string; attemptedAt: string }, method: string, valid: (value: unknown) => boolean) {
  if (!valid(value)) throw new Error(`GitHub response field ${key} did not match its expected type.`);
  metrics[key] = observed(value as number | string | boolean, options, method);
}

function observed(value: number | string | boolean, options: { source: string; attemptedAt: string }, method: string): Metric {
  return { value, status: "ok", observedAt: options.attemptedAt, source: options.source, scope: "primary-repository", method };
}

function missing(source: string, reason: string): Metric {
  return { value: null, status: "missing", observedAt: null, source, scope: "primary-repository", method: "GitHub REST observation", reason };
}

function isNonnegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
function isDateTime(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}
function describe(error: unknown): string {
  return error instanceof Error ? error.message : "GitHub API request failed.";
}
function isRateLimited(error: unknown): boolean {
  return error instanceof GitHubApiError && error.rateLimited;
}
