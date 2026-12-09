import { Ajv2020 } from "ajv/dist/2020.js";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { registryRoot, readJson } from "./registry.ts";

export type MetricStatus = "ok" | "missing" | "not-applicable" | "stale" | "error";
export type Metric = {
  value: number | string | boolean | null;
  status: MetricStatus;
  observedAt: string | null;
  source: string;
  scope: string;
  window?: string | null;
  method: string;
  reason?: string;
};
export type RecordMetrics = Record<string, Metric>;
export type MetricSnapshot = {
  schemaVersion: "1.0.0";
  runId: string | null;
  sourceCommit: string | null;
  asOf: string;
  generatedAt: string;
  lastSuccessfulSync: string | null;
  records: Record<string, RecordMetrics>;
  history: { period: "daily" | "weekly" | "monthly"; asOf: string; records: Record<string, { githubStars: number | null; githubForks: number | null }> }[];
  errors: { softwareId: string; source: string; attemptedAt: string; reason: string }[];
  integrity: { algorithm: "sha256"; value: string };
};

export function missingMetric(reason = "No successful observation has been collected."): Metric {
  return { value: null, status: "missing", observedAt: null, source: "none", scope: "project", method: "not-collected", reason };
}

export function emptyRecordMetrics(): RecordMetrics {
  return {
    githubStars: missingMetric(),
    githubForks: missingMetric(),
    githubSubscribers: missingMetric("Subscriber count has not been collected."),
    githubOpenIssues: missingMetric("Open issue count has not been collected."),
    githubOpenPullRequests: missingMetric("Open pull request count has not been collected."),
    repoCreatedAt: missingMetric("Repository creation does not establish project start."),
    repoPushedAt: missingMetric("Push time is not a qualifying activity metric."),
    repoArchived: missingMetric("Repository state has not been observed."),
    repoIsFork: missingMetric("Repository lineage has not been observed."),
    releaseCount: missingMetric("Published release count has not been collected."),
    latestReleaseDownloads: missingMetric("Latest release asset downloads have not been collected."),
    contributorCount: missingMetric("Repository contributor count has not been collected."),
    commitsLast90Days: missingMetric("Default branch commit activity has not been collected."),
    contributorsLast90Days: missingMetric("Recent default branch contributors have not been collected."),
    latestHumanCommitAt: missingMetric("No named non-bot default-branch commit has been collected."),
    latestReleaseTag: missingMetric("No official release observation has been collected."),
    latestReleasePublishedAt: missingMetric("No official release date has been collected."),
    activityAgeDays: missingMetric("No qualifying project-specific activity observation exists."),
  };
}

export function makeEmptySnapshot(asOf: string, records: string[]): MetricSnapshot {
  const snapshot: MetricSnapshot = {
    schemaVersion: "1.0.0",
    runId: null,
    sourceCommit: null,
    asOf,
    generatedAt: `${asOf}T00:00:00.000Z`,
    lastSuccessfulSync: null,
    records: Object.fromEntries(records.map((id) => [id, emptyRecordMetrics()])),
    history: [],
    errors: [],
    integrity: { algorithm: "sha256", value: "0".repeat(64) },
  };
  return sealSnapshot(snapshot);
}

export function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

function checksum(snapshot: MetricSnapshot): string {
  const { integrity: _integrity, ...payload } = snapshot;
  return createHash("sha256").update(stableJson(payload)).digest("hex");
}

export function sealSnapshot(snapshot: MetricSnapshot): MetricSnapshot {
  snapshot.integrity = { algorithm: "sha256", value: checksum(snapshot) };
  return snapshot;
}

export async function verifySnapshot(snapshot: unknown, base = registryRoot): Promise<boolean> {
  const schema = await readJson(join(base, "schemas", "metrics.schema.json"));
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  ajv.addFormat("date", { type: "string", validate: (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00Z`)) });
  ajv.addFormat("date-time", { type: "string", validate: (value: string) => Number.isFinite(Date.parse(value)) });
  const validate = ajv.compile(schema);
  if (!validate(snapshot)) return false;
  const candidate = snapshot as MetricSnapshot;
  return candidate.integrity.value === checksum(candidate);
}

export async function loadSnapshot(path: string, base = registryRoot): Promise<MetricSnapshot> {
  const raw = JSON.parse(await readFile(path, "utf8")) as unknown;
  if (!(await verifySnapshot(raw, base))) throw new Error(`Snapshot failed schema or checksum verification: ${path}`);
  return raw as MetricSnapshot;
}

export async function loadSnapshotOrEmpty(path: string, asOf: string, recordIds: string[], base = registryRoot): Promise<MetricSnapshot> {
  let body: string;
  try {
    body = await readFile(path, "utf8");
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") return makeEmptySnapshot(asOf, recordIds);
    throw error;
  }
  const raw = JSON.parse(body) as unknown;
  if (!(await verifySnapshot(raw, base))) throw new Error(`Snapshot failed schema or checksum verification: ${path}`);
  return raw as MetricSnapshot;
}

export function metricValue(snapshot: MetricSnapshot, softwareId: string, key: string): Metric | undefined {
  return snapshot.records[softwareId]?.[key];
}

export function snapshotPath(base = registryRoot): string {
  return join(base, ".state", "metrics-state.json");
}
