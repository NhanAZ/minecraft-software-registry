import { textResponse } from "../lib/api";
import { sitePath } from "../lib/urls";

export const prerender = true;
export function GET({ site }: { site?: URL }) {
  const sitemap = site ? `\nSitemap: ${new URL(sitePath("sitemap.xml"), site).href}` : "";
  return textResponse(`User-agent: *\nAllow: /${sitemap}\n`);
}
