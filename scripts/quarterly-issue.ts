import { appendFile } from "node:fs/promises";
import { quarterFor, quarterIssueBody } from "./lib/quarter.ts";

const dryRun = process.argv.slice(2).includes("--dry-run");
const date = process.env.REGISTRY_QUARTER_DATE ? new Date(`${process.env.REGISTRY_QUARTER_DATE}T00:00:00Z`) : new Date();
if (!Number.isFinite(date.valueOf())) throw new Error("REGISTRY_QUARTER_DATE must be an ISO calendar date.");
const quarter = quarterFor(date);
const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? "").split("/");
const branch = process.env.GITHUB_REF_NAME ?? "";
if (dryRun) {
  console.log(`Dry run. Quarter=${quarter.marker}, marker=<!-- registry-quarter: ${quarter.marker} -->, repository=${owner && repo ? `${owner}/${repo}` : "not configured"}. No network request or issue write was performed.`);
  process.exit(0);
}
if (!/^[A-Za-z0-9_.-]+$/.test(owner ?? "") || !/^[A-Za-z0-9_.-]+$/.test(repo ?? "")) throw new Error("GITHUB_REPOSITORY is missing or invalid.");
if (!/^[A-Za-z0-9_.\/-]+$/.test(branch) || branch.includes("..")) throw new Error("GITHUB_REF_NAME is missing or invalid.");
const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error("GITHUB_TOKEN is required in the trusted quarterly workflow.");
const apiBase = (process.env.GITHUB_API_URL ?? "https://api.github.com").replace(/\/$/, "");
const server = (process.env.GITHUB_SERVER_URL ?? "https://github.com").replace(/\/$/, "");
const repositoryUrl = `${server}/${owner}/${repo}`;
const marker = `<!-- registry-quarter: ${quarter.marker} -->`;

try {
  const issues = await listIssues();
  const existing = issues.filter((issue) => !issue.pull_request && typeof issue.body === "string" && issue.body.includes(marker));
  if (existing.length > 0) {
    if (existing.length > 1) console.warn(`::warning::Found ${existing.length} existing issues for ${quarter.marker}. No duplicate was created.`);
    const message = `Quarter ${quarter.marker} already has an issue (#${existing[0].number}, state ${existing[0].state}). No issue was created.`;
    console.log(message);
    await summarize(message);
    process.exit(0);
  }

  await ensureLabel("quarterly-research", "315C36", "Quarterly registry research and audit tracking.");
  await ensureLabel("agent-task", "6E8B5A", "A maintainer may assign evidence-based agent work.");
  const title = `Quarterly Registry Research & Audit - ${quarter.marker}`;
  const body = quarterIssueBody(quarter.year, quarter.quarter, repositoryUrl, branch);
  const created = await api(`/repos/${owner}/${repo}/issues`, { method: "POST", body: JSON.stringify({ title, body, labels: ["quarterly-research", "agent-task"] }) });
  const message = `Created the quarterly issue for ${quarter.marker} as #${created.number}.`;
  console.log(message);
  await summarize(message);
} catch (error) {
  const detail = error instanceof Error ? error.message : "Unknown GitHub API error.";
  const message = `Quarterly issue check failed. No success is reported. ${detail} Check that Issues are enabled and the workflow token has issues: write.`;
  console.error(`::warning::${message}`);
  await summarize(message);
  process.exitCode = 1;
}

async function listIssues(): Promise<any[]> {
  const collected: any[] = [];
  let next: string | null = `${apiBase}/repos/${owner}/${repo}/issues?state=all&per_page=100`;
  let pages = 0;
  while (next) {
    pages += 1;
    if (pages > 100) throw new Error("Issue pagination exceeded the 100-page safety limit.");
    const response = await apiUrl(next);
    if (!Array.isArray(response.data)) throw new Error("GitHub issues API returned an unexpected response.");
    collected.push(...response.data);
    next = response.next;
  }
  return collected;
}

async function ensureLabel(name: string, color: string, description: string) {
  try {
    await api(`/repos/${owner}/${repo}/labels/${encodeURIComponent(name)}`, { method: "GET" });
  } catch (error) {
    if (!(error instanceof HttpError) || error.status !== 404) throw error;
    try {
      await api(`/repos/${owner}/${repo}/labels`, { method: "POST", body: JSON.stringify({ name, color, description }) });
    } catch (createError) {
      if (!(createError instanceof HttpError) || createError.status !== 422) throw createError;
    }
  }
}

async function api(path: string, init: RequestInit = {}): Promise<any> {
  const url = new URL(path, `${apiBase}/`);
  if (url.origin !== new URL(apiBase).origin) throw new Error("GitHub API URL left the configured API origin.");
  const response = await fetch(url, { ...init, redirect: "manual", signal: AbortSignal.timeout(10_000), headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "minecraft-software-registry", ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers } });
  if (response.status < 200 || response.status >= 300) throw new HttpError(`GitHub API returned HTTP ${response.status}.`, response.status);
  return response.json();
}

async function apiUrl(url: string): Promise<{ data: any[]; next: string | null }> {
  const parsed = new URL(url);
  if (parsed.origin !== new URL(apiBase).origin) throw new Error("GitHub pagination link left the configured API origin.");
  const response = await fetch(parsed, { redirect: "manual", signal: AbortSignal.timeout(10_000), headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "minecraft-software-registry" } });
  if (response.status < 200 || response.status >= 300) throw new HttpError(`GitHub issues API returned HTTP ${response.status}.`, response.status);
  const length = Number(response.headers.get("content-length") ?? "0");
  if (length > 2_000_000) throw new Error("GitHub issues page exceeded the 2 MB safety cap.");
  const data = await response.json();
  const link = response.headers.get("link") ?? "";
  const nextMatch = link.match(/<([^>]+)>;\s*rel="next"/);
  return { data, next: nextMatch?.[1] ?? null };
}

async function summarize(message: string) {
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `## Quarterly issue\n\n${message}\n`, "utf8");
}

class HttpError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}
