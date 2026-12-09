export function jsonResponse(value: unknown): Response {
  return new Response(`${JSON.stringify(value, null, 2)}\n`, {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}

export function textResponse(value: string, contentType = "text/plain; charset=utf-8"): Response {
  return new Response(value, { headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=300" } });
}
