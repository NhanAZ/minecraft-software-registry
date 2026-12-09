import { getGenerated } from "../../../../lib/data";
import { jsonResponse } from "../../../../lib/api";

export const prerender = true;
export function GET() { return jsonResponse(getGenerated("rankings/basic-v1.json")); }
