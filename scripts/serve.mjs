// Zero-dependency local dev server: serves public/ and stubs /api/* like Vercel.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..", "public");
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml" };
const port = process.env.PORT || 4173;

createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/api/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ ok: true, service: "nocturne-boards", time: new Date().toISOString() }));
  }
  if (url.pathname === "/api/weather") {
    res.writeHead(501, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ ok: false, error: "Weather API not configured locally. Set OPENWEATHER_API_KEY and GEMINI_API_KEY (see README)." }));
  }
  const path = normalize(join(root, url.pathname === "/" ? "index.html" : url.pathname));
  if (!path.startsWith(root)) { res.writeHead(403); return res.end("Forbidden"); }
  try {
    const body = await readFile(path);
    res.writeHead(200, { "Content-Type": types[extname(path)] || "application/octet-stream" });
    res.end(body);
  } catch { res.writeHead(404); res.end("Not found"); }
}).listen(port, () => console.log(`Nocturne Boards at http://localhost:${port}`));
