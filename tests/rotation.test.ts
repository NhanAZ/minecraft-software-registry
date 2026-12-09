import assert from "node:assert/strict";
import { test } from "node:test";
import { rotateRepositoryBatch } from "../scripts/lib/rotation.ts";

test("repository rotation covers every item across two bounded batches", () => {
  const records = Array.from({ length: 8 }, (_, index) => index);
  const first = rotateRepositoryBatch(records, "2026-12-09", 5);
  const second = rotateRepositoryBatch(records, "2026-12-10", 5);
  assert.equal(first.length, 5);
  assert.equal(second.length, 5);
  assert.deepEqual(new Set([...first, ...second]), new Set(records));
});

test("small repository lists are not reordered or duplicated", () => {
  assert.deepEqual(rotateRepositoryBatch(["a", "b"], "2026-12-09", 5), ["a", "b"]);
});

test("repository rotation rejects invalid dates and limits", () => {
  assert.throws(() => rotateRepositoryBatch(["a"], "not-a-date", 1), /ISO date/);
  assert.throws(() => rotateRepositoryBatch(["a"], "2026-12-09", 0), /positive integer/);
});
