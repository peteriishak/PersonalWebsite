// /ingest/* goes to PostHog, so privacy-friendly analytics aren't dropped by ad blockers.

import { clientIp, readRaw } from "./http.mjs";

const PASS = ["content-type", "content-encoding", "user-agent", "accept", "accept-language", "origin", "referer"];

export const proxyPosthog = async (req, res, url) => {
  const rest = url.pathname.slice("/ingest".length);
  const host = rest.startsWith("/static/") || rest.startsWith("/array/")
    ? "https://us-assets.i.posthog.com"
    : "https://us.i.posthog.com";
  const headers = { "x-forwarded-for": clientIp(req) };
  for (const name of PASS) if (req.headers[name]) headers[name] = req.headers[name];

  let upstream;
  try {
    upstream = await fetch(`${host}${rest}${url.search}`, {
      method: req.method,
      headers,
      body: ["GET", "HEAD"].includes(req.method) ? undefined : await readRaw(req, 20 * 1024 * 1024),
      signal: AbortSignal.timeout(15000),
    });
  } catch (err) {
    if (err.status) throw err;
    return res.writeHead(502).end();
  }
  const type = upstream.headers.get("content-type");
  const caching = upstream.headers.get("cache-control");
  if (type) res.setHeader("Content-Type", type);
  if (caching) res.setHeader("Cache-Control", caching);
  res.writeHead(upstream.status).end(Buffer.from(await upstream.arrayBuffer()));
};
