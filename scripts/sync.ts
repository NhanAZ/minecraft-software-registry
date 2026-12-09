import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { dirname } from "node:path";
import { assertNoFailures, getProjectRepository, loadRegistry, repositoryUrl, registryRoot } from "./lib/registry.ts";
import { emptyRecordMetrics, makeEmptySnapshot, sealSnapshot, snapshotPath, verifySnapshot, type MetricSnapshot } from "./lib/metrics.ts";
import { collectGitHubMetrics, fetchGitHubJson, fetchGitHubPage } from "./lib/github.ts";
import { resolveSiteConfig, sitePath } from "./lib/site.ts";

const args = new Set(process.argv.slice(2));
const modeIndex = process.argv.indexOf("--mode");
const mode = modeIndex >= 0 ? process.argv[modeIndex + 1] : process.env.REGISTRY_SYNC_MODE ?? "refresh-due";
if (!["publish", "refresh-due", "full-refresh"].includes(mode)) throw new Error("Mode must be publish, refresh-due, or full-refresh.");
if (args.has("--dry-run") && args.has("--live")) throw new Error("Choose either --dry-run or --live.");
const live = args.has("--live");
const dryRun = args.has("--dry-run") || !live;

const registry = await loadRegistry();
assertNoFailures(registry.failures);
const repos = registry.records.flatMap((record) => {
  const repository = getProjectRepository(record);
  return repository ? [{ record, repository, source: repositoryUrl(record) as string }] : [];
});
const maxRequests = mode === "full-refresh" ? 1_800 : 600;
const maxRepositoriesPerRun = Math.max(1, Math.floor(maxRequests / 11));
const maxProjectsThisRun = mode === "publish"
  ? 0
  : Math.min(repos.length, mode === "full-refresh" ? maxRepositoriesPerRun : Math.min(50, maxRepositoriesPerRun));
if (dryRun) {
  console.log(`Dry run. No network request or file write was performed. Mode=${mode}, GitHub repositories=${repos.length}, maximum projects this run=${maxProjectsThisRun}, planned upper bound=${maxProjectsThisRun * 11}/${maxRequests} requests.`);
  console.log(`Projects without a GitHub primary repository are excluded from this collector. Production records=${registry.records.length}.`);
  process.exit(0);
}

const token = process.env.GITHUB_TOKEN;
const now = new Date();
const asOf = now.toISOString().slice(0, 10);
const attemptedAt = now.toISOString();
let requests = 0;
let successes = 0;
let processedProjects = 0;
let dueProjectCount = 0;
const newErrors: MetricSnapshot["errors"] = [];
const snapshot = await restoreSnapshot(registry.records.map((record) => record.id));
snapshot.asOf = asOf;
snapshot.generatedAt = attemptedAt;
snapshot.runId = process.env.GITHUB_RUN_ID ?? null;
snapshot.sourceCommit = process.env.GITHUB_SHA ?? null;
snapshot.errors = [];

if (mode !== "publish") {
  const dueRepositories = (mode === "full-refresh" ? repos : repos.filter(({ record }) => hasDueMetrics(snapshot.records[record.id], now)))
    .sort((a, b) => oldestObservation(snapshot.records[a.record.id]) - oldestObservation(snapshot.records[b.record.id]) || a.record.id.localeCompare(b.record.id));
  dueProjectCount = dueRepositories.length;
  // A repository can need up to 11 logical requests (including five pages of recent commits).
  // Bound the batch before starting a project so the request ceiling cannot create partial records.
  // 50 daily projects finish a 150-project rotation in three scheduled runs.
  // Full refresh uses the larger request budget above to cover the whole set.
  const batchLimit = Math.min(mode === "full-refresh" ? dueRepositories.length : 50, maxRepositoriesPerRun, dueRepositories.length);
  const batch = dueRepositories.slice(0, batchLimit);
  for (const { record, repository, source } of batch) {
      if (requests + 11 > maxRequests) break;
      const result = await collectGitHubMetrics({
        owner: repository.owner,
        repo: repository.repo,
        source,
        attemptedAt,
        metrics: snapshot.records[record.id] ?? emptyRecordMetrics(),
        request: (path) => fetchGitHubJson(path, { token }),
        requestPage: (path) => fetchGitHubPage(path, { token }),
      });
      requests += result.requestCount;
      snapshot.records[record.id] = result.metrics;
      if (result.repositoryFetched) successes += 1;
      processedProjects += 1;
      for (const reason of result.errors) newErrors.push({ softwareId: record.id, source, attemptedAt, reason });
      if (processedProjects % 10 === 0 || processedProjects === batch.length) {
        console.log(`Progress: ${processedProjects}/${batch.length} projects processed, ${successes} successful, ${requests}/${maxRequests} logical requests, ${newErrors.length} source errors.`);
      }
      if (result.rateLimited) break;
  }
}

snapshot.errors = newErrors;
if (successes > 0) snapshot.lastSuccessfulSync = attemptedAt;
else if (newErrors.length > 0 && snapshot.lastSuccessfulSync === null) snapshot.lastSuccessfulSync = null;
if (successes > 0) snapshot.history = updateHistory(snapshot.history, snapshot.records, asOf);
sealSnapshot(snapshot);
if (!(await verifySnapshot(snapshot, registryRoot))) throw new Error("Collected state failed schema or integrity validation. No state was written.");
await atomicWrite(snapshotPath(), `${JSON.stringify(snapshot, null, 2)}\n`);
const statusCounts = Object.fromEntries(["ok", "missing", "stale", "error", "not-applicable"].map((status) => [status, Object.values(snapshot.records).flatMap((metrics) => Object.values(metrics)).filter((metric) => metric.status === status).length]));
const skipped = Math.max(0, dueProjectCount - successes);
const summary = `Observation sync ${newErrors.length ? "finished with source errors" : "finished"}. Mode=${mode}, due-projects=${dueProjectCount}, requests=${requests}/${maxRequests}, updated-projects=${successes}, pending-projects=${skipped}, errors=${newErrors.length}, history-points=${snapshot.history.length}.`;
console.log(summary);
console.log(JSON.stringify(statusCounts));
if (process.env.GITHUB_STEP_SUMMARY) {
  await writeFile(process.env.GITHUB_STEP_SUMMARY, `## Registry sync\n\n${summary}\n\nMetric statuses: ${JSON.stringify(statusCounts)}\n`, { flag: "a" });
}

async function restoreSnapshot(ids: string[]): Promise<MetricSnapshot> {
  try {
    const raw = JSON.parse(await readFile(snapshotPath(), "utf8")) as unknown;
    if (!(await verifySnapshot(raw, registryRoot))) throw new Error("The restored local metrics snapshot failed schema or checksum validation.");
    const snapshot = raw as MetricSnapshot;
    for (const id of ids) snapshot.records[id] ??= emptyRecordMetrics();
    return snapshot;
  } catch (error) {
    if (!(error && typeof error === "object" && "code" in error && error.code === "ENOENT")) throw error;
  }
  const restored = await restoreFromPublishedSite();
  if (restored) {
    for (const id of ids) restored.records[id] ??= emptyRecordMetrics();
    return restored;
  }
  return makeEmptySnapshot(asOf, ids);
}

async function restoreFromPublishedSite(): Promise<MetricSnapshot | null> {
  const site = resolveSiteConfig();
  if (!site.siteUrl) return null;
  const snapshotUrl = new URL(sitePath("api/v1/metrics-state.json", site.basePath), `${site.siteUrl}/`);
  const controller = AbortSignal.timeout(8_000);
  try {
    const response = await fetch(snapshotUrl, { method: "GET", redirect: "manual", signal: controller, headers: { Accept: "application/json" } });
    if (response.status !== 200 || response.url !== snapshotUrl.href) return null;
    const contentLength = Number(response.headers.get("content-length") ?? "0");
    if (contentLength > 3_000_000) throw new Error("Published state exceeds the 3 MB restore cap.");
    const body = await response.text();
    if (Buffer.byteLength(body) > 3_000_000) throw new Error("Published state exceeds the 3 MB restore cap.");
    const raw = JSON.parse(body) as unknown;
    return await verifySnapshot(raw, registryRoot) ? raw as MetricSnapshot : null;
  } catch (error) {
    console.warn(`Published snapshot restore was unavailable: ${error instanceof Error ? error.message : "request failed"}`);
    return null;
  }
}

function updateHistory(history: MetricSnapshot["history"], records: MetricSnapshot["records"], date: string): MetricSnapshot["history"] {
  const points = structuredClone(history);
  const sampleRecords = Object.fromEntries(Object.entries(records).map(([id, metrics]) => [id, {
    githubStars: isFreshToday(metrics.githubStars, date) && typeof metrics.githubStars?.value === "number" ? metrics.githubStars.value : null,
    githubForks: isFreshToday(metrics.githubForks, date) && typeof metrics.githubForks?.value === "number" ? metrics.githubForks.value : null,
  }]));
  const week = isoWeekKey(date);
  const month = date.slice(0, 7);
  const insert = (period: "daily" | "weekly" | "monthly", cutoff: number) => {
    const existingIndex = points.findIndex((point) => point.period === period && (period === "daily" ? point.asOf === date : period === "weekly" ? isoWeekKey(point.asOf) === week : point.asOf.slice(0, 7) === month));
    const point = { period, asOf: date, records: sampleRecords };
    if (existingIndex >= 0) points[existingIndex] = point;
    else points.push(point);
    const periodPoints = points.filter((entry) => entry.period === period).sort((a, b) => a.asOf.localeCompare(b.asOf)).slice(-cutoff);
    const retained = new Set(periodPoints);
    for (let index = points.length - 1; index >= 0; index -= 1) if (points[index].period === period && !retained.has(points[index])) points.splice(index, 1);
  };
  insert("daily", 30);
  insert("weekly", 26);
  insert("monthly", 24);
  return points.sort((a, b) => a.asOf.localeCompare(b.asOf) || a.period.localeCompare(b.period));
}

function isFreshToday(metric: MetricSnapshot["records"][string][string] | undefined, date: string): boolean {
  return metric?.status === "ok" && typeof metric.observedAt === "string" && metric.observedAt.slice(0, 10) === date;
}

function hasDueMetrics(metrics: MetricSnapshot["records"][string] | undefined, now: Date): boolean {
  if (!metrics) return true;
  const ttlDays: Record<string, number> = {
    githubStars: 3, githubForks: 3, githubSubscribers: 7, githubOpenIssues: 3, githubOpenPullRequests: 3,
    repoCreatedAt: 30, repoPushedAt: 3, repoArchived: 7, repoIsFork: 30,
    latestReleaseTag: 14, latestReleasePublishedAt: 14, latestReleaseDownloads: 14, releaseCount: 30,
    contributorCount: 30, latestHumanCommitAt: 1, activityAgeDays: 1, commitsLast90Days: 1, contributorsLast90Days: 1,
  };
  return Object.entries(ttlDays).some(([key, ttl]) => {
    const metric = metrics[key];
    if (!metric || metric.status === "stale" || metric.status === "error") return true;
    if (metric.status === "not-applicable") return false;
    if (metric.observedAt === null) return true;
    const observedAt = Date.parse(metric.observedAt);
    return !Number.isFinite(observedAt) || now.getTime() - observedAt >= ttl * 86_400_000;
  });
}

function oldestObservation(metrics: MetricSnapshot["records"][string] | undefined): number {
  if (!metrics) return 0;
  const observedAt = Object.values(metrics).flatMap((metric) => metric.observedAt ? [Date.parse(metric.observedAt)] : []);
  return observedAt.length ? Math.min(...observedAt.filter(Number.isFinite)) : 0;
}

function isoWeekKey(date: string): string {
  const value = new Date(`${date}T00:00:00.000Z`);
  const day = value.getUTCDay() || 7;
  value.setUTCDate(value.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(value.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((value.valueOf() - yearStart.valueOf()) / 86_400_000) + 1) / 7);
  return `${value.getUTCFullYear()}-${week}`;
}

async function atomicWrite(path: string, body: string) {
  await mkdir(dirname(path), { recursive: true });
  const temporary = `${path}.tmp`;
  await writeFile(temporary, body, "utf8");
  await rename(temporary, path);
}
