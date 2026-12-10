import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { extname } from "node:path";

const types = {
  ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".ttf": "font/ttf", ".woff2": "font/woff2",
  ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon",
};

export async function serveWeb(request, response) {
  if (request.method !== "GET" && request.method !== "HEAD") return false;
  const pathname = request.url.split("?")[0];
  const privacy = pathname === "/privacy.html";
  if (!privacy && !/^\/(?:_expo\/|assets\/)[\w/.-]+$/.test(pathname) && pathname !== "/" && pathname !== "/favicon.ico") return false;
  if (pathname.split("/").some((part) => part === ".." || part === ".")) return false;
  const file = new URL(privacy ? "./privacy.html" : `./public${pathname === "/" ? "/index.html" : pathname}`, import.meta.url);
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return false;
  response.writeHead(200, {
    "Content-Type": types[extname(file.pathname)] || "application/octet-stream",
    "Content-Length": info.size,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": pathname === "/" ? "no-cache" : "public, max-age=3600",
  });
  if (request.method === "HEAD") response.end();
  else createReadStream(file).on("error", () => response.destroy()).pipe(response);
  return true;
}
