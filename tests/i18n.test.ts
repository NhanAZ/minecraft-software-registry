import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { test } from "node:test";

type Dictionary = Record<string, unknown>;
const root = resolve(process.cwd());
const dictionaries = Object.fromEntries(["en", "vi"].map((locale) => [
  locale,
  JSON.parse(readFileSync(join(root, "website", "src", "i18n", "messages", `${locale}.json`), "utf8")) as Dictionary,
])) as Record<"en" | "vi", Dictionary>;

function flatten(value: unknown, prefix = "", output = new Map<string, string>()): Map<string, string> {
  assert.equal(typeof value, "object", `${prefix || "dictionary"} must be an object`);
  assert.notEqual(value, null, `${prefix || "dictionary"} must not be null`);
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof child === "string") output.set(path, child);
    else flatten(child, path, output);
  }
  return output;
}

const english = flatten(dictionaries.en);
const vietnamese = flatten(dictionaries.vi);

test("English and Vietnamese dictionaries have the same complete key structure", () => {
  assert.deepEqual([...vietnamese.keys()].sort(), [...english.keys()].sort());
});

test("paired translations use the same interpolation variables", () => {
  const variables = (text: string) => [...text.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((match) => match[1]).sort();
  for (const [key, value] of english) {
    assert.deepEqual(variables(vietnamese.get(key)!), variables(value), key);
  }
});

test("all published taxonomy values have English and Vietnamese labels", () => {
  const taxonomyDirectory = join(root, "data", "taxonomy");
  const taxonomyFiles = readdirSync(taxonomyDirectory).filter((file) => file.endsWith(".json"));
  for (const file of taxonomyFiles) {
    const taxonomy = JSON.parse(readFileSync(join(taxonomyDirectory, file), "utf8")) as { values: { id: string }[] };
    for (const { id } of taxonomy.values) {
      assert.ok(english.has(`labels.values.${id}`), `${file} value ${id} has no English label`);
      assert.ok(vietnamese.has(`labels.values.${id}`), `${file} value ${id} has no Vietnamese label`);
    }
  }
});

test("every software summary has an English source and a distinct Vietnamese translation", () => {
  const recordsDirectory = join(root, "data", "software");
  const sourceRecords = readdirSync(recordsDirectory).filter((file) => file.endsWith(".json")).map((file) => {
    const record = JSON.parse(readFileSync(join(recordsDirectory, file), "utf8")) as { id: string; summary: string };
    return record;
  });
  const englishRecords = dictionaries.en.softwareRecords as Record<string, { summary: string }>;
  const vietnameseRecords = dictionaries.vi.softwareRecords as Record<string, { summary: string }>;
  assert.deepEqual(Object.keys(englishRecords).sort(), sourceRecords.map((record) => record.id).sort());
  assert.deepEqual(Object.keys(vietnameseRecords).sort(), sourceRecords.map((record) => record.id).sort());
  for (const record of sourceRecords) {
    assert.equal(englishRecords[record.id].summary, record.summary, `${record.id} keeps the canonical English summary`);
    assert.ok(vietnameseRecords[record.id].summary.trim(), `${record.id} has a Vietnamese summary`);
    assert.notEqual(vietnameseRecords[record.id].summary, englishRecords[record.id].summary, `${record.id} is translated`);
  }
});

test("curated detail reasons and relationship summaries are localized for every software record", () => {
  const recordsDirectory = join(root, "data", "software");
  const sourceRecords = readdirSync(recordsDirectory).filter((file) => file.endsWith(".json")).map((file) =>
    JSON.parse(readFileSync(join(recordsDirectory, file), "utf8")) as {
      id: string;
      listing: { reason: string };
      lifecycle: { reason: string; history: { reason: string }[] };
      relationships: { differenceSummary: string }[];
    },
  );
  const englishRecords = dictionaries.en.recordContent as Record<string, {
    listingReason: string;
    lifecycleReason: string;
    historyReasons: string[];
    relationshipSummaries: string[];
  }>;
  const vietnameseRecords = dictionaries.vi.recordContent as typeof englishRecords;
  assert.deepEqual(Object.keys(englishRecords).sort(), sourceRecords.map((record) => record.id).sort());
  assert.deepEqual(Object.keys(vietnameseRecords).sort(), sourceRecords.map((record) => record.id).sort());

  for (const source of sourceRecords) {
    const en = englishRecords[source.id];
    const vi = vietnameseRecords[source.id];
    assert.equal(en.listingReason, source.listing.reason, `${source.id} English listing reason stays canonical`);
    assert.equal(en.lifecycleReason, source.lifecycle.reason, `${source.id} English lifecycle reason stays canonical`);
    assert.deepEqual(en.historyReasons, source.lifecycle.history.map((event) => event.reason ?? ""), `${source.id} English history stays canonical`);
    assert.deepEqual(en.relationshipSummaries, source.relationships.map((relation) => relation.differenceSummary ?? ""), `${source.id} English relationships stay canonical`);
    for (const [field, sourceValues, translatedValues] of [
      ["listing reason", [source.listing.reason], [vi.listingReason]],
      ["lifecycle reason", [source.lifecycle.reason], [vi.lifecycleReason]],
      ["history reason", source.lifecycle.history.map((event) => event.reason ?? ""), vi.historyReasons],
      ["relationship summary", source.relationships.map((relation) => relation.differenceSummary ?? ""), vi.relationshipSummaries],
    ] as const) {
      assert.equal(translatedValues.length, sourceValues.length, `${source.id} ${field} array shape`);
      sourceValues.forEach((value, index) => {
        if (value) {
          assert.ok(translatedValues[index].trim(), `${source.id} ${field} ${index} is translated`);
          assert.notEqual(translatedValues[index], value, `${source.id} ${field} ${index} is not left in English`);
        }
      });
    }
  }
});
