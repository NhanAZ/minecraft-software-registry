import type { Metric, MetricSnapshot } from "./metrics.ts";

type Component = {
  id: string;
  weight: number;
  halfLifeDays?: number;
  cap?: number;
  inputMetric: string;
};
type Profile = {
  profile: string;
  methodologyVersion: string;
  minCoverageForProvisional: number;
  requiredCoverage: number;
  minCohortSize: number;
  ttlDays: Record<string, number>;
  components: Component[];
};

export function normalize(value: number, cap: number): number {
  if (!Number.isFinite(value) || value < 0 || !Number.isFinite(cap) || cap <= 0) throw new Error("Normalization inputs must be finite and non-negative with a positive cap.");
  return Math.min(1, Math.log1p(value) / Math.log1p(cap));
}

export function recency(days: number, halfLifeDays: number): number {
  if (!Number.isFinite(days) || days < 0 || !Number.isFinite(halfLifeDays) || halfLifeDays <= 0) throw new Error("Recency inputs must be finite and non-negative with a positive half-life.");
  return 2 ** (-days / halfLifeDays);
}

export function ageInDays(asOf: string, eventDate: string): number | null {
  const end = Date.parse(`${asOf}T00:00:00.000Z`);
  const eventDay = eventDate.slice(0, 10);
  const start = Date.parse(`${eventDay}T00:00:00.000Z`);
  if (!Number.isFinite(end) || !Number.isFinite(start) || start > end) return null;
  return Math.floor((end - start) / 86_400_000);
}

function fresh(metric: Metric | undefined, ttlDays: number, asOf: string): metric is Metric {
  if (!metric || metric.status !== "ok" || metric.observedAt === null) return false;
  const age = ageInDays(asOf, metric.observedAt);
  return age !== null && age <= ttlDays;
}

function deriveInput(component: Component, record: any, snapshot: MetricSnapshot, profile: Profile, asOf: string): { value: number | null; status: string; source: string | null; observedAt: string | null; method: string } {
  if (component.id === "projectAge") {
    if (!record.projectStart || record.projectStart.precision !== "day") return { value: null, status: "missing", source: null, observedAt: null, method: "requires-verified-day-precision-projectStart" };
    const value = ageInDays(asOf, record.projectStart.value);
    return value === null ? { value: null, status: "invalid", source: null, observedAt: null, method: "projectStart-is-in-the-future-or-invalid" } : { value, status: "ok", source: "curated-projectStart", observedAt: record.lastReviewedAt, method: "verified-project-start-date" };
  }

  const metric = snapshot.records[record.id]?.[component.inputMetric] as Metric | undefined;
  if (!metric) return { value: null, status: "missing", source: null, observedAt: null, method: "metric-not-present" };
  if (metric.status === "not-applicable") return { value: null, status: "not-applicable", source: metric.source, observedAt: metric.observedAt, method: metric.method };
  const ttl = profile.ttlDays[component.inputMetric] ?? 14;
  if (metric.status !== "ok" || !fresh(metric, ttl, asOf)) return { value: null, status: metric.status === "ok" ? "stale" : metric.status, source: metric.source, observedAt: metric.observedAt, method: metric.method };
  if (component.inputMetric === "latestReleasePublishedAt") {
    if (typeof metric.value !== "string") return { value: null, status: "invalid", source: metric.source, observedAt: metric.observedAt, method: "release-date-is-not-a-string" };
    const value = ageInDays(asOf, metric.value);
    return value === null ? { value: null, status: "invalid", source: metric.source, observedAt: metric.observedAt, method: "release-date-is-invalid-or-future" } : { value, status: "ok", source: metric.source, observedAt: metric.observedAt, method: "days-since-latest-official-release" };
  }
  if (typeof metric.value !== "number" || !Number.isFinite(metric.value) || metric.value < 0) return { value: null, status: "invalid", source: metric.source, observedAt: metric.observedAt, method: "metric-value-is-invalid" };
  return { value: metric.value, status: "ok", source: metric.source, observedAt: metric.observedAt, method: metric.method };
}

export function calculateBasicScore(record: any, snapshot: MetricSnapshot, profile: Profile, asOf: string) {
  const githubPrimary = (record.links.repositories ?? []).some((item: any) => item.role === "primary" && new URL(item.url).hostname === "github.com");
  if (!githubPrimary) {
    return { softwareId: record.id, profile: profile.profile, methodologyVersion: profile.methodologyVersion, asOf, coverage: 0, status: "not-applicable", score: null, minimum: 0, maximum: 100, rankEligible: false, rankReason: "The basic-v1 profile requires a verified GitHub primary repository.", components: [] };
  }
  const totalWeight = profile.components.reduce((sum, component) => sum + component.weight, 0);
  if (totalWeight !== 100) throw new Error(`Profile ${profile.profile} weights total ${totalWeight}, expected 100.`);
  let covered = 0;
  let minimum = 0;
  const components = profile.components.map((component) => {
    const input = deriveInput(component, record, snapshot, profile, asOf);
    if (input.status !== "ok" || input.value === null) {
      return { id: component.id, weight: component.weight, input: input.value, contribution: 0, status: input.status, method: input.method, source: input.source, observedAt: input.observedAt };
    }
    const contribution = component.halfLifeDays ? component.weight * recency(input.value, component.halfLifeDays) : component.weight * normalize(input.value, component.cap ?? 1);
    covered += component.weight;
    minimum += contribution;
    return { id: component.id, weight: component.weight, input: input.value, contribution, status: "ok", method: input.method, source: input.source, observedAt: input.observedAt };
  });
  const coverage = covered / totalWeight;
  const status = coverage === profile.requiredCoverage ? "ranked" : coverage >= profile.minCoverageForProvisional ? "provisional" : "insufficient-data";
  const lifecycleEligible = ["active", "maintained"].includes(record.lifecycle.status);
  const listingEligible = record.listing.level === "independent";
  const rankEligible = status === "ranked" && lifecycleEligible && listingEligible;
  let rankReason = "Eligible for a cohort rank.";
  if (status !== "ranked") rankReason = coverage >= profile.minCoverageForProvisional ? "Provisional coverage is below 100 percent." : "Insufficient fresh metric coverage.";
  else if (!listingEligible) rankReason = "Only independent listings enter the default current leaderboard.";
  else if (!lifecycleEligible) rankReason = `Canonical lifecycle is ${record.lifecycle.status}.`;
  return {
    softwareId: record.id,
    profile: profile.profile,
    methodologyVersion: profile.methodologyVersion,
    asOf,
    coverage,
    status,
    score: status === "ranked" ? minimum : null,
    minimum,
    maximum: Math.min(100, minimum + totalWeight - covered),
    rankEligible,
    rankReason,
    components,
  };
}

export function buildRankings(scores: any[], records: any[], minCohortSize: number) {
  const recordById = new Map(records.map((record) => [record.id, record]));
  const cohorts = new Map<string, any[]>();
  for (const score of scores) {
    if (!score.rankEligible) continue;
    const record = recordById.get(score.softwareId);
    if (!record) continue;
    const key = `${score.profile}:${record.primaryCategory}:${record.primaryEdition}`;
    cohorts.set(key, [...(cohorts.get(key) ?? []), score]);
  }
  const rankings = Object.fromEntries([...cohorts.entries()].map(([key, members]) => {
    const sorted = [...members].sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.softwareId.localeCompare(b.softwareId));
    const eligible = sorted.length >= minCohortSize;
    let previous: number | null = null;
    let rank = 0;
    const entries = sorted.map((score, index) => {
      const rounded = Number((score.score ?? 0).toFixed(6));
      if (previous !== rounded) rank = index + 1;
      previous = rounded;
      return { softwareId: score.softwareId, rank: eligible ? rank : null, score: score.score, asOf: score.asOf };
    });
    return [key, { eligible, reason: eligible ? "" : `Cohort has fewer than ${minCohortSize} rank-eligible records.`, entries }];
  }));
  return { profile: "basic-v1", cohorts: rankings };
}
