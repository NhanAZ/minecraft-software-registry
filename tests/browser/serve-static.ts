import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";

const repoName = process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "registry-smoke";
const project = `/${repoName}/`;
const output = resolve(".tmp/smoke");
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

createServer(async (request, response) => {
  const pathname = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
  if (pathname === project.slice(0, -1)) {
    response.writeHead(308, { Location: project }).end();
    return;
  }
  const prefixed = pathname.startsWith(project);
  const directory = join(output, prefixed ? "project" : "root");
  let file: string;
  try {
    const path = decodeURIComponent(pathname.slice(prefixed ? project.length : 1));
    file = resolve(directory, path, ...(pathname.endsWith("/") ? ["index.html"] : []));
    if (!file.startsWith(directory + sep)) throw new Error("Invalid preview path.");
  } catch {
    response.writeHead(400).end();
    return;
  }
  let status = 200;
  let body: Buffer;
  try {
    body = await readFile(file);
  } catch {
    status = 404;
    file = join(directory, "404.html");
    body = await readFile(file).catch(() => Buffer.from("Page not found"));
  }
  const compress = request.headers["accept-encoding"]?.split(/[, ]+/).includes("gzip");
  const payload = compress ? gzipSync(body) : body;
  response.writeHead(status, {
    "Content-Type": types[extname(file)] ?? "application/octet-stream",
    "Content-Length": payload.length,
    ...(compress ? { "Content-Encoding": "gzip" } : {}),
  }).end(request.method === "HEAD" ? undefined : payload);
}).listen(Number(process.env.REGISTRY_BROWSER_PORT ?? 4321), "127.0.0.1");
