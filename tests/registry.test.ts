import assert from "node:assert/strict";
import { test } from "node:test";
import { getProjectRepository, hasValidPrimaryEdition } from "../scripts/lib/registry.ts";

test("multi-edition records identify more than one concrete edition", () => {
  assert.equal(hasValidPrimaryEdition({ primaryEdition: "multi-edition", editions: ["java", "bedrock"] }), true);
  assert.equal(hasValidPrimaryEdition({ primaryEdition: "multi-edition", editions: ["java"] }), false);
  assert.equal(hasValidPrimaryEdition({ primaryEdition: "java", editions: ["java", "bedrock"] }), true);
});

test("records without repository links do not enter GitHub collection", () => {
  assert.equal(getProjectRepository({ links: {} }), null);
  assert.deepEqual(getProjectRepository({ links: { repositories: [{ role: "primary", url: "https://github.com/example/project" }] } }), { owner: "example", repo: "project" });
});
