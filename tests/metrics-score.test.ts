import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ageInDays, buildRankings, calculateBasicScore, normalize, recency } from "../scripts/lib/score-basic.ts";
import { emptyRecordMetrics, loadSnapshotOrEmpty, makeEmptySnapshot, sealSnapshot, snapshotPath, verifySnapshot, type Metric, type MetricSnapshot } from "../scripts/lib/metrics.ts";
import { readJson, registryRoot } from "../scripts/lib/registry.ts";

const observed = (value: Metric["value"], asOf: string, source = "https://api.github.com/repos/example/project"): Metric => ({
  value,
  status: "ok",
  observedAt: `${asOf}T12:00:00Z`,
  source,
  scope: "primary-repository",
  method: "verified test fixture",
});

function scoreFixture() {
  const record = {
    id: "fixture-project",
    primaryEdition: "java",
    primaryCategory: "server-software",
    links: { repositories: [{ role: "primary", url: "https://github.com/example/project" }] },
    lifecycle: { status: "active" },
    listing: { level: "independent" },
    projectStart: { value: "2020-01-01", precision: "day" },
    lastReviewedAt: "2026-12-09",
  };
  const snapshot = makeEmptySnapshot("2026-12-09", [record.id]);
  snapshot.records[record.id] = {
    ...emptyRecordMetrics(),
    activityAgeDays: observed(0, snapshot.asOf),
    latestReleasePublishedAt: observed(`${snapshot.asOf}T00:00:00Z`, snapshot.asOf),
    githubStars: observed(50_000, snapshot.asOf),
    githubForks: observed(10_000, snapshot.asOf),
    commitsLast90Days: observed(50, snapshot.asOf),
  };
  return { record, snapshot };
}

test("score primitives use bounded logarithmic and half-life formulas", () => {
  assert.equal(normalize(0, 100), 0);
  assert.equal(normalize(100, 100), 1);
  assert.equal(normalize(100_000, 100), 1);
  assert.equal(recency(90, 90), 0.5);
  assert.equal(ageInDays("2026-12-09", "2026-12-08T23:59:00Z"), 1);
  assert.equal(ageInDays("2026-12-09", "2026-12-10"), null);
});

test("complete fresh coverage produces an explainable deterministic score", async () => {
  const { record, snapshot } = scoreFixture();
  const profile = await readJson<any>(join(registryRoot, "scoring", "profiles", "basic-v2.json"));
  const score = calculateBasicScore(record, snapshot, profile, snapshot.asOf);
  assert.equal(score.status, "ranked");
  assert.equal(score.coverage, 1);
  assert.equal(score.score, 100);
  assert.equal(score.rankEligible, true);
  assert.equal(score.components.length, 5);
  assert.deepEqual(score, calculateBasicScore(record, snapshot, profile, snapshot.asOf));
});

test("missing and stale inputs reduce coverage without treating unknown as zero", async () => {
  const { record, snapshot } = scoreFixture();
  const profile = await readJson<any>(join(registryRoot, "scoring", "profiles", "basic-v2.json"));
  snapshot.records[record.id].activityAgeDays = { value: null, status: "missing", observedAt: null, source: "none", scope: "project", method: "not-collected", reason: "No qualifying observation." };
  const score = calculateBasicScore(record, snapshot, profile, snapshot.asOf);
  assert.equal(score.status, "provisional");
  assert.equal(score.coverage, 0.65);
  assert.equal(score.score, 100);
  assert.equal(score.components[0].contribution, 0);
  assert.equal(score.components[0].status, "missing");

  snapshot.records[record.id].activityAgeDays = observed(1, "2026-11-01");
  const staleScore = calculateBasicScore(record, snapshot, profile, snapshot.asOf);
  assert.equal(staleScore.components[0].status, "stale");
  assert.equal(staleScore.status, "provisional");
  assert.equal(staleScore.score, 100);
});

test("cohorts below the configured size cannot show ordinal ranks", async () => {
  const { record, snapshot } = scoreFixture();
  const profile = await readJson<any>(join(registryRoot, "scoring", "profiles", "basic-v2.json"));
  const score = calculateBasicScore(record, snapshot, profile, snapshot.asOf);
  const ranking = buildRankings([score], [record], 3);
  const cohort = ranking.cohorts["basic-v2:server-software:java"];
  assert.equal(cohort.eligible, false);
  assert.equal(cohort.entries[0].rank, null);
});

test("records without a GitHub repository are unranked and score as not applicable", async () => {
  const { record, snapshot } = scoreFixture();
  const recordWithoutRepository = { ...record, links: {} };
  const profile = await readJson<any>(join(registryRoot, "scoring", "profiles", "basic-v2.json"));
  const score = calculateBasicScore(recordWithoutRepository, snapshot, profile, snapshot.asOf);
  assert.equal(score.status, "not-applicable");
  assert.equal(score.rankEligible, false);
  assert.equal(score.score, null);
  assert.match(score.rankReason, /verified GitHub primary repository/);
});

test("incomplete lower-bound commit scans are excluded from coverage and comparable activity ranks", async () => {
  const { record, snapshot } = scoreFixture();
  const profile = await readJson<any>(join(registryRoot, "scoring", "profiles", "basic-v2.json"));
  snapshot.records[record.id].commitsLast90Days = {
    ...observed(100, snapshot.asOf),
    method: "Lower bound: 100 commits were scanned; the commit leaderboard omits this incomplete count.",
  };
  const score = calculateBasicScore(record, snapshot, profile, snapshot.asOf);
  assert.equal(score.status, "provisional");
  assert.equal(score.coverage, 0.85);
  assert.equal(score.components.at(-1)?.status, "incomplete");
  assert.equal(score.rankEligible, true);
});

test("metric snapshot checksum detects tampering and missing files only bootstrap empty state", async () => {
  const snapshot = makeEmptySnapshot("2026-12-09", ["fixture"]);
  assert.equal(await verifySnapshot(snapshot), true);
  snapshot.records.fixture.githubStars.value = 12;
  assert.equal(await verifySnapshot(snapshot), false);

  const dir = await mkdtemp(join(tmpdir(), "registry-metrics-"));
  try {
    const path = snapshotPath(dir);
    const empty = await loadSnapshotOrEmpty(path, "2026-12-09", ["fixture"], registryRoot);
    assert.equal(empty.records.fixture.githubStars.status, "missing");
    await import("node:fs/promises").then(({ mkdir }) => mkdir(join(dir, ".state"), { recursive: true }));
    await writeFile(path, "not json");
    await assert.rejects(() => loadSnapshotOrEmpty(path, "2026-12-09", ["fixture"], registryRoot), SyntaxError);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("snapshot sealing restores a valid checksum", async () => {
  const snapshot: MetricSnapshot = makeEmptySnapshot("2026-12-09", []);
  snapshot.generatedAt = "2026-12-09T12:00:00Z";
  sealSnapshot(snapshot);
  assert.equal(await verifySnapshot(snapshot), true);
});
