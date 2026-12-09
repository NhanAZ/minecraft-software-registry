import en from "./messages/en.json" with { type: "json" };
import vi from "./messages/vi.json" with { type: "json" };

export type Locale = "en" | "vi";
export const locales: Locale[] = ["en", "vi"];
export const defaultLocale: Locale = "en";

const dictionaries: Record<Locale, Record<string, unknown>> = { en, vi };

export function messageTemplate(locale: Locale, key: string): string {
  let value: unknown = dictionaries[locale];
  for (const segment of key.split(".")) {
    if (typeof value !== "object" || value === null || !(segment in value)) {
      throw new Error(`Missing ${locale} translation key: ${key}`);
    }
    value = (value as Record<string, unknown>)[segment];
  }
  if (typeof value !== "string") throw new Error(`Translation key is not a string: ${key}`);
  return value;
}

export function isLocale(value: string | undefined): value is Locale {
  return value === "en" || value === "vi";
}

export function message(locale: Locale, key: string, values: Record<string, string | number> = {}): string {
  const value = messageTemplate(locale, key);
  return value.replace(/\{([a-zA-Z0-9_]+)\}/g, (_match, name: string) => {
    if (!(name in values)) throw new Error(`Missing interpolation value "${name}" for ${locale}.${key}`);
    return String(values[name]);
  });
}

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US").format(value);
}

export function formatDate(value: string | null | undefined, locale: Locale): string {
  if (!value) return message(locale, "common.notVerified");
  if (/^[0-9]{4}$/.test(value)) return value;
  const dateValue = /^[0-9]{4}-[0-9]{2}$/.test(value) ? `${value}-01T00:00:00.000Z` : value;
  const parsed = new Date(dateValue);
  if (!Number.isFinite(parsed.valueOf())) return message(locale, "common.notVerified");
  const options: Intl.DateTimeFormatOptions = /^[0-9]{4}-[0-9]{2}$/.test(value)
    ? { month: "short", year: "numeric", timeZone: "UTC" }
    : { dateStyle: "medium", timeZone: "UTC" };
  return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", options).format(parsed);
}

export function taxonomyLabel(value: string, locale: Locale): string {
  const key = `labels.values.${value}`;
  try { return message(locale, key); } catch { return value.split("-").map((part) => part[0]?.toUpperCase() + part.slice(1)).join(" "); }
}

export function localizedPath(locale: Locale, path = ""): string {
  const base = (import.meta as ImportMeta & { env: { BASE_URL: string } }).env.BASE_URL.replace(/\/$/, "");
  const clean = path.split("/").filter(Boolean).join("/");
  return `${base}/${locale}/${clean}${clean ? "/" : ""}`;
}

export function pagePath(locale: Locale, path: string): string {
  const base = (import.meta as ImportMeta & { env: { BASE_URL: string } }).env.BASE_URL.replace(/\/$/, "");
  const clean = path.split("/").filter(Boolean).join("/");
  if (clean.startsWith("api/") || clean === "llms.txt" || /^licenses\/[A-Z0-9-]+\.txt$/.test(clean) || clean === "sitemap.xml" || clean === "robots.txt") {
    return `${base}/${clean}`;
  }
  return localizedPath(locale, clean);
}

export function localeSwitchPath(locale: Locale, pathname: string): string {
  const base = (import.meta as ImportMeta & { env: { BASE_URL: string } }).env.BASE_URL.replace(/\/$/, "");
  const relative = pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
  const withoutLocale = relative.replace(/^\/(?:en|vi)(?=\/|$)/, "").replace(/^\//, "");
  return localizedPath(locale, withoutLocale);
}
