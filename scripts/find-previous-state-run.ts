import { appendFile } from "node:fs/promises";

const token = process.env.GITHUB_TOKEN;
const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? "").split("/");
const currentRun = process.env.GITHUB_RUN_ID;
if (!token || !owner || !repo || !currentRun) throw new Error("Trusted workflow context is incomplete.");
const apiRoot = process.env.GITHUB_API_URL ?? "https://api.github.com";
const runs = await api(`/repos/${owner}/${repo}/actions/workflows/publish.yml/runs?status=success&per_page=50`);
let stateRunId = "";
for (const run of runs.workflow_runs ?? []) {
  if (String(run.id) === currentRun || run.conclusion !== "success") continue;
  const artifacts = await api(`/repos/${owner}/${repo}/actions/runs/${run.id}/artifacts?per_page=100`);
  const found = (artifacts.artifacts ?? []).some((artifact: any) => artifact.name === "registry-state" && artifact.expired === false);
  if (found) { stateRunId = String(run.id); break; }
}
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `run_id=${stateRunId}\n`, "utf8");
console.log(stateRunId ? `Found trusted state artifact in successful run ${stateRunId}.` : "No retained state artifact from a successful publish run was found. The workflow may restore from published Pages or bootstrap missing observations.");

async function api(path: string): Promise<any> {
  const url = new URL(path, `${apiRoot.replace(/\/$/, "")}/`);
  if (url.origin !== new URL(apiRoot).origin) throw new Error("GitHub API request left the configured API origin.");
  const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(10_000), headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "minecraft-software-registry" } });
  if (!response.ok) throw new Error(`GitHub API returned HTTP ${response.status}.`);
  const size = Number(response.headers.get("content-length") ?? "0");
  if (size > 2_000_000) throw new Error("GitHub API response exceeded the 2 MB safety cap.");
  return response.json();
}
