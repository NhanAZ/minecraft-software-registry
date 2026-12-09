import { getRecord, getRecords } from "../../../../lib/data";
import { jsonResponse } from "../../../../lib/api";

export const prerender = true;
export function getStaticPaths() {
  return getRecords().map((record) => ({ params: { id: record.id } }));
}
export function GET({ params }: { params: { id?: string } }) {
  const record = getRecord(params.id ?? "");
  return record ? jsonResponse(record) : new Response("Not found", { status: 404 });
}
