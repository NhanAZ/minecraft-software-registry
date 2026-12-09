import { readFileSync, readdirSync } from "node:fs";
import { resolve, join } from "node:path";
import type { MetricSnapshot } from "../../../scripts/lib/metrics.js";
import type { calculateBasicScore } from "../../../scripts/lib/score-basic.js";

export type BasicScore = ReturnType<typeof calculateBasicScore>;
type Cited = { sourceIds: string[] };
type DatedFact = { value: string; precision: "year" | "month" | "day" } & Cited;
type OfficialLink = { url: string; sourceId: string };
type Relationship = { type: string; target: { softwareId?: string; url?: string }; differenceSummary: string } & Cited;
type ScoreOutput = {
  profile: string;
  methodologyVersion: string;
  asOf: string;
  scores: BasicScore[];
  rankings: { cohorts: Record<string, { entries: { softwareId: string; rank: number | null }[] }> };
};

export type SourceRecord = {
  id: string;
  name: string;
  aliases: string[];
  summary: string;
  description?: string;
  authors?: { name: string; url?: string }[];
  projectStart?: DatedFact;
  firstRelease?: DatedFact;
  editions: string[];
  primaryEdition: string;
  categories: string[];
  primaryCategory: string;
  implementationBase: string;
  deliveryTypes: string[];
  languages: string[];
  tags: string[];
  sourceAvailability: string;
  license?: { expression: string; sourceIds: string[] } | null;
  maturity: string;
  pricing?: string;
  listing: { level: string; reason: string; ruleIds: string[]; policyVersion: string; reviewedAt: string };
  lifecycle: { status: string; confidence: string; reason: string; lastMeaningfulActivity: string | null; discontinuedAt: string | null; availability?: string; repositoryState?: string; sourceIds: string[]; reviewedAt: string; history: ({ date: string; event: string; reason: string } & Cited)[] };
  links: Partial<Record<"website" | "docs" | "downloads" | "community" | "issues" | "changelog", OfficialLink>> & {
    repositories?: (OfficialLink & { role: string })[];
  };
  compatibility?: { directions?: ({ clientEdition: string; serverEdition: string; status: string } & Cited)[]; minecraftVersions?: string[] };
  capabilities?: ({ name: string; status: string; versionScope?: string } & Cited)[];
  relationships: Relationship[];
  sources: { id: string; url: string; type: string; checkedAt: string; claims: string[]; note?: string }[];
  addedAt: string;
  lastReviewedAt: string;
};

const root = resolve(process.cwd());
const softwarePath = join(root, "data", "software");

export function getRecords(): SourceRecord[] {
  return readdirSync(softwarePath)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => JSON.parse(readFileSync(join(softwarePath, file), "utf8")) as SourceRecord)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getRecord(id: string): SourceRecord | undefined {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return undefined;
  const file = join(softwarePath, `${id}.json`);
  try {
    return JSON.parse(readFileSync(file, "utf8")) as SourceRecord;
  } catch {
    return undefined;
  }
}

export function getGenerated<T>(name: string): T {
  if (!/^(?:[a-z0-9-]+\/)*[a-z0-9-]+\.json$/.test(name)) throw new Error("Generated API file name is invalid.");
  return JSON.parse(readFileSync(join(root, ".generated", "api", "v1", name), "utf8")) as T;
}

export function getMetricState(): MetricSnapshot {
  return getGenerated("metrics-state.json");
}

export function getScores(): ScoreOutput {
  return JSON.parse(readFileSync(join(root, ".generated", "scores.json"), "utf8"));
}

export function repositoryUrl(): string | null {
  const repository = process.env.GITHUB_REPOSITORY;
  if (!repository || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) return null;
  return `https://github.com/${repository}`;
}
