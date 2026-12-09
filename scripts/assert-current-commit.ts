import { readFile } from "node:fs/promises";

if (process.env.GITHUB_ACTIONS !== "true") {
  console.log("Skipped remote revision check outside GitHub Actions.");
} else {
  const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? "").split("/");
  const token = process.env.GITHUB_TOKEN;
  const sha = process.env.GITHUB_SHA;
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!owner || !repo || !token || !sha || !eventPath) throw new Error("Trusted workflow context is incomplete for revision check.");
  const event = JSON.parse(await readFile(eventPath, "utf8"));
  const branch = event.repository?.default_branch;
  if (typeof branch !== "string" || !/^[A-Za-z0-9_.\/-]+$/.test(branch) || branch.includes("..")) throw new Error("Default branch name is missing or invalid.");
  const apiRoot = process.env.GITHUB_API_URL ?? "https://api.github.com";
  const url = new URL(`/repos/${owner}/${repo}/commits/${encodeURIComponent(branch)}`, apiRoot);
  const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(10_000), headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "minecraft-software-registry" } });
  if (!response.ok) throw new Error(`Could not verify default branch revision. GitHub returned HTTP ${response.status}.`);
  const latest = await response.json();
  if (latest.sha !== sha) throw new Error("The default branch advanced during this build. The older source revision will not be deployed.");
  console.log("Source revision is still the default-branch head.");
}
