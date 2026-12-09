export function sitePath(path: string): string {
  const base = (import.meta as ImportMeta & { env: { BASE_URL: string } }).env.BASE_URL.replace(/\/$/, "");
  const parts = path.split("/").filter(Boolean);
  const clean = parts.length === 0 ? "/" : `/${parts.join("/")}${path.endsWith("/") ? "/" : ""}`;
  return `${base}${clean}`;
}

export function displayDate(value: string | null | undefined): string {
  if (!value) return "Not verified";
  if (/^[0-9]{4}$/.test(value)) return value;
  if (/^[0-9]{4}-[0-9]{2}$/.test(value)) {
    const parsedMonth = new Date(value + "-01T00:00:00.000Z");
    if (!Number.isFinite(parsedMonth.valueOf())) return "Not verified";
    return new Intl.DateTimeFormat("en", { month: "short", year: "numeric", timeZone: "UTC" }).format(parsedMonth);
  }
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.valueOf())) return "Not verified";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(parsed);
}

export function readable(value: string): string {
  return value.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}
