import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { jsonResponse } from "../../../../lib/api";

const schemas = ["software", "taxonomy", "manifest", "metrics", "score", "review-report"];
export const prerender = true;
export function getStaticPaths() {
  return schemas.map((schema) => ({ params: { schema: `${schema}.schema` } }));
}
export function GET({ params }: { params: { schema?: string } }) {
  const schema = params.schema?.replace(/\.schema$/, "");
  if (!schema || !schemas.includes(schema)) return new Response("Not found", { status: 404 });
  const value = JSON.parse(readFileSync(resolve(process.cwd(), "schemas", `${schema}.schema.json`), "utf8"));
  return jsonResponse(value);
}
