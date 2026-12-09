import { Ajv2020 } from "ajv/dist/2020.js";
import { readFile, readdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export type JsonObject = Record<string, any>;

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const validDate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
};

export async function readJson<T = JsonObject>(file: string): Promise<T> {
  return JSON.parse(await readFile(file, "utf8")) as T;
}

function createRegistryValidator() {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: true });
  ajv.addFormat("date", { type: "string", validate: validDate });
  ajv.addFormat("date-time", {
    type: "string",
    validate: (value: string) => /^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value)),
  });
  ajv.addFormat("uri", { type: "string", validate: (value: string) => URL.canParse(value) });
  return ajv;
}

export async function validateAgainstSchema(schemaName: string, value: unknown, base = root): Promise<string[]> {
  const schema = await readJson(join(base, "schemas", schemaName));
  const validate = createRegistryValidator().compile(schema);
  return validate(value) ? [] : formatAjvErrors(schemaName, validate.errors);
}

export async function loadRegistry(base = root) {
  const schemaDir = join(base, "schemas");
  const softwareSchema = await readJson(join(schemaDir, "software.schema.json"));
  const taxonomySchema = await readJson(join(schemaDir, "taxonomy.schema.json"));
  const manifestSchema = await readJson(join(schemaDir, "manifest.schema.json"));
  const ajv = createRegistryValidator();
  const validateSoftware = ajv.compile(softwareSchema);
  const validateTaxonomy = ajv.compile(taxonomySchema);
  const validateManifest = ajv.compile(manifestSchema);
  const dataDir = join(base, "data");
  const manifest = await readJson(join(dataDir, "manifest.json"));
  const failures: string[] = [];

  if (!validateManifest(manifest)) failures.push(...formatAjvErrors("data/manifest.json", validateManifest.errors));

  const taxonomyNames = ["editions", "categories", "statuses", "relationships"];
  const taxonomies: Record<string, JsonObject> = {};
  for (const name of taxonomyNames) {
    const file = join(dataDir, "taxonomy", `${name}.json`);
    const taxonomy = await readJson(file);
    taxonomies[name] = taxonomy;
    if (!validateTaxonomy(taxonomy)) failures.push(...formatAjvErrors(`data/taxonomy/${name}.json`, validateTaxonomy.errors));
    if (taxonomy.kind !== name) failures.push(`data/taxonomy/${name}.json: kind must match its filename`);
  }

  const fileNames = (await readdir(join(dataDir, "software"))).filter((name) => name.endsWith(".json")).sort();
  const declaredPaths = [...manifest.records].map((path: string) => path.replace(/^software\//, "")).sort();
  if (JSON.stringify(fileNames) !== JSON.stringify(declaredPaths)) {
    failures.push("data/manifest.json: records must exactly match data/software/*.json");
  }
  const records: JsonObject[] = [];
  for (const fileName of fileNames) {
    const record = await readJson(join(dataDir, "software", fileName));
    records.push(record);
    if (!validateSoftware(record)) failures.push(...formatAjvErrors(`data/software/${fileName}`, validateSoftware.errors));
    if (record.id !== fileName.slice(0, -5)) failures.push(`data/software/${fileName}: stable ID must match the filename`);
  }

  failures.push(...await checkRegistryIntegrity(records, manifest, taxonomies, base));
  return { root: base, manifest, records, taxonomies, failures };
}

function formatAjvErrors(file: string, errors: any[] | null | undefined): string[] {
  return (errors ?? []).map((error) => `${file}${error.instancePath || ""}: ${error.message ?? "schema validation failed"}`);
}

async function checkRegistryIntegrity(records: JsonObject[], manifest: JsonObject, taxonomies: Record<string, JsonObject>, base: string): Promise<string[]> {
  const failures: string[] = [];
  const idSet = new Set<string>();
  const nameOwners = new Map<string, string>();
  const repositoryOwners = new Map<string, string>();
  const sourceByRecord = new Map<string, Set<string>>();
  const policyTextFiles: string[] = [];
  const ruleIds = new Set<string>();
  const idPattern = /\b((?:INC|FRK|IDN|CLS|LIF|ARC|EVD|REV|AUT|STO|SEC)-\d{3})\b/g;

  const policyDir = join(base, "policies");
  for (const file of await readdir(policyDir)) {
    if (file.endsWith(".md")) policyTextFiles.push(await readFile(join(policyDir, file), "utf8"));
  }
  for (const text of policyTextFiles) {
    for (const match of text.matchAll(idPattern)) ruleIds.add(match[1]);
  }

  const allowedEditions = new Set(taxonomies.editions.values.map((value: JsonObject) => value.id));
  const allowedCategories = new Set(taxonomies.categories.values.map((value: JsonObject) => value.id));
  const graph = new Map<string, string[]>();

  for (const record of records) {
    if (idSet.has(record.id)) failures.push(`duplicate software ID ${record.id}`);
    idSet.add(record.id);
    const identities = [record.name, ...record.aliases].map((value: string) => value.trim().toLocaleLowerCase("en-US"));
    for (const identity of identities) {
      const prior = nameOwners.get(identity);
      if (prior && prior !== record.id) failures.push(`identity "${identity}" is shared by ${prior} and ${record.id}`);
      nameOwners.set(identity, record.id);
    }
    if (!hasValidPrimaryEdition(record)) failures.push(`${record.id}: primaryEdition must match the listed editions`);
    if (!record.categories.includes(record.primaryCategory)) failures.push(`${record.id}: primaryCategory must be in categories`);
    for (const edition of record.editions) if (!allowedEditions.has(edition)) failures.push(`${record.id}: unknown edition ${edition}`);
    for (const category of record.categories) if (!allowedCategories.has(category)) failures.push(`${record.id}: unknown category ${category}`);

    const sources = new Set<string>(record.sources.map((source: JsonObject) => source.id as string));
    sourceByRecord.set(record.id, sources);
    const usedSources: string[] = [
      ...record.lifecycle.sourceIds,
      ...(record.license?.sourceIds ?? []),
      ...(record.projectStart?.sourceIds ?? []),
      ...(record.firstRelease?.sourceIds ?? []),
      ...Object.values(record.links).flatMap((link: any) => Array.isArray(link) ? link.map((item: JsonObject) => item.sourceId) : link?.sourceId ? [link.sourceId] : []),
      ...record.relationships.flatMap((relation: JsonObject) => relation.sourceIds),
      ...(record.capabilities ?? []).flatMap((feature: JsonObject) => feature.sourceIds),
      ...(record.compatibility?.directions ?? []).flatMap((direction: JsonObject) => direction.sourceIds),
    ];
    for (const sourceId of usedSources) if (!sources.has(sourceId)) failures.push(`${record.id}: references missing source ${sourceId}`);
    for (const relation of record.relationships) {
      if (relation.target.softwareId) {
        if (relation.target.softwareId === record.id) failures.push(`${record.id}: self relationship is not valid`);
        if (["fork-of", "derived-from", "successor-of"].includes(relation.type)) {
          graph.set(record.id, [...(graph.get(record.id) ?? []), relation.target.softwareId]);
        }
      }
    }
    for (const repository of record.links.repositories ?? []) {
      const parsed = new URL(repository.url);
      let identity = `${parsed.hostname.toLowerCase()}${parsed.pathname.replace(/\/$/, "").replace(/\.git$/, "")}`.toLowerCase();
      if (parsed.hostname.toLowerCase() === "github.com") identity = `github.com${parsed.pathname.replace(/\/$/, "").replace(/\.git$/, "")}`.toLowerCase();
      const prior = repositoryOwners.get(identity);
      if (prior && prior !== record.id) failures.push(`repository identity ${identity} is shared by ${prior} and ${record.id}`);
      repositoryOwners.set(identity, record.id);
    }
    for (const ruleId of record.listing.ruleIds) if (!ruleIds.has(ruleId)) failures.push(`${record.id}: unknown policy rule ${ruleId}`);
  }

  for (const id of manifest.stableIds) if (!idSet.has(id)) failures.push(`manifest stable ID ${id} has no record`);
  for (const id of idSet) if (!manifest.stableIds.includes(id)) failures.push(`record ${id} is absent from manifest stableIds`);

  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (id: string, path: string[]) => {
    if (visiting.has(id)) {
      failures.push(`inheritance cycle: ${[...path, id].join(" -> ")}`);
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    for (const target of graph.get(id) ?? []) if (idSet.has(target)) visit(target, [...path, id]);
    visiting.delete(id);
    visited.add(id);
  };
  for (const id of idSet) visit(id, []);
  return failures;
}

export function assertNoFailures(failures: string[]): void {
  if (failures.length > 0) throw new Error(failures.map((failure) => `- ${failure}`).join("\n"));
}

export function getProjectRepository(record: JsonObject): { owner: string; repo: string } | null {
  const primary = (record.links.repositories ?? []).find((item: JsonObject) => item.role === "primary");
  if (!primary) return null;
  const url = new URL(primary.url);
  if (url.hostname !== "github.com") return null;
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts.length !== 2 || !/^[A-Za-z0-9_.-]+$/.test(parts[0]) || !/^[A-Za-z0-9_.-]+$/.test(parts[1])) return null;
  return { owner: parts[0], repo: parts[1].replace(/\.git$/, "") };
}

export function hasValidPrimaryEdition(record: JsonObject): boolean {
  if (record.primaryEdition !== "multi-edition") return record.editions.includes(record.primaryEdition);
  const concreteEditions = record.editions.filter((edition: string) => !["unknown", "edition-independent", "multi-edition"].includes(edition));
  return concreteEditions.length > 1;
}

export function repositoryUrl(record: JsonObject): string | null {
  const repository = getProjectRepository(record);
  return repository ? `https://github.com/${repository.owner}/${repository.repo}` : null;
}

export async function validateOnly(base = root): Promise<string[]> {
  const { failures } = await loadRegistry(base);
  return failures;
}

export const registryRoot = root;
