import type { SourceRecord } from "./data.js";
import { readable } from "./urls.js";
import { message, taxonomyLabel, type Locale } from "../i18n/index.js";

export const lifecycles = ["active", "maintained", "on-hold", "dormant", "presumed-abandoned", "discontinued", "unknown"];
export const historical = ["discontinued", "presumed-abandoned"];

export const collator = new Intl.Collator("en", { sensitivity: "base" });
export const number = new Intl.NumberFormat("en-US");
export function numberFor(locale: Locale) { return new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US"); }
export function label(value: string, locale: Locale = "en"): string {
  if (locale !== "en" || value in { "server-software": 1, "on-hold": 1, "presumed-abandoned": 1, "open-source": 1, "source-available": 1, "closed-source": 1, "not-applicable": 1 }) return taxonomyLabel(value, locale);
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
export function list(values: string[], format = label, locale: Locale = "en"): string {
  return values.length ? values.map((value) => format(value)).join(", ") : message(locale, "common.unknown");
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

export function lineageFamilies(records: SourceRecord[], locale: Locale = "en") {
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
      label: record ? message(locale, "common.softwareFamily", { name: record.name }) : external?.pathname.split("/").filter(Boolean).at(-1) ?? external?.hostname ?? key,
      members,
    };
  }).sort((left, right) => new Intl.Collator(locale === "vi" ? "vi-VN" : "en-US", { sensitivity: "base" }).compare(left.label, right.label));
}
