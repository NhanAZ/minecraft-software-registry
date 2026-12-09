import assert from "node:assert/strict";
import { test } from "node:test";
import { quarterFor, quarterIssueBody } from "../scripts/lib/quarter.ts";

test("quarter markers use UTC calendar boundaries", () => {
  assert.deepEqual(quarterFor(new Date("2026-03-31T23:59:59Z")), { year: 2026, quarter: 1, marker: "2026-Q1" });
  assert.deepEqual(quarterFor(new Date("2026-04-01T00:00:00Z")), { year: 2026, quarter: 2, marker: "2026-Q2" });
  assert.deepEqual(quarterFor(new Date("2026-12-31T23:59:59Z")), { year: 2026, quarter: 4, marker: "2026-Q4" });
});

test("quarter issue tracker has an idempotency marker, flexible tasks, and branch-aware instructions", () => {
  const body = quarterIssueBody(2026, 4, "https://github.com/acme/registry", "main");
  assert.match(body, /<!-- registry-quarter: 2026-Q4 -->/);
  assert.match(body, /no minimum addition quota/i);
  assert.match(body, /blob\/main\/AGENTS\.md/);
});
