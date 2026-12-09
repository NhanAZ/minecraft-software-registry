import { appendFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";

let base: string | null = null;
if (process.env.GITHUB_EVENT_PATH) {
  const event = JSON.parse(await (await import("node:fs/promises")).readFile(process.env.GITHUB_EVENT_PATH, "utf8"));
  if (event.pull_request?.base?.sha) base = event.pull_request.base.sha;
  else if (event.before && !/^0+$/.test(event.before)) base = event.before;
}
if (base && !/^[a-f0-9]{40,64}$/i.test(base)) throw new Error("Comparison revision is not a valid Git SHA.");
const names = base ? execFileSync("git", ["diff", "--name-only", `${base}...HEAD`], { encoding: "utf8" }).trim().split(/\r?\n/).filter(Boolean) : [];
const numstat = base ? execFileSync("git", ["diff", "--numstat", `${base}...HEAD`], { encoding: "utf8" }).trim().split(/\r?\n/).filter(Boolean) : [];
const section = (label: string, predicate: (name: string) => boolean) => ({ label, files: names.filter(predicate) });
const summary = [
  section("Records", (name) => name.startsWith("data/software/")),
  section("Lifecycle changes", (name) => name.startsWith("data/software/")),
  section("Policies", (name) => name.startsWith("policies/")),
  section("Scoring", (name) => name.startsWith("scoring/") || name.startsWith("scripts/lib/score")),
  section("Workflows", (name) => name.startsWith(".github/workflows/")),
  section("Dependencies", (name) => /(^|\/)(package\.json|pnpm-lock\.yaml)$/.test(name)),
  section("Other", (name) => !["data/software/", "policies/", "scoring/", ".github/workflows/"].some((prefix) => name.startsWith(prefix)) && !/(^|\/)(package\.json|pnpm-lock\.yaml)$/.test(name)),
];
const totalChangedBytes = numstat.reduce((sum, line) => {
  const [added, removed] = line.split("\t");
  return sum + (Number(added) || 0) + (Number(removed) || 0);
}, 0);
const markdown = `## Change summary\n\nCompared files: ${names.length}. Changed text lines: ${totalChangedBytes}.\n\n${summary.map((item) => `### ${item.label}\n\n${item.files.length ? item.files.map((name) => `- \`${name}\``).join("\n") : "None."}`).join("\n\n")}\n\nReview factual changes against sources. File classification does not establish editorial approval.\n`;
console.log(markdown);
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, markdown, "utf8");
