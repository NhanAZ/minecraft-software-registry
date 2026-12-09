import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { jsonResponse } from "../../../../lib/api";

const taxonomies = ["editions", "categories", "statuses", "relationships"];
export const prerender = true;
export function getStaticPaths() {
  return taxonomies.map((name) => ({ params: { name } }));
}
export function GET({ params }: { params: { name?: string } }) {
  const name = params.name;
  if (!name || !taxonomies.includes(name)) return new Response("Not found", { status: 404 });
  const value = JSON.parse(readFileSync(resolve(process.cwd(), "data", "taxonomy", `${name}.json`), "utf8"));
  return jsonResponse(value);
}
