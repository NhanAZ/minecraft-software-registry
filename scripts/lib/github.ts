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
export type GitHubPage<T = any> = { data: T; headers: Headers };

let lastSearchRequestAt = 0;

export async function fetchGitHubJson(path: string, options: { token?: string; fetcher?: Fetcher; timeoutMs?: number } = {}): Promise<any> {
  return (await fetchGitHubPage(path, options)).data;
}

export async function fetchGitHubPage(path: string, options: { token?: string; fetcher?: Fetcher; timeoutMs?: number } = {}): Promise<GitHubPage> {
  const url = new URL(path, "https://api.github.com");
  if (url.hostname !== "api.github.com" || url.protocol !== "https:") throw new GitHubApiError("Collector host is not allowlisted.");
  if (url.pathname === "/search/issues") await waitForSearchSlot();
  const headers = new Headers({ Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "minecraft-software-registry" });
  if (options.token) headers.set("Authorization", `Bearer ${options.token}`);
  const fetcher = options.fetcher ?? fetch;
  let lastError: GitHubApiError | null = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    let response: Response;
    try {
      response = await fetcher(url, { method: "GET", headers, redirect: "manual", signal: AbortSignal.timeout(options.timeoutMs ?? 10_000) });
    } catch {
      lastError = new GitHubApiError("GitHub API connection or timeout error.", null, false, true);
      if (attempt < 2) { await wait(250 * 2 ** attempt); continue; }
      throw lastError;
    }
    const rateLimited = response.status === 429 || response.status === 403 && (response.headers.get("x-ratelimit-remaining") === "0" || response.headers.has("retry-after"));
    const retryable = rateLimited || [500, 502, 503, 504].includes(response.status);
    if (retryable) {
      const retryAfter = Number(response.headers.get("retry-after"));
      lastError = new GitHubApiError(rateLimited ? "GitHub API rate limit reached. The prior observation was preserved." : `GitHub API returned temporary HTTP ${response.status}.`, response.status, rateLimited, true);
      if (attempt < 2 && (!rateLimited || Number.isFinite(retryAfter) && retryAfter >= 0 && retryAfter <= 8)) {
        await wait(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1_000 : 250 * 2 ** attempt);
        continue;
      }
      throw lastError;
    }
    if (response.status !== 200) throw new GitHubApiError(`GitHub API returned HTTP ${response.status}.`, response.status, false, true);
    const size = Number(response.headers.get("content-length") ?? "0");
    if (size > 500_000) throw new GitHubApiError("GitHub API response exceeded the 500 KB cap.", response.status, false, true);
    const body = await response.text();
    if (Buffer.byteLength(body) > 500_000) throw new GitHubApiError("GitHub API response exceeded the 500 KB cap.", response.status, false, true);
    try {
      return { data: JSON.parse(body), headers: response.headers };
    } catch {
      throw new GitHubApiError("GitHub API returned malformed JSON.", response.status, false, true);
    }
  }
  throw lastError ?? new GitHubApiError("GitHub API request failed.");
}

export async function collectGitHubMetrics(options: {
  owner: string;
  repo: string;
  source: string;
  attemptedAt: string;
  metrics: RecordMetrics;
  request: (path: string) => Promise<any>;
  requestPage?: (path: string) => Promise<GitHubPage>;
}): Promise<{ metrics: RecordMetrics; requestCount: number; repositoryFetched: boolean; errors: string[]; rateLimited: boolean }> {
  const metrics = structuredClone(options.metrics);
  const base = `/repos/${options.owner}/${options.repo}`;
  let requestCount = 0;
  const errors: string[] = [];
  const requestPage = async (path: string): Promise<GitHubPage> => {
    requestCount += 1;
    return options.requestPage ? options.requestPage(path) : { data: await options.request(path), headers: new Headers() };
  };
  const attempt = async <T>(label: string, action: () => Promise<T>): Promise<{ value: T | null; failed: boolean; rateLimited: boolean }> => {
    try { return { value: await action(), failed: false, rateLimited: false }; }
    catch (error) {
      errors.push(`${label}: ${describe(error)}`);
      return { value: null, failed: true, rateLimited: isRateLimited(error) };
    }
  };

  const repository = await attempt("repository", async () => (await requestPage(base)).data);
  if (repository.failed || !repository.value) return { metrics, requestCount, repositoryFetched: false, errors, rateLimited: errors.some((item) => item.includes("rate limit")) };
  const repoData = repository.value;
  if (!isRepositoryPayload(repoData)) {
    errors.push("repository: GitHub returned a malformed repository object; prior observations were preserved.");
    return { metrics, requestCount, repositoryFetched: false, errors, rateLimited: false };
  }
  for (const [key, value, method, valid] of [
    ["githubStars", repoData.stargazers_count, "GitHub REST repository stargazers_count", isNonnegativeInteger],
    ["githubForks", repoData.forks_count, "GitHub REST repository forks_count", isNonnegativeInteger],
    ["githubSubscribers", repoData.subscribers_count, "GitHub REST repository subscribers_count", isNonnegativeInteger],
    ["repoCreatedAt", repoData.created_at, "GitHub REST repository created_at. Repository age is not project age.", isDateTime],
    ["repoPushedAt", repoData.pushed_at, "GitHub REST repository pushed_at. This is not scored as qualifying activity.", isDateTime],
    ["repoArchived", repoData.archived, "GitHub REST repository archived flag. This is not a lifecycle verdict.", isBoolean],
    ["repoIsFork", repoData.fork, "GitHub REST repository fork flag.", isBoolean],
    ["githubOpenIssuesAndPullRequests", repoData.open_issues_count, "GitHub REST repository open_issues_count. This combines issues and pull requests.", isNonnegativeInteger],
  ] as const) {
    if (key === "githubOpenIssuesAndPullRequests") continue;
    if (valid(value)) metrics[key] = observed(value, options, method);
    else errors.push(`repository: GitHub response field ${key} did not match its expected type.`);
  }
  if (repoData.fork === true) {
    metrics.latestHumanCommitAt = notApplicable(options.source, "The primary repository is a fork. The collector does not count inherited upstream commit history as fork activity.");
    metrics.activityAgeDays = notApplicable(options.source, "Repository is a GitHub fork. Upstream default-branch commits are not used as fork activity.");
    metrics.commitsLast90Days = notApplicable(options.source, "No fork-specific comparison source is configured, so upstream commit history is not counted.");
    metrics.contributorsLast90Days = notApplicable(options.source, "No fork-specific comparison source is configured, so upstream contributors are not counted.");
  }

  const releases = await attempt("published releases", async () => requestPage(`${base}/releases?per_page=1`));
  if (releases.value && Array.isArray(releases.value.data)) {
    const page = releases.value;
    const totalPages = pageCount(page.headers);
    const count = totalPages > 1 ? totalPages : page.data.length;
    metrics.releaseCount = observed(count, options, "GitHub REST published releases endpoint; Link header pagination gives the full release count.");
    const item = page.data[0] as any;
    if (!item) {
      metrics.latestReleaseTag = notApplicable(options.source, "The public GitHub repository has no published releases.");
      metrics.latestReleasePublishedAt = notApplicable(options.source, "The public GitHub repository has no published releases.");
      metrics.latestReleaseDownloads = notApplicable(options.source, "The public GitHub repository has no published releases with assets to count.");
    } else {
    metrics.latestReleaseTag = typeof item.tag_name === "string" && item.tag_name.length > 0 ? observed(item.tag_name, options, "GitHub latest published release tag") : missing(options.source, options.attemptedAt, "Latest release has no tag name.");
    metrics.latestReleasePublishedAt = isDateTime(item.published_at) ? observed(item.published_at, options, "GitHub latest published release published_at") : missing(options.source, options.attemptedAt, "Latest published release has no verified publication timestamp.");
    if (Array.isArray(item.assets) && item.assets.every((asset: any) => isNonnegativeInteger(asset.download_count))) {
      metrics.latestReleaseDownloads = observed(item.assets.reduce((sum: number, asset: any) => sum + asset.download_count, 0), options, "Sum of GitHub download_count values for assets on the latest published release only.");
    } else errors.push("latest release: GitHub asset download counts were incomplete or malformed.");
    }
  } else if (releases.value) errors.push("published releases: GitHub returned an unexpected payload.");

  const issues = await collectSearchCount(options, requestPage, "is:issue", "githubOpenIssues");
  if (issues.metric) metrics[issues.key] = issues.metric;
  errors.push(...issues.errors);
  const pullRequests = await collectSearchCount(options, requestPage, "is:pr", "githubOpenPullRequests");
  if (pullRequests.metric) metrics[pullRequests.key] = pullRequests.metric;
  errors.push(...pullRequests.errors);

  const contributors = await attempt("contributor count", async () => requestPage(`${base}/contributors?anon=true&per_page=1`));
  if (contributors.value && Array.isArray(contributors.value.data)) {
    const totalPages = pageCount(contributors.value.headers);
    const count = totalPages > 1 ? totalPages : contributors.value.data.length;
    metrics.contributorCount = observed(count, options, "GitHub REST contributors endpoint with anonymous contributors included; Link header pagination.");
  } else if (contributors.value) errors.push("contributor count: GitHub returned an unexpected payload.");

  if (repoData.fork !== true) {
    const commitsSince = new Date(Date.parse(options.attemptedAt) - 90 * 86_400_000).toISOString();
    const commits = await collectRecentCommits(requestPage, base, commitsSince);
    errors.push(...commits.errors);
    if (commits.value) {
      metrics.commitsLast90Days = observed(commits.value.count, options, `Default-branch commits in the prior 90 days, excluding accounts marked [bot]. ${commits.value.capped ? "Lower bound: 100 commits were scanned; the commit leaderboard omits this incomplete count." : ""}`.trim());
      metrics.contributorsLast90Days = observed(commits.value.contributors, options, "Distinct named human authors in the scanned default-branch commits from the prior 90 days; anonymous authors are omitted.");
      let latestHumanCommitAt = commits.value.latestHumanCommitAt;
      let latestCommitLookupSucceeded = true;
      if (!latestHumanCommitAt) {
        const latestCommits = await attempt("latest default-branch commit", async () => requestPage(`${base}/commits?per_page=20`));
        if (latestCommits.value && Array.isArray(latestCommits.value.data)) {
          const humanCommits = latestCommits.value.data.filter((commit: any) => typeof commit.author?.login === "string" && !/\[bot\]$/i.test(commit.author.login) && isDateTime(commit.commit?.author?.date));
          latestHumanCommitAt = humanCommits.length ? humanCommits.map((commit: any) => commit.commit.author.date as string).sort((a: string, b: string) => Date.parse(b) - Date.parse(a))[0] : null;
        } else if (latestCommits.value) {
          latestCommitLookupSucceeded = false;
          errors.push("latest default-branch commit: GitHub returned an unexpected payload.");
        } else if (latestCommits.failed) {
          latestCommitLookupSucceeded = false;
        }
      }
      if (latestHumanCommitAt) {
        metrics.latestHumanCommitAt = observed(latestHumanCommitAt, options, "Exact author timestamp of the latest named non-bot commit on the primary repository default branch. This is a raw activity observation, not a lifecycle verdict.");
        metrics.activityAgeDays = observed(ageInDays(options.attemptedAt, latestHumanCommitAt), options, "Age of the latest non-bot commit on the primary repository default branch. Commit activity is a proxy, not a lifecycle verdict.");
      } else if (latestCommitLookupSucceeded) {
        metrics.latestHumanCommitAt = missing(options.source, options.attemptedAt, "The scanned default-branch history contained no named non-bot commit.");
        metrics.activityAgeDays = missing(options.source, options.attemptedAt, "No named non-bot commit was present in the scanned default-branch history.");
      }
    }
  }
  return { metrics, requestCount, repositoryFetched: true, errors, rateLimited: errors.some((item) => item.toLowerCase().includes("rate limit")) };
}

async function collectSearchCount(options: { owner: string; repo: string; source: string; attemptedAt: string }, requestPage: (path: string) => Promise<GitHubPage>, qualifier: string, key: string) {
  const path = `/search/issues?q=${encodeURIComponent(`repo:${options.owner}/${options.repo} ${qualifier} is:open`)}&per_page=1`;
  try {
    const response = await requestPage(path);
    const value = (response.data as any)?.total_count;
    if (!isNonnegativeInteger(value)) throw new Error("GitHub issue search did not return a valid total_count.");
    return { errors: [], key, metric: observed(value, options, `GitHub Search API exact open ${key === "githubOpenIssues" ? "issue" : "pull request"} total_count for the primary repository.`) };
  } catch (error) {
    return { errors: [`${key}: ${describe(error)}`], key, metric: null };
  }
}

async function collectRecentCommits(requestPage: (path: string) => Promise<GitHubPage>, base: string, since: string) {
  let totalHuman = 0;
  let latestHumanCommitAt: string | null = null;
  const authors = new Set<string>();
  let page = 1;
  let totalPages = 1;
  const errors: string[] = [];
  const maxPages = 5;
  try {
    do {
      const response = await requestPage(`${base}/commits?since=${encodeURIComponent(since)}&per_page=20&page=${page}`);
      if (!Array.isArray(response.data)) throw new Error("GitHub commit endpoint returned an unexpected payload.");
      totalPages = pageCount(response.headers);
      for (const commit of response.data) {
        const login = typeof commit.author?.login === "string" ? commit.author.login : null;
        const timestamp = commit.commit?.author?.date;
        if (!login || /\[bot\]$/i.test(login) || !isDateTime(timestamp)) continue;
        totalHuman += 1;
        authors.add(login.toLowerCase());
        if (!latestHumanCommitAt || Date.parse(timestamp) > Date.parse(latestHumanCommitAt)) latestHumanCommitAt = timestamp;
      }
      page += 1;
    } while (page <= Math.min(totalPages, maxPages));
    return { value: { count: totalHuman, contributors: authors.size, latestHumanCommitAt, capped: totalPages > maxPages }, errors };
  } catch (error) {
    errors.push(`default-branch commits: ${describe(error)}`);
    return { value: null, errors };
  }
}

function pageCount(headers: Headers): number {
  const link = headers.get("link") ?? "";
  const last = link.match(/<[^>]*[?&]page=(\d+)[^>]*>\s*;\s*rel="last"/i);
  return last ? Math.max(1, Number(last[1])) : 1;
}

function observed(value: number | string | boolean, options: { source: string; attemptedAt: string }, method: string): Metric {
  return { value, status: "ok", observedAt: options.attemptedAt, source: options.source, scope: "primary-repository", method };
}

function missing(source: string, attemptedAt: string, reason: string): Metric {
  return { value: null, status: "missing", observedAt: attemptedAt, source, scope: "primary-repository", method: "GitHub REST observation", reason };
}

function notApplicable(source: string, reason: string): Metric {
  return { value: null, status: "not-applicable", observedAt: null, source, scope: "primary-repository", method: "Collection is withheld to avoid an invalid upstream proxy.", reason };
}

function ageInDays(now: string, then: string): number {
  return Math.max(0, Math.floor((Date.parse(now) - Date.parse(then)) / 86_400_000));
}

function isNonnegativeInteger(value: unknown): value is number { return typeof value === "number" && Number.isSafeInteger(value) && value >= 0; }
function isDateTime(value: unknown): value is string { return typeof value === "string" && Number.isFinite(Date.parse(value)); }
function isBoolean(value: unknown): value is boolean { return typeof value === "boolean"; }
function isRepositoryPayload(value: any): boolean {
  return value !== null && typeof value === "object"
    && isNonnegativeInteger(value.stargazers_count)
    && isNonnegativeInteger(value.forks_count)
    && isNonnegativeInteger(value.subscribers_count)
    && isDateTime(value.created_at)
    && isDateTime(value.pushed_at)
    && isBoolean(value.archived)
    && isBoolean(value.fork)
    && isNonnegativeInteger(value.open_issues_count);
}
function describe(error: unknown): string { return error instanceof GitHubApiError ? error.message : error instanceof Error ? error.message.slice(0, 250) : "unexpected error"; }
function isRateLimited(error: unknown): boolean { return error instanceof GitHubApiError && error.rateLimited; }
function wait(ms: number) { return new Promise((resolve) => setTimeout(resolve, ms)); }

async function waitForSearchSlot() {
  const now = Date.now();
  const delay = Math.max(0, 2_100 - (now - lastSearchRequestAt));
  if (delay > 0) await wait(delay);
  lastSearchRequestAt = Date.now();
}
