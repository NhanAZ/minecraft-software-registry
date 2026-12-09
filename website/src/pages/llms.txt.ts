import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { textResponse } from "../lib/api";

export const prerender = true;
export function GET() { return textResponse(readFileSync(resolve(process.cwd(), ".generated", "llms.txt"), "utf8")); }
