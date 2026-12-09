import { getRecords } from "../lib/data";
import { sitePath } from "../lib/urls";

export const prerender = true;
export function GET({ site }: { site?: URL }) {
  if (!site) return new Response("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\"></urlset>", { headers: { "Content-Type": "application/xml; charset=utf-8" } });
  const staticPaths = ["/", "/explore/", "/rankings/", "/archive/", "/open-data/", "/about/", "/policies/", "/scoring/", "/compare/", "/licenses/"];
  const paths = [...staticPaths, ...getRecords().map((record) => `/software/${record.id}/`)];
  const entries = paths.map((path) => `<url><loc>${escapeXml(new URL(sitePath(path), site).href)}</loc></url>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</urlset>`, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}

function escapeXml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}
