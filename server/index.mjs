// The whole site in one process: static pages, /go/ links, the PostHog proxy and the /api routes.
// It runs in a container on my server (see Dockerfile) and locally with `npm run dev`.

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
if (fs.existsSync(path.join(ROOT, ".env.local"))) process.loadEnvFile(path.join(ROOT, ".env.local"));

const { json, readBody } = await import("./http.mjs");
const { serveStatic } = await import("./static.mjs");
const { proxyPosthog } = await import("./ingest.mjs");
const { migrate, dbReady } = await import("./db.mjs");
const { default: go } = await import("./routes/go.mjs");
const { default: click } = await import("./routes/click.mjs");
const { default: linkPreview } = await import("./routes/link-preview.mjs");
const newsletter = await import("./routes/newsletter.mjs");
const { default: reviews } = await import("./routes/reviews.mjs");
const { default: playbookFiles } = await import("./routes/playbook-files.mjs");
const { checkout, sample } = await import("./routes/checkout.mjs");
const { default: admin } = await import("./routes/admin.mjs");
const student = await import("./routes/student.mjs");

const { resumeSending } = await import("./mail.mjs");
const { startShop } = await import("./shop.mjs");

const PORT = Number(process.env.PORT) || 5173;
const HOST = process.env.HOST || "127.0.0.1";

const REDIRECTS = [
  [/^\/blog\/how-to-build-a-homelab\/?$/, "/blog/"],
  [/^\/analytics\/?$/, "/admin/"],
  [/^\/(sitemap_index|sitemap-index|sitemap-main|sitemap1)\.xml$/, "/sitemap.xml"],
];

const handle = async (req, res) => {
  const url = new URL(req.url, "http://site.local");
  const { pathname } = url;
  req.query = Object.fromEntries(url.searchParams);

  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  if (process.env.SITE_ENV === "production") res.setHeader("Strict-Transport-Security", "max-age=63072000");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

  if (pathname === "/healthz") return json(res, 200, { ok: true, database: await dbReady() });
  if (pathname.startsWith("/ingest/")) return proxyPosthog(req, res, url);

  const slug = /^\/go\/([^/]+)\/?$/.exec(pathname)?.[1];
  if (slug) {
    req.query.slug = slug;
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    return go(req, res);
  }

  if (pathname.startsWith("/api/")) {
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    if (!["GET", "HEAD"].includes(req.method)) req.body = await readBody(req);
    if (pathname === "/api/click") return click(req, res);
    if (pathname === "/api/link-preview") return linkPreview(req, res);
    if (pathname === "/api/newsletter") return newsletter.subscribe(req, res);
    if (pathname === "/api/reviews") return reviews(req, res);
    if (pathname === "/api/unsubscribe") return newsletter.unsubscribe(req, res);
    if (pathname === "/api/playbook/checkout") return checkout(req, res);
    if (pathname === "/api/playbook/sample") return sample(req, res);
    if (/^\/api\/playbook\/(pdf|code)$/.test(pathname)) return playbookFiles(req, res, pathname.split("/")[3]);
    if (pathname === "/api/student/session") return student.session(req, res);
    if (pathname.startsWith("/api/admin/")) return admin(req, res, pathname.slice("/api/admin/".length));
    return json(res, 404, { error: "Not found." });
  }

  for (const [from, to] of REDIRECTS) {
    if (from.test(pathname)) return res.writeHead(308, { Location: to }).end();
  }
  if (/^\/student(\/|$)/.test(pathname)) return student.page(req, res, url, ROOT);
  return serveStatic(req, res, url, ROOT);
};

const server = http.createServer((req, res) => {
  handle(req, res).catch((err) => {
    if (!err.status) console.error(`${req.method} ${req.url.split("?")[0]}`, err);
    if (res.headersSent) return res.destroy();
    json(res, err.status || 500, { error: err.status ? err.message : "Something went wrong. Try again in a minute." });
  });
});

await migrate();
resumeSending();
startShop();
// Coolify sets HOST=0.0.0.0, which is IPv4 only, but its health check asks for localhost over IPv6.
// Without a host, Node listens on both.
server.listen(PORT, HOST === "0.0.0.0" ? undefined : HOST, () => console.log(`Listening on http://${HOST}:${PORT}`));

for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    server.closeIdleConnections();
    setTimeout(() => process.exit(0), 8000).unref();
  });
}
