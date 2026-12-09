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
  if (component.inputMetric === "commitsLast90Days" && metric.method.includes("Lower bound:")) return { value: null, status: "incomplete", source: metric.source, observedAt: metric.observedAt, method: metric.method };
  const ttl = profile.ttlDays[component.inputMetric] ?? 14;
  if (metric.status !== "ok" || !fresh(metric, ttl, asOf)) return { value: null, status: metric.status === "ok" ? "stale" : metric.status, source: metric.source, observedAt: metric.observedAt, method: metric.method };
  if (component.id === "repositoryAge") {
    if (typeof metric.value !== "string") return { value: null, status: "invalid", source: metric.source, observedAt: metric.observedAt, method: "repository-created-at-is-not-a-string" };
    const value = ageInDays(asOf, metric.value);
    return value === null ? { value: null, status: "invalid", source: metric.source, observedAt: metric.observedAt, method: "repository-created-at-is-in-the-future-or-invalid" } : { value, status: "ok", source: metric.source, observedAt: metric.observedAt, method: "days-since-primary-repository-created. This is not project age." };
  }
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
    return { softwareId: record.id, profile: profile.profile, methodologyVersion: profile.methodologyVersion, asOf, coverage: 0, status: "not-applicable", score: null, minimum: 0, maximum: 100, rankEligible: false, rankReason: "This profile only compares software with a verified GitHub primary repository.", components: [] };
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
  const rankEligible = status === "ranked" || status === "provisional";
  const rankReason = status === "ranked"
    ? "Eligible with full fresh metric coverage. The score is not a software quality or lifecycle rating."
    : status === "provisional"
      ? `Ranked provisionally from ${Math.round(coverage * 100)} percent of the metric weight. Missing inputs are omitted and observed weights are rescaled.`
      : `Not ranked because fresh data covers ${Math.round(coverage * 100)} percent of the weight; this profile requires at least ${Math.round(profile.minCoverageForProvisional * 100)} percent.`;
  const score = rankEligible && coverage > 0 ? Math.min(100, minimum / coverage) : null;
  return {
    softwareId: record.id,
    profile: profile.profile,
    methodologyVersion: profile.methodologyVersion,
    asOf,
    coverage,
    status,
    score,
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
  return { profile: "basic-v2", cohorts: rankings };
}

export function buildMetricLeaderboards(records: any[], snapshot: MetricSnapshot, asOf: string) {
  const metric = (record: any, key: string, ttl: number) => {
    const value = snapshot.records[record.id]?.[key] as Metric | undefined;
    return value && fresh(value, ttl, asOf) ? value : null;
  };
  const withRanks = (rows: any[]) => rows.map((row, index) => ({ rank: index + 1, ...row }));
  const popularity = records.flatMap((record) => {
    const stars = metric(record, "githubStars", 3);
    const forks = metric(record, "githubForks", 3);
    if (!stars || !forks || typeof stars.value !== "number" || typeof forks.value !== "number") return [];
    return [{ softwareId: record.id, stars: stars.value, forks: forks.value, observedAt: stars.observedAt, edition: record.primaryEdition, category: record.primaryCategory }];
  }).sort((a, b) => b.stars - a.stars || b.forks - a.forks || a.softwareId.localeCompare(b.softwareId));
  const developmentActivity = records.flatMap((record) => {
    const commits = metric(record, "commitsLast90Days", 2);
    const contributors = metric(record, "contributorsLast90Days", 2);
    const latestCommitAge = metric(record, "activityAgeDays", 2);
    if (!commits || !contributors || commits.method.includes("Lower bound:") || typeof commits.value !== "number" || typeof contributors.value !== "number") return [];
    return [{ softwareId: record.id, commitsLast90Days: commits.value, contributorsLast90Days: contributors.value, latestCommitAgeDays: latestCommitAge && typeof latestCommitAge.value === "number" ? latestCommitAge.value : null, observedAt: commits.observedAt, edition: record.primaryEdition, category: record.primaryCategory }];
  }).sort((a, b) => b.commitsLast90Days - a.commitsLast90Days || b.contributorsLast90Days - a.contributorsLast90Days || (a.latestCommitAgeDays ?? Number.MAX_SAFE_INTEGER) - (b.latestCommitAgeDays ?? Number.MAX_SAFE_INTEGER) || a.softwareId.localeCompare(b.softwareId));
  const downloads = records.flatMap((record) => {
    const downloads = metric(record, "latestReleaseDownloads", 14);
    const releaseDate = metric(record, "latestReleasePublishedAt", 14);
    if (!downloads || !releaseDate || typeof downloads.value !== "number" || typeof releaseDate.value !== "string") return [];
    const age = ageInDays(asOf, releaseDate.value);
    if (age === null) return [];
    return [{ softwareId: record.id, latestReleaseAssetDownloads: downloads.value, releaseTag: snapshot.records[record.id]?.latestReleaseTag?.value ?? null, latestReleaseAgeDays: age, observedAt: downloads.observedAt, edition: record.primaryEdition, category: record.primaryCategory }];
  }).sort((a, b) => b.latestReleaseAssetDownloads - a.latestReleaseAssetDownloads || a.latestReleaseAgeDays - b.latestReleaseAgeDays || a.softwareId.localeCompare(b.softwareId));
  const trends = records.flatMap((record) => {
    const points = snapshot.history.filter((point) => point.period === "daily" && point.asOf >= subtractDays(asOf, 30) && point.records[record.id]);
    const stars = points.filter((point) => typeof point.records[record.id].githubStars === "number");
    const forks = points.filter((point) => typeof point.records[record.id].githubForks === "number");
    const first = stars[0];
    const last = stars.at(-1);
    if (!first || !last || Date.parse(`${last.asOf}T00:00:00Z`) - Date.parse(`${first.asOf}T00:00:00Z`) < 7 * 86_400_000) return [];
    const startStars = first.records[record.id].githubStars;
    const endStars = last.records[record.id].githubStars;
    if (typeof startStars !== "number" || typeof endStars !== "number") return [];
    const firstFork = forks[0];
    const lastFork = forks.at(-1);
    const startForks = firstFork?.records[record.id].githubForks;
    const endForks = lastFork?.records[record.id].githubForks;
    const forksChange = typeof startForks === "number" && typeof endForks === "number" ? endForks - startForks : null;
    return [{ softwareId: record.id, starsAtStart: startStars, starsAtEnd: endStars, starsChange: endStars - startStars, forksChange, periodStart: first.asOf, periodEnd: last.asOf, edition: record.primaryEdition, category: record.primaryCategory }];
  }).filter((entry) => entry.starsChange > 0).sort((a, b) => b.starsChange - a.starsChange || (b.forksChange ?? -1) - (a.forksChange ?? -1) || a.softwareId.localeCompare(b.softwareId));

  return {
    asOf,
    methodologyVersion: "metrics-v1",
    popularity: { title: "GitHub popularity", sort: "stars descending, then forks descending", eligibleCount: popularity.length, entries: withRanks(popularity), limitation: "Counts compare public GitHub primary repositories only. Stars and forks indicate attention, not software quality. Projects on other hosts and closed-source projects have no comparable entry." },
    developmentActivity: { title: "Default branch development activity", sort: "human-authored commits over 90 days, then distinct named contributors", eligibleCount: developmentActivity.length, entries: withRanks(developmentActivity), limitation: "Counts default-branch commits and excludes accounts labeled [bot]. They do not prove code quality or maintenance intent. GitHub forks are excluded until the collector can isolate fork-specific commits from inherited history." },
    downloads: { title: "Latest release asset downloads", sort: "downloads descending, then latest release age", eligibleCount: downloads.length, entries: withRanks(downloads), limitation: "Lifetime GitHub asset download totals for each repository's latest published release. It does not include package registries, mirrors, or downloads before an asset was added, and values are not time-normalized." },
    trending: { title: "Growing GitHub stars", sort: "observed star increase over at least seven days", eligibleCount: trends.length, entries: withRanks(trends), limitation: "Only collected snapshots with a fresh observation are compared. No interpolation is used. It can take seven days of scheduled snapshots to populate." },
  };
}

function subtractDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() - days);
  return value.toISOString().slice(0, 10);
}
