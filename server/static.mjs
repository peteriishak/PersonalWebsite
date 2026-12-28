// Serves the public files. Only the names in PUBLIC can be reached, so nothing else in the
// repository is ever sent out.

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

const PUBLIC = new Set([
  "index.html", "404.html", "styles.css", "site.css", "script.js", "track.js", "robots.txt", "sitemap.xml",
  "pages-sitemap.xml", "assets", "picks", "blog", "me", "work", "tools", "admin", "newsletter",
  "playbook", "build-log", "students", "ee", "antenna",
]);

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png",
  ".jpg": "image/jpeg", ".woff2": "font/woff2", ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8", ".pdf": "application/pdf",
};
const COMPRESS = /^(text\/|image\/svg|application\/xml)/;

const cache = new Map();

const load = (file) => {
  const stat = fs.statSync(file);
  const hit = cache.get(file);
  if (hit && hit.mtime === stat.mtimeMs) return hit;
  const body = fs.readFileSync(file);
  const entry = {
    mtime: stat.mtimeMs,
    body,
    type: TYPES[path.extname(file)] || "application/octet-stream",
    tag: createHash("sha256").update(body).digest("base64url").slice(0, 20),
    encoded: {},
  };
  cache.set(file, entry);
  return entry;
};

const encode = (entry, accepted) => {
  if (!COMPRESS.test(entry.type) || entry.body.length < 1024) return null;
  const name = /\bbr\b/.test(accepted) ? "br" : /\bgzip\b/.test(accepted) ? "gzip" : null;
  if (!name) return null;
  entry.encoded[name] ||= name === "br"
    ? brotliCompressSync(entry.body, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } })
    : gzipSync(entry.body);
  return { name, body: entry.encoded[name] };
};

const cacheControl = (rel) => {
  if (rel.startsWith("admin")) return "private, no-store";
  // One address shows the sign-in page or the lessons, so always ask again
  if (rel.startsWith("student")) return "private, no-cache";
  if (/^assets\/(fonts|vendor)\//.test(rel)) return "public, max-age=31536000, immutable";
  if (rel.startsWith("assets/") && !/^assets\/(tools|ee|antenna)\//.test(rel)) return "public, max-age=86400";
  return "public, max-age=0, must-revalidate";
};

const send = (req, res, file, rel, status = 200) => {
  const entry = load(file);
  const encoded = encode(entry, String(req.headers["accept-encoding"] || ""));
  const etag = `"${entry.tag}${encoded ? `-${encoded.name}` : ""}"`;
  res.setHeader("ETag", etag);
  res.setHeader("Cache-Control", cacheControl(rel));
  res.setHeader("Content-Type", entry.type);
  if (COMPRESS.test(entry.type)) res.setHeader("Vary", "Accept-Encoding");
  if (/^(admin|student|antenna)/.test(rel)) res.setHeader("X-Robots-Tag", "noindex, nofollow");
  if (status === 200 && req.headers["if-none-match"] === etag) return res.writeHead(304).end();
  const body = encoded ? encoded.body : entry.body;
  if (encoded) res.setHeader("Content-Encoding", encoded.name);
  res.setHeader("Content-Length", body.length);
  res.writeHead(status).end(req.method === "HEAD" ? undefined : body);
};

/** `also` opens one more folder. The student route uses it, so /student/ is only reached through its sign-in. */
export const serveStatic = (req, res, url, root, also) => {
  if (!["GET", "HEAD"].includes(req.method)) return res.writeHead(405, { Allow: "GET, HEAD" }).end();
  const notFound = () => send(req, res, path.join(root, "404.html"), "404.html", 404);

  let rel;
  try {
    rel = path.posix.normalize(decodeURIComponent(url.pathname)).replace(/^\/+/, "");
  } catch (_) {
    return notFound();
  }
  if (rel.includes("\0") || rel.split("/").some((p) => p.startsWith("."))) return notFound();
  const top = rel.split("/")[0];
  if (rel && top !== also && !PUBLIC.has(top)) return notFound();

  const file = path.join(root, rel);
  const stat = fs.statSync(file, { throwIfNoEntry: false });
  if (!stat) return notFound();
  if (!stat.isDirectory()) return send(req, res, file, rel);

  // Folder pages always end in a slash. The path is rebuilt, so it can't point at another site.
  if (!url.pathname.endsWith("/")) return res.writeHead(308, { Location: `/${rel}/${url.search}` }).end();
  const index = path.join(file, "index.html");
  return fs.existsSync(index) ? send(req, res, index, path.posix.join(rel, "index.html")) : notFound();
};
