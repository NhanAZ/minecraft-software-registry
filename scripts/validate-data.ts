import { loadRegistry } from "./lib/registry.ts";
import { readJson } from "./lib/registry.ts";
import { join } from "node:path";
import { readdir, readFile } from "node:fs/promises";

const { root, failures, records } = await loadRegistry();
const cases = await readJson<{ cases: { id: string; ruleIds: string[]; expected: string }[] }>(join(root, "tests", "policy-cases", "cases.json"));
const seenCases = new Set<string>();
const policyRuleIds = new Set<string>();
const policyDirectory = join(root, "policies");
for (const file of await readdir(policyDirectory)) {
  if (!file.endsWith(".md")) continue;
  const text = await readFile(join(policyDirectory, file), "utf8");
  for (const match of text.matchAll(/\b((?:INC|FRK|IDN|CLS|LIF|ARC|EVD|REV|AUT|STO|SEC)-\d{3})\b/g)) policyRuleIds.add(match[1]);
}
const requiredCases = [
  "small-independent-server", "readme-roadmap-prototype", "cosmetic-fork", "narrow-useful-feature",
  "legacy-protocol-fork", "recognized-successor", "popular-clone", "closed-source-release",
  "archived-relocated-repository", "maintainer-discontinuation", "stable-slow-project",
  "one-inactivity-signal", "active-downstream", "historical-repository-gone", "api-404-or-timeout",
  "continuous-rename", "release-after-archive",
];
for (const item of cases.cases) {
  if (seenCases.has(item.id)) failures.push(`duplicate policy case ${item.id}`);
  seenCases.add(item.id);
  if (!item.expected || item.ruleIds.length === 0) failures.push(`policy case ${item.id} needs an expectation and rule IDs`);
  for (const ruleId of item.ruleIds) if (!policyRuleIds.has(ruleId)) failures.push(`policy case ${item.id} references unknown rule ${ruleId}`);
}
for (const required of requiredCases) if (!seenCases.has(required)) failures.push(`missing required policy case ${required}`);

if (failures.length > 0) {
  console.error(`Data validation failed with ${failures.length} issue(s):\n${failures.map((item) => `- ${item}`).join("\n")}`);
  process.exitCode = 1;
} else {
  console.log(`Validated ${records.length} production record(s), 4 taxonomies, manifest, provenance, relationships, and ${cases.cases.length} editorial examples.`);
  console.log("Editorial examples are guidance. They are not automatic acceptance decisions.");
}
