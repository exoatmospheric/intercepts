import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { buildSite } from "./build.mjs";

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, "dist");
const PORT = Number(process.env.PORT || 4321);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

process.env.INCLUDE_DRAFTS = "1";
buildSite();

// Watch content/, src/, public/, and site.config.json for instant rebuilds
let timer = null;
function scheduleRebuild(label) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    try {
      console.log(`Change detected (${label}) — rebuilding…`);
      buildSite();
    } catch (err) {
      console.error("Build error:", err);
    }
  }, 60);
}

for (const target of ["content", "src", "public", "site.config.json"]) {
  const full = path.join(ROOT, target);
  if (!fs.existsSync(full)) continue;
  fs.watch(full, { recursive: true }, (_, filename) => {
    scheduleRebuild(filename || target);
  });
}

const server = http.createServer((req, res) => {
  const reqPath = decodeURIComponent((req.url || "/").split("?")[0]);
  let filePath = path.join(DIST_DIR, reqPath);

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, "index.html");
  } else if (!fs.existsSync(filePath) && fs.existsSync(`${filePath}.html`)) {
    filePath = `${filePath}.html`;
  }

  if (!fs.existsSync(filePath) || !filePath.startsWith(DIST_DIR)) {
    const notFound = path.join(DIST_DIR, "404.html");
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    fs.createReadStream(notFound).pipe(res);
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Dev server running at http://127.0.0.1:${PORT} (drafts enabled, auto-rebuilding)`);
});
