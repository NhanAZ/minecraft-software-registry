import assert from "node:assert/strict";
import { test } from "node:test";
import { collectGitHubMetrics, fetchGitHubJson, GitHubApiError, type GitHubPage } from "../scripts/lib/github.ts";
import { emptyRecordMetrics, type Metric } from "../scripts/lib/metrics.ts";

const source = "https://github.com/example/project";
const attemptedAt = "2026-12-09T12:00:00Z";
const repository = { stargazers_count: 7, forks_count: 2, subscribers_count: 1, created_at: "2020-01-01T00:00:00Z", pushed_at: "2026-12-08T00:00:00Z", archived: false, fork: false, open_issues_count: 3 };
const page = (data: unknown, headers = new Headers()): GitHubPage => ({ data, headers });

test("collector gathers current endpoints and preserves prior release data on 404", async () => {
  const prior = emptyRecordMetrics();
  const previousTag: Metric = { value: "v1.0", status: "ok", observedAt: "2026-11-01T00:00:00Z", source, scope: "primary-repository", method: "previous valid observation" };
  prior.latestReleaseTag = previousTag;
  prior.latestReleasePublishedAt = { ...previousTag, value: "2026-11-01T00:00:00Z" };
  const calls: string[] = [];
  const result = await collectGitHubMetrics({
    owner: "example", repo: "project", source, attemptedAt, metrics: prior,
    requestPage: async (path) => {
      calls.push(path);
      if (path.endsWith("/releases?per_page=1")) throw new GitHubApiError("not found", 404, false, true);
      if (path === "/repos/example/project") return page(repository);
      if (path.includes("/search/issues")) return page({ total_count: path.includes("is%3Aissue") ? 4 : 2 });
      if (path.endsWith("/contributors?anon=true&per_page=1")) return page([{ login: "dev" }]);
      if (path.includes("/commits?since=") || path.endsWith("/commits?per_page=20")) return page([]);
      throw new Error(`Unexpected request: ${path}`);
    },
  });
  assert.deepEqual(calls, [
    "/repos/example/project",
    "/repos/example/project/releases?per_page=1",
    "/search/issues?q=repo%3Aexample%2Fproject%20is%3Aissue%20is%3Aopen&per_page=1",
    "/search/issues?q=repo%3Aexample%2Fproject%20is%3Apr%20is%3Aopen&per_page=1",
    "/repos/example/project/contributors?anon=true&per_page=1",
    calls[5],
    "/repos/example/project/commits?per_page=20",
  ]);
  assert.match(calls[5]!, /^\/repos\/example\/project\/commits\?since=.*&per_page=20&page=1$/);
  assert.equal(result.requestCount, 7);
  assert.equal(result.repositoryFetched, true);
  assert.equal(result.metrics.githubStars.value, 7);
  assert.equal(result.metrics.repoPushedAt.status, "ok");
  assert.equal(result.metrics.activityAgeDays.value, null);
  assert.deepEqual(result.metrics.latestReleaseTag, previousTag);
  assert.equal(result.metrics.latestReleasePublishedAt.value, "2026-11-01T00:00:00Z");
  assert.equal(result.metrics.githubOpenIssues.value, 4);
  assert.equal(result.metrics.githubOpenPullRequests.value, 2);
  assert.deepEqual(result.errors, ["published releases: not found"]);
});

test("failed or malformed repository responses preserve every prior metric", async () => {
  const prior = emptyRecordMetrics();
  prior.githubStars = { value: 42, status: "ok", observedAt: "2026-12-08T00:00:00Z", source, scope: "primary-repository", method: "previous valid observation" };
  const limited = await collectGitHubMetrics({ owner: "example", repo: "project", source, attemptedAt, metrics: prior, requestPage: async () => { throw new GitHubApiError("rate limited", 403, true, true); } });
  assert.equal(limited.rateLimited, true);
  assert.equal(limited.metrics.githubStars.value, 42);
  assert.equal(limited.repositoryFetched, false);

  const malformed = await collectGitHubMetrics({ owner: "example", repo: "project", source, attemptedAt, metrics: prior, requestPage: async () => page({ ...repository, forks_count: "bad" }) });
  assert.equal(malformed.repositoryFetched, false);
  assert.equal(malformed.metrics.githubStars.value, 42);
  assert.equal(malformed.requestCount, 1);
});

test("collector exposes the exact latest human commit and excludes inherited fork history", async () => {
  const latestCommitAt = "2026-10-17T22:47:57Z";
  const collect = (fork: boolean) => {
    const calls: string[] = [];
    return collectGitHubMetrics({
      owner: "example", repo: fork ? "fork" : "project", source, attemptedAt,
      metrics: emptyRecordMetrics(),
      requestPage: async (path) => {
        calls.push(path);
        if (path === `/repos/example/${fork ? "fork" : "project"}`) return page({ ...repository, fork });
        if (path.endsWith("/releases?per_page=1")) return page([]);
        if (path.includes("/search/issues")) return page({ total_count: 0 });
        if (path.endsWith("/contributors?anon=true&per_page=1")) return page([]);
        if (path.includes("/commits?since=")) return page([]);
        if (path.endsWith("/commits?per_page=20")) return page([{ author: { login: "maintainer" }, commit: { author: { date: latestCommitAt } } }]);
        throw new Error(`Unexpected request: ${path}`);
      },
    }).then((result) => ({ result, calls }));
  };

  const { result, calls } = await collect(false);
  assert.equal(result.metrics.latestHumanCommitAt.value, latestCommitAt);
  assert.equal(result.metrics.latestHumanCommitAt.status, "ok");
  assert.match(result.metrics.latestHumanCommitAt.method, /raw activity observation/);
  assert.ok(calls.some((path) => path.endsWith("/commits?per_page=20")));

  const forkResult = await collect(true);
  assert.equal(forkResult.result.metrics.latestHumanCommitAt.status, "not-applicable");
  assert.match(forkResult.result.metrics.latestHumanCommitAt.reason ?? "", /inherited upstream/);
  assert.equal(forkResult.calls.some((path) => path.includes("/commits?")), false);
});

test("GitHub JSON client locks requests to HTTPS API host and rejects invalid payloads", async () => {
  let requested: URL | null = null;
  const body = JSON.stringify({ id: 1 });
  const value = await fetchGitHubJson("/repos/example/project", {
    token: "fixture-token",
    fetcher: async (input, init) => {
      requested = new URL(input);
      assert.equal(init?.method, "GET");
      assert.equal(new Headers(init?.headers).get("authorization"), "Bearer fixture-token");
      return new Response(body, { status: 200 });
    },
  });
  assert.equal(requested?.hostname, "api.github.com");
  assert.deepEqual(value, { id: 1 });
  await assert.rejects(() => fetchGitHubJson("https://evil.example/collect"), GitHubApiError);
  await assert.rejects(() => fetchGitHubJson("/repos/example/project", { fetcher: async () => new Response("{", { status: 200 }) }), /malformed JSON/);
});
