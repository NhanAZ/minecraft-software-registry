import { getRecords } from "../lib/data";
import { locales, localizedPath } from "../i18n";

export const prerender = true;
export function GET({ site }: { site?: URL }) {
  if (!site) return new Response("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\"></urlset>", { headers: { "Content-Type": "application/xml; charset=utf-8" } });
  const staticPaths = ["", "explore/", "rankings/", "archive/", "open-data/", "about/", "policies/", "scoring/", "compare/", "licenses/"];
  const paths = [...staticPaths, ...getRecords().map((record) => `software/${record.id}/`)];
  const entries = paths.map((path) => {
    const alternates = locales.map((locale) => `<xhtml:link rel="alternate" hreflang="${locale}" href="${escapeXml(new URL(localizedPath(locale, path), site).href)}"/>`).join("");
    const defaultUrl = escapeXml(new URL(localizedPath("en", path), site).href);
    return `<url><loc>${defaultUrl}</loc>${alternates}<xhtml:link rel="alternate" hreflang="x-default" href="${defaultUrl}"/></url>`;
  }).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entries}</urlset>`, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}

function escapeXml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}
