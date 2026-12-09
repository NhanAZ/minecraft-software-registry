import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { assertNoFailures, loadRegistry, readJson, validateAgainstSchema } from "./lib/registry.ts";
import { emptyRecordMetrics, loadSnapshotOrEmpty, sealSnapshot, snapshotPath, verifySnapshot, type MetricSnapshot } from "./lib/metrics.ts";
import { buildMetricLeaderboards, buildRankings, calculateBasicScore } from "./lib/score-basic.ts";
import { resolveSiteConfig, sitePath } from "./lib/site.ts";

const registry = await loadRegistry();
assertNoFailures(registry.failures);
const profile = await readJson<any>(join(registry.root, "scoring", "profiles", "basic-v2.json"));
const liveStatePath = snapshotPath(registry.root);
const snapshot: MetricSnapshot = await loadSnapshotOrEmpty(
  liveStatePath,
  process.env.REGISTRY_AS_OF ?? registry.manifest.seededAt,
  registry.records.map((record) => record.id),
  registry.root,
);

const activeIds = new Set(registry.records.map((record) => record.id));
snapshot.records = Object.fromEntries(registry.records.map((record) => [record.id, snapshot.records[record.id] ?? emptyRecordMetrics()]));
snapshot.history = snapshot.history.map((entry) => ({
  ...entry,
  records: Object.fromEntries(Object.entries(entry.records).filter(([id]) => activeIds.has(id))),
}));
sealSnapshot(snapshot);
if (!(await verifySnapshot(snapshot, registry.root))) throw new Error("Generated observation state failed its schema or checksum check.");

const scores = registry.records.map((record) => calculateBasicScore(record, snapshot, profile, snapshot.asOf));
const scoreChecks = await Promise.all(scores.map(async (score) => ({ score, failures: await validateAgainstSchema("score.schema.json", score, registry.root) })));
const scoreFailures = scoreChecks.flatMap(({ score, failures }) => failures.map((failure) => `${score.softwareId}: ${failure}`));
if (scoreFailures.length > 0) throw new Error(`Generated scores failed schema validation:\n${scoreFailures.map((failure) => `- ${failure}`).join("\n")}`);
const rankings = buildRankings(scores, registry.records, profile.minCohortSize);
const leaderboards = buildMetricLeaderboards(registry.records, snapshot, snapshot.asOf);
const leaderboardCounts = {
  popularity: leaderboards.popularity.eligibleCount,
  developmentActivity: leaderboards.developmentActivity.eligibleCount,
  downloads: leaderboards.downloads.eligibleCount,
  trending: leaderboards.trending.eligibleCount,
};
const index = registry.records.map((record) => ({
  id: record.id,
  name: record.name,
  aliases: record.aliases,
  summary: record.summary,
  editions: record.editions,
  primaryEdition: record.primaryEdition,
  categories: record.categories,
  primaryCategory: record.primaryCategory,
  languages: record.languages,
  tags: record.tags,
  listingLevel: record.listing.level,
  lifecycleStatus: record.lifecycle.status,
  relationshipTypes: record.relationships.map((item: { type: string }) => item.type),
})).sort((a, b) => a.name.localeCompare(b.name));
const statusCounts = Object.fromEntries(["active", "maintained", "on-hold", "dormant", "presumed-abandoned", "discontinued", "unknown"].map((status) => [status, registry.records.filter((record) => record.lifecycle.status === status).length]));
const categoryCounts = Object.fromEntries([...new Set(registry.records.map((record) => record.primaryCategory))].sort().map((category) => [category, registry.records.filter((record) => record.primaryCategory === category).length]));
const editionCounts = Object.fromEntries([...new Set(registry.records.map((record) => record.primaryEdition))].sort().map((edition) => [edition, registry.records.filter((record) => record.primaryEdition === edition).length]));
const metricStatusCounts: Record<string, number> = {};
for (const recordMetrics of Object.values(snapshot.records)) {
  for (const metric of Object.values(recordMetrics)) metricStatusCounts[metric.status] = (metricStatusCounts[metric.status] ?? 0) + 1;
}

const candidates = new Map<string, any>();
for (const error of snapshot.errors) {
  const key = `${error.softwareId}:source-error`;
  candidates.set(key, { key, softwareId: error.softwareId, reasonClass: "source-error", status: "open", observedAt: error.attemptedAt, reason: error.reason, source: error.source });
}
for (const record of registry.records) {
  if (!record.lifecycle.lastMeaningfulActivity) {
    const primaryRepository = record.links.repositories?.find((repository: any) => repository.role === "primary")?.url;
    const source = primaryRepository ?? record.links.website?.url ?? record.sources[0]?.url ?? "none";
    const key = `${record.id}:lifecycle-review:missing-meaningful-activity`;
    candidates.set(key, {
      key,
      softwareId: record.id,
      reasonClass: "lifecycle-review",
      status: "open",
      observedAt: record.lifecycle.reviewedAt,
      reason: "No source-backed last meaningful activity date is stored. Check project-specific source changes, releases, official notices, and successor repositories; do not copy repository push time or a raw commit date without reviewing what changed.",
      source,
    });
  }
  const archived = snapshot.records[record.id]?.repoArchived;
  if (archived?.status === "ok" && archived.value === true) {
    const key = `${record.id}:repository-archived`;
    candidates.set(key, { key, softwareId: record.id, reasonClass: "repository-archived", status: "open", observedAt: archived.observedAt, reason: "The primary repository reports an archived flag. Verify relocation and project continuity before any lifecycle decision.", source: archived.source });
  }
  const activity = snapshot.records[record.id]?.activityAgeDays;
  const fastCycle = record.categories.some((category: string) => ["server-software", "proxy", "protocol-bridge", "mod-loader", "protocol-library"].includes(category));
  const dormantThreshold = fastCycle ? 180 : 365;
  if (activity?.status === "ok" && typeof activity.value === "number" && activity.value >= dormantThreshold && record.lifecycle.status !== "discontinued") {
    const key = `${record.id}:lifecycle-review:stale-activity`;
    candidates.set(key, { key, softwareId: record.id, reasonClass: "lifecycle-review", status: "open", observedAt: activity.observedAt, reason: `The latest named non-bot default-branch commit is ${activity.value} days old, beyond the ${dormantThreshold}-day review threshold for this category. Review project announcements, release activity, repository moves, and support before changing lifecycle.`, source: activity.source });
  }
  if (activity?.status === "ok" && typeof activity.value === "number" && activity.value <= 30 && ["on-hold", "dormant", "presumed-abandoned", "discontinued"].includes(record.lifecycle.status)) {
    const key = `${record.id}:lifecycle-review:possible-revival`;
    candidates.set(key, { key, softwareId: record.id, reasonClass: "possible-revival", status: "open", observedAt: activity.observedAt, reason: `A named non-bot default-branch commit was observed ${activity.value} days ago. Verify that this is sustained, project-specific work before changing the historical lifecycle record.`, source: activity.source });
  }
}

const generatedAt = new Date().toISOString();
const site = resolveSiteConfig();
const apiDir = join(registry.root, ".generated", "api", "v1");
await mkdir(apiDir, { recursive: true });
const stats = {
  uniqueSoftware: registry.records.length,
  lifecycle: statusCounts,
  primaryCategory: categoryCounts,
  primaryEdition: editionCounts,
  metricObservationStatus: metricStatusCounts,
  scoreStatus: Object.fromEntries(["ranked", "provisional", "insufficient-data", "not-applicable"].map((status) => [status, scores.filter((score) => score.status === status).length])),
  reviewCandidateCount: candidates.size,
  leaderboardCounts,
  lastSuccessfulSync: snapshot.lastSuccessfulSync,
  metricsAsOf: snapshot.asOf,
};

const payloads: Record<string, unknown> = {
  "index.json": index,
  "search-index.json": index.map((record) => ({ id: record.id, name: record.name, aliases: record.aliases, summary: record.summary, tags: record.tags })),
  "metrics-state.json": snapshot,
  "rankings/basic-v2.json": { profile: profile.profile, methodologyVersion: profile.methodologyVersion, asOf: snapshot.asOf, scores, rankings, note: "Scores describe a limited activity and interest profile. They are not quality ratings." },
  "rankings/basic-v1.json": { profile: "basic-v1", deprecated: true, replacement: "rankings/basic-v2.json", note: "The original strict profile is retired. This endpoint contains no scores; use the replacement profile." },
  "leaderboards.json": leaderboards,
  "statistics.json": stats,
  "review-candidates.json": { generatedAt, candidateCount: candidates.size, candidates: [...candidates.values()].sort((a, b) => a.key.localeCompare(b.key)) },
};
const endpointLinks = {
  manifest: sitePath("api/v1/manifest.json", site.basePath),
  index: sitePath("api/v1/index.json", site.basePath),
  searchIndex: sitePath("api/v1/search-index.json", site.basePath),
  software: sitePath("api/v1/software/<id>.json", site.basePath),
  metrics: sitePath("api/v1/metrics-state.json", site.basePath),
  rankings: sitePath("api/v1/rankings/basic-v2.json", site.basePath),
  leaderboards: sitePath("api/v1/leaderboards.json", site.basePath),
  statistics: sitePath("api/v1/statistics.json", site.basePath),
  reviewCandidates: sitePath("api/v1/review-candidates.json", site.basePath),
  schemas: {
    software: sitePath("api/v1/schemas/software.schema.json", site.basePath),
    taxonomy: sitePath("api/v1/schemas/taxonomy.schema.json", site.basePath),
    manifest: sitePath("api/v1/schemas/manifest.schema.json", site.basePath),
    metrics: sitePath("api/v1/schemas/metrics.schema.json", site.basePath),
    score: sitePath("api/v1/schemas/score.schema.json", site.basePath),
    reviewReport: sitePath("api/v1/schemas/review-report.schema.json", site.basePath),
  },
  repositoryUrl: site.repository ? `https://github.com/${site.repository}` : null,
};

for (const [file, payload] of Object.entries(payloads)) await writeJson(join(apiDir, file), payload);
const checksums: Record<string, { sha256: string; bytes: number }> = {};
for (const file of Object.keys(payloads)) {
  const bytes = await readFile(join(apiDir, file));
  checksums[file] = { sha256: createHash("sha256").update(bytes).digest("hex"), bytes: bytes.byteLength };
}
const buildManifest = {
  ...registry.manifest,
  build: {
    sourceCommit: process.env.GITHUB_SHA ?? null,
    generatedAt,
    methodologyVersion: profile.methodologyVersion,
    metricsAsOf: snapshot.asOf,
    lastSuccessfulSync: snapshot.lastSuccessfulSync,
    basePath: site.basePath,
    siteUrl: site.siteUrl || null,
    defaultBranch: process.env.GITHUB_REF_NAME ?? null,
    endpoints: endpointLinks,
    checksums,
  },
};
const manifestFailures = await validateAgainstSchema("manifest.schema.json", buildManifest, registry.root);
if (manifestFailures.length > 0) throw new Error(`Generated manifest failed schema validation:\n${manifestFailures.map((failure) => `- ${failure}`).join("\n")}`);
await writeJson(join(apiDir, "manifest.json"), buildManifest);
const llms = [
  "# Minecraft Software Registry",
  "",
  "> An independent, read-only directory of Minecraft software. Not affiliated with Mojang or Microsoft.",
  "",
  `- [Explore the registry](${sitePath("explore/", site.basePath)})`,
  `- [Open data and API paths](${sitePath("open-data/", site.basePath)})`,
  `- [Machine-readable manifest](${endpointLinks.manifest})`,
  `- [Compact software index](${endpointLinks.index})`,
  `- [Metrics leaderboards](${endpointLinks.leaderboards})`,
  `- [Scoring methodology](${sitePath("scoring/", site.basePath)})`,
  `- [Repository policies](${sitePath("about/", site.basePath)})`,
  "",
  "Scores are deterministic activity and interest indicators, not quality or safety ratings. Unknown data is not unsupported or zero.",
  "",
].join("\n");
await writeFile(join(registry.root, ".generated", "llms.txt"), llms, "utf8");
await writeJson(join(registry.root, ".generated", "manifest.json"), buildManifest);
await writeJson(join(registry.root, ".generated", "scores.json"), { profile: profile.profile, methodologyVersion: profile.methodologyVersion, asOf: snapshot.asOf, scores, rankings });
await writeJson(join(registry.root, ".generated", "statistics.json"), stats);
console.log(`Generated ${registry.records.length} records, ${scores.length} score explanations, ${candidates.size} review candidate(s), and ${Object.keys(payloads).length + 1} static API file(s).`);
console.log(`Metrics last succeeded at ${snapshot.lastSuccessfulSync ?? "never"}. Score date ${snapshot.asOf}. Site base ${site.basePath}.`);

async function writeJson(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  const temporaryPath = `${path}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  const { rename } = await import("node:fs/promises");
  await rename(temporaryPath, path);
}
