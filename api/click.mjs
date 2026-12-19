// POST /api/click: counts clicks that can't go through /go/, sent by track.js. These are email
// links, Amazon affiliate links, share buttons and links between pages of this site.

import { pageName, slugify } from "../server/links.mjs";
import { recordClick, refererPath } from "../server/track.mjs";

const KINDS = new Set(["outbound", "email", "share", "internal"]);

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const path = refererPath(req);
  let body = null;
  try {
    body = req.body;
  } catch (_) {}

  const link = slugify(body?.link);
  if (req.method !== "POST" || path === null || !link || !KINDS.has(body.kind)) {
    res.statusCode = req.method === "POST" ? 400 : 405;
    return res.end();
  }

  await recordClick(req, {
    link,
    link_name: String(body.name || link).slice(0, 80),
    kind: body.kind,
    destination: String(body.destination || "").slice(0, 120),
    page: pageName(path),
    placement: slugify(body.placement),
  });
  res.statusCode = 204;
  res.end();
}
