// Reviews of the playbook: reading the public ones and sending in a new one.

import { query } from "../db.mjs";
import { clientIp, json, rateLimit, sameOrigin } from "../http.mjs";

const allow = rateLimit(4, 60 * 60000);
// Control characters and the marks that flip or hide text have no place in a name or a review
const clean = (value) => String(value ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, " ").trim();

export default async function reviews(req, res) {
  if (req.method === "GET") {
    const [total] = await query("select count(*)::int as count, round(avg(rating), 1)::float as average from reviews where status = 'public'");
    const list = await query("select name, rating, body, created_at from reviews where status = 'public' order by created_at desc, id desc limit 60");
    return json(res, 200, { ...total, reviews: list });
  }
  if (req.method !== "POST") return json(res, 405, { error: "Not allowed." });
  if (!sameOrigin(req)) return json(res, 403, { error: "Not allowed." });
  // People never see this field. Programs that fill in every field do.
  if (req.body?.website) return json(res, 200, { ok: true });

  const name = clean(req.body?.name).replace(/\s+/g, " ");
  const body = clean(req.body?.body).replace(/\n{3,}/g, "\n\n");
  const rating = Number(req.body?.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return json(res, 400, { error: "Choose how many stars you'd give it.", field: "rating" });
  if (!name) return json(res, 400, { error: "Add a name. A first name is enough.", field: "name" });
  if (name.length > 60) return json(res, 400, { error: "That name is too long. Keep it under 60 characters.", field: "name" });
  if (body.length < 10) return json(res, 400, { error: "Write a sentence or two about the book.", field: "body" });
  if (body.length > 1500) return json(res, 400, { error: "That's a bit long. Keep it under 1,500 characters.", field: "body" });
  if (!allow(clientIp(req))) return json(res, 429, { error: "You've sent a few already. Try again in an hour." });

  await query("insert into reviews (name, rating, body) values ($1, $2, $3)", [name, rating, body]);
  return json(res, 200, { ok: true });
}
