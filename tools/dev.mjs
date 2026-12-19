#!/usr/bin/env node
// Local server: `npm run dev`, then http://localhost:5173. Serves the static files and runs the
// functions in api/ the way Vercel does. Clicks made here are not sent to PostHog unless
// POSTHOG_CAPTURE_HOST is set. For /analytics, put ANALYTICS_PASSWORD and POSTHOG_API_KEY in
// .env.local (git-ignored).

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT) || 5173;
if (fs.existsSync(path.join(ROOT, ".env.local"))) process.loadEnvFile(path.join(ROOT, ".env.local"));

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml",
  ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain",
};
// The same files vercel.json publishes, so private files are never served here either.
const build = JSON.parse(fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8")).buildCommand;
const PUBLIC = new Set(build.split("cp -r ")[1].split(" ").filter((f) => f !== "dist/"));

const readBody = async (req) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const text = Buffer.concat(chunks).toString();
  return /json/.test(req.headers["content-type"] || "") && text ? JSON.parse(text) : text;
};

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const go = /^\/go\/([^/]+)\/?$/.exec(url.pathname);
    const api = go ? "go" : /^\/api\/([a-z]+)$/.exec(url.pathname)?.[1];
    try {
      if (api && fs.existsSync(path.join(ROOT, "api", `${api}.mjs`))) {
        req.query = { ...Object.fromEntries(url.searchParams), ...(go ? { slug: go[1] } : {}) };
        req.body = await readBody(req);
        return await (await import(`../api/${api}.mjs`)).default(req, res);
      }
      let file = path.join(ROOT, decodeURIComponent(url.pathname));
      const top = path.relative(ROOT, file).split(path.sep)[0];
      if (top && !PUBLIC.has(top)) throw Object.assign(new Error(), { code: "ENOENT" });
      if (fs.statSync(file).isDirectory()) {
        if (!url.pathname.endsWith("/")) return res.writeHead(308, { location: `${url.pathname}/${url.search}` }).end();
        file = path.join(file, "index.html");
      }
      const data = fs.readFileSync(file);
      res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" }).end(data);
    } catch (err) {
      if (err.code !== "ENOENT") console.error(err);
      res.writeHead(err.code === "ENOENT" ? 404 : 500).end(err.code === "ENOENT" ? "Not found" : "Error");
    }
  })
  .listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}`));
