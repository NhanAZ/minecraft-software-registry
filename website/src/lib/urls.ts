import { formatDate, formatNumber, type Locale } from "../i18n/index.js";

export function sitePath(path: string): string {
  const base = (import.meta as ImportMeta & { env: { BASE_URL: string } }).env.BASE_URL.replace(/\/$/, "");
  const parts = path.split("/").filter(Boolean);
  const clean = parts.length === 0 ? "/" : `/${parts.join("/")}${path.endsWith("/") ? "/" : ""}`;
  return `${base}${clean}`;
}

export function displayDate(value: string | null | undefined, locale: Locale = "en"): string {
  return formatDate(value, locale);
}

export function displayNumber(value: number, locale: Locale = "en"): string {
  return formatNumber(value, locale);
}

export function readable(value: string): string {
  return value.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}
