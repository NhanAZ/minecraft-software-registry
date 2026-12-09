import assert from "node:assert/strict";
import { test } from "node:test";
import { collectGitHubMetrics, fetchGitHubJson, GitHubApiError } from "../scripts/lib/github.ts";
import { emptyRecordMetrics, type Metric } from "../scripts/lib/metrics.ts";

const source = "https://github.com/example/project";
const attemptedAt = "2026-12-09T12:00:00Z";

test("collector accepts bounded repository fields and preserves prior release on 404", async () => {
  const prior = emptyRecordMetrics();
  const previousTag: Metric = { value: "v1.0", status: "ok", observedAt: "2026-11-01T00:00:00Z", source, scope: "primary-repository", method: "previous valid observation" };
  prior.latestReleaseTag = previousTag;
  prior.latestReleasePublishedAt = { ...previousTag, value: "2026-11-01T00:00:00Z" };
  const calls: string[] = [];
  const result = await collectGitHubMetrics({
    owner: "example", repo: "project", source, attemptedAt, metrics: prior,
    request: async (path) => {
      calls.push(path);
      if (path.endsWith("/releases/latest")) throw new GitHubApiError("not found", 404, false, true);
      return { stargazers_count: 7, forks_count: 2, subscribers_count: 1, created_at: "2020-01-01T00:00:00Z", pushed_at: "2026-12-08T00:00:00Z", archived: false };
    },
  });
  assert.deepEqual(calls, ["/repos/example/project", "/repos/example/project/releases/latest"]);
  assert.equal(result.requestCount, 2);
  assert.equal(result.repositoryFetched, true);
  assert.equal(result.metrics.githubStars.value, 7);
  assert.equal(result.metrics.repoPushedAt.status, "ok");
  assert.equal(result.metrics.activityAgeDays.status, "missing");
  assert.deepEqual(result.metrics.latestReleaseTag, previousTag);
  assert.equal(result.metrics.latestReleasePublishedAt.value, "2026-11-01T00:00:00Z");
  assert.deepEqual(result.errors, []);
});

test("failed or malformed repository responses preserve every prior metric", async () => {
  const prior = emptyRecordMetrics();
  prior.githubStars = { value: 42, status: "ok", observedAt: "2026-12-08T00:00:00Z", source, scope: "primary-repository", method: "previous valid observation" };
  const limited = await collectGitHubMetrics({ owner: "example", repo: "project", source, attemptedAt, metrics: prior, request: async () => { throw new GitHubApiError("rate limited", 403, true, true); } });
  assert.equal(limited.rateLimited, true);
  assert.equal(limited.metrics.githubStars.value, 42);
  assert.equal(limited.repositoryFetched, false);

  const malformed = await collectGitHubMetrics({
    owner: "example", repo: "project", source, attemptedAt, metrics: prior,
    request: async () => ({ stargazers_count: 99, forks_count: "bad" }),
  });
  assert.equal(malformed.repositoryFetched, false);
  assert.equal(malformed.metrics.githubStars.value, 42);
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
