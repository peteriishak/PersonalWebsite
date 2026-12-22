// The private download links in the buyer emails: /api/playbook/pdf?t=... and /api/playbook/code?t=...

import { query } from "../db.mjs";
import { clientIp, rateLimit } from "../http.mjs";
import { bookFile } from "../shop.mjs";
import { isBot } from "../track.mjs";

const allow = rateLimit(30, 10 * 60000);
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const say = (res, status, text) => {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(`${text}\n\nNeed help? Write to peterishak.dev@gmail.com and I'll send you the files.\n`);
};

export default async function playbookFiles(req, res, kind) {
  if (!["GET", "HEAD"].includes(req.method)) return say(res, 405, "Open this link in your browser.");
  if (!allow(clientIp(req))) return say(res, 429, "That's a lot of downloads. Wait ten minutes, then try again.");
  const token = String(req.query.t || "");
  const [order] = UUID.test(token) ? await query("select id, status from orders where token = $1", [token]) : [];
  if (!order || order.status !== "paid") return say(res, 404, "This download link doesn't work.");

  let file;
  try {
    file = await bookFile(kind);
  } catch (err) {
    console.error("Playbook download failed:", err.message);
    return say(res, 502, "The file can't be reached right now. Try again in a few minutes.");
  }
  if (req.method === "GET" && !isBot(req)) await query("insert into downloads (order_id, file) values ($1, $2)", [order.id, kind]);
  res.writeHead(200, {
    "Content-Type": file.type, "Content-Length": file.body.length, "Content-Disposition": `attachment; filename="${file.name}"`,
  });
  res.end(req.method === "HEAD" ? undefined : file.body);
}
