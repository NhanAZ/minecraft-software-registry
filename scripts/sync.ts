import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { dirname } from "node:path";
import { assertNoFailures, getProjectRepository, loadRegistry, repositoryUrl, registryRoot } from "./lib/registry.ts";
import { emptyRecordMetrics, makeEmptySnapshot, sealSnapshot, snapshotPath, verifySnapshot, type MetricSnapshot } from "./lib/metrics.ts";
import { collectGitHubMetrics, fetchGitHubJson } from "./lib/github.ts";
import { resolveSiteConfig, sitePath } from "./lib/site.ts";
import { rotateRepositoryBatch } from "./lib/rotation.ts";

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
if (dryRun) {
  console.log(`Dry run. No network request or file write was performed. Mode=${mode}, GitHub repositories=${repos.length}, planned upper bound=${mode === "publish" ? 0 : Math.min(repos.length * 2, 60)} requests.`);
  console.log(`Projects without a GitHub primary repository are excluded from this collector. Production records=${registry.records.length}.`);
  process.exit(0);
}

const token = process.env.GITHUB_TOKEN;
const now = new Date();
const asOf = now.toISOString().slice(0, 10);
const attemptedAt = now.toISOString();
const maxRequests = 60;
let requests = 0;
let successes = 0;
const newErrors: MetricSnapshot["errors"] = [];
const snapshot = await restoreSnapshot(registry.records.map((record) => record.id));
snapshot.asOf = asOf;
snapshot.generatedAt = attemptedAt;
snapshot.runId = process.env.GITHUB_RUN_ID ?? null;
snapshot.sourceCommit = process.env.GITHUB_SHA ?? null;
snapshot.errors = [];

if (mode !== "publish") {
  const due = mode === "full-refresh" || snapshot.lastSuccessfulSync?.slice(0, 10) !== asOf;
  if (due) {
    const batch = rotateRepositoryBatch(repos, asOf, Math.floor(maxRequests / 2));
    for (const { record, repository, source } of batch) {
      const result = await collectGitHubMetrics({
        owner: repository.owner,
        repo: repository.repo,
        source,
        attemptedAt,
        metrics: snapshot.records[record.id] ?? emptyRecordMetrics(),
        request: (path) => fetchGitHubJson(path, { token }),
      });
      requests += result.requestCount;
      snapshot.records[record.id] = result.metrics;
      if (result.repositoryFetched) successes += 1;
      for (const reason of result.errors) newErrors.push({ softwareId: record.id, source, attemptedAt, reason });
      if (result.rateLimited) break;
      if (requests >= maxRequests) break;
    }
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
const skipped = Math.max(0, repos.length - successes);
const summary = `Observation sync completed. Mode=${mode}, requests=${requests}/${maxRequests}, updated-projects=${successes}, skipped-projects=${skipped}, errors=${newErrors.length}, history-points=${snapshot.history.length}.`;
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
    githubStars: metrics.githubStars?.status === "ok" && typeof metrics.githubStars.value === "number" ? metrics.githubStars.value : null,
    githubForks: metrics.githubForks?.status === "ok" && typeof metrics.githubForks.value === "number" ? metrics.githubForks.value : null,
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
