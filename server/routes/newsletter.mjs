// The public side of the newsletter: joining and leaving.

import { query } from "../db.mjs";
import { clientIp, json, rateLimit, sameOrigin } from "../http.mjs";
import { slugify } from "../links.mjs";

const allow = rateLimit(6, 10 * 60000);
const EMAIL = /^[^\s@"<>(),;:\\[\]]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/i;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const cleanEmail = (value) => {
  const email = String(value ?? "").trim();
  return email.length <= 254 && EMAIL.test(email) ? email : null;
};

export const subscribe = async (req, res) => {
  if (req.method !== "POST") return json(res, 405, { error: "Not allowed." });
  if (!sameOrigin(req)) return json(res, 403, { error: "Not allowed." });
  // People never see this field. Programs that fill in every field do.
  if (req.body?.website) return json(res, 200, { ok: true });
  const email = cleanEmail(req.body?.email);
  if (!email) return json(res, 400, { error: "That email doesn't look right. Check it and try again." });
  if (!allow(clientIp(req))) return json(res, 429, { error: "Too many tries. Wait a few minutes, then try again." });

  // The answer is the same whether or not the address was already on the list.
  await query(
    `insert into subscribers (email, source) values ($1, $2)
     on conflict (lower(email)) do update
       set status = 'active', unsubscribed_at = null, token = gen_random_uuid(), created_at = now(), source = excluded.source
       where subscribers.status = 'unsubscribed'`,
    [email, slugify(req.body?.source, 80) || "home"]
  );
  return json(res, 200, { ok: true });
};

// Mail apps call this straight from their own Unsubscribe button, so it accepts requests from
// other sites. The private token in the link is what proves the request is allowed.
export const unsubscribe = async (req, res) => {
  if (req.method !== "POST") return json(res, 405, { error: "Not allowed." });
  const token = String(req.query.t || "");
  if (!UUID.test(token)) return json(res, 400, { error: "This link is not complete. Open it again from the email." });
  const rows = await query(
    `update subscribers set status = 'unsubscribed', unsubscribed_at = coalesce(unsubscribed_at, now())
     where token = $1 returning id`,
    [token]
  );
  if (!rows.length) return json(res, 404, { error: "This link is no longer in use, so you are not on the list with it." });
  return json(res, 200, { ok: true });
};
