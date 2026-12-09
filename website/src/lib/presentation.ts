import type { SourceRecord } from "./data.js";
import { readable } from "./urls.js";

export const lifecycles = ["active", "maintained", "on-hold", "dormant", "presumed-abandoned", "discontinued", "unknown"];
export const historical = ["discontinued", "presumed-abandoned"];

export const collator = new Intl.Collator("en", { sensitivity: "base" });
export const number = new Intl.NumberFormat("en");
export function label(value: string): string {
  const labels: Record<string, string> = {
    "server-software": "Server software",
    "on-hold": "On hold",
    "presumed-abandoned": "Presumed abandoned",
    "open-source": "Open source",
    "source-available": "Source available",
    "closed-source": "Closed source",
    "not-applicable": "Not applicable",
  };
  return labels[value] ?? readable(value);
}
export function list(values: string[], format = label): string {
  return values.length ? values.map(format).join(", ") : "Unknown";
}
export function options(all: string, values: Iterable<string>, format = label) {
  return [{ value: "", label: all }, ...Array.from(new Set(values), (value) => ({ value, label: format(value) }))];
}

export function httpsUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function lineageFamilies(records: SourceRecord[]) {
  const known = new Map(records.map((record) => [record.id, record]));
  const parents = new Map<string, string>();
  function root(id: string): string {
    let current = id;
    let parent = parents.get(current);
    while (parent !== undefined) {
      current = parent;
      parent = parents.get(current);
    }
    return current;
  }
  for (const record of records) {
    for (const relation of record.relationships) {
      if (!["fork-of", "derived-from", "successor-of"].includes(relation.type)) continue;
      const target = relation.target.softwareId ?? httpsUrl(relation.target.url);
      if (!target) continue;
      const child = root(record.id);
      const parent = root(target);
      if (child !== parent) parents.set(child, parent);
    }
  }

  const groups = new Map<string, SourceRecord[]>();
  for (const record of records) {
    const key = root(record.id);
    const group = groups.get(key) ?? [];
    group.push(record);
    groups.set(key, group);
  }
  return [...groups].filter(([, members]) => members.length > 1).map(([key, members]) => {
    const record = known.get(key);
    const external = URL.canParse(key) ? new URL(key) : null;
    return {
      value: record?.id ?? members[0].id,
      label: record ? `${record.name} family` : external?.pathname.split("/").filter(Boolean).at(-1) ?? external?.hostname ?? key,
      members,
    };
  }).sort((left, right) => collator.compare(left.label, right.label));
}
