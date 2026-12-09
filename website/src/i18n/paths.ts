export type Locale = "en" | "vi";

export function localeSwitchPath(locale: Locale, pathname: string): string {
  const base = (import.meta as ImportMeta & { env: { BASE_URL: string } }).env.BASE_URL.replace(/\/$/, "");
  const relative = pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
  const withoutLocale = relative.replace(/^\/(?:en|vi)(?=\/|$)/, "").replace(/^\//, "");
  const clean = withoutLocale.split("/").filter(Boolean).join("/");
  return `${base}/${locale}/${clean}${clean ? "/" : ""}`;
}
