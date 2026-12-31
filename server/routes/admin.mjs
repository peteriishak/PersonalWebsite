// The private side of /admin/: sign-in, analytics, subscribers, newsletter issues and reviews.
// Sales, buyer emails and the overview are in admin-shop.mjs.

import { live, report } from "../analytics-report.mjs";
import {
  checkPassword, clearFailures, endedSessionCookie, isLockedOut, isSignedIn, newSessionCookie, noteFailure,
  ownerCookie, passwordIsSet,
} from "../auth.mjs";
import { query } from "../db.mjs";
import { clientIp, fail, json, sameOrigin } from "../http.mjs";
import { canSend, deliver, sendOne } from "../mail.mjs";
import { emails, ordersForCsv, overview, sales } from "./admin-shop.mjs";
import { cleanEmail } from "./newsletter.mjs";

const id = (value) => {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1) throw fail(400, "That item could not be found.");
  return n;
};

const session = async (req, res) => {
  if (req.method === "DELETE") {
    res.setHeader("Set-Cookie", endedSessionCookie());
    return json(res, 200, { ok: true });
  }
  if (req.method === "GET") {
    const signedIn = isSignedIn(req);
    if (signedIn) res.setHeader("Set-Cookie", ownerCookie());
    return json(res, signedIn ? 200 : 401, { signedIn });
  }
  if (req.method !== "POST") return json(res, 405, { error: "Not allowed." });
  if (!passwordIsSet()) return json(res, 503, { error: "ADMIN_PASSWORD is not set on the server." });
  const ip = clientIp(req);
  if (isLockedOut(ip)) return json(res, 429, { error: "Too many wrong tries. Wait 15 minutes, then try again." });
  if (!checkPassword(req.body?.password)) {
    noteFailure(ip);
    await new Promise((r) => setTimeout(r, 800));
    return json(res, 401, { error: "That password is not right." });
  }
  clearFailures(ip);
  res.setHeader("Set-Cookie", [newSessionCookie(), ownerCookie()]);
  return json(res, 200, { ok: true });
};

const SUBSCRIBERS = "select id, email, status, source, created_at, unsubscribed_at from subscribers order by created_at desc";

const subscribers = async (req, res, rest) => {
  if (req.method === "GET") {
    const [counts] = await query(
      `select count(*) filter (where status = 'active')::int as active,
              count(*) filter (where status = 'active' and created_at > now() - interval '7 days')::int as week,
              count(*) filter (where status = 'unsubscribed')::int as left from subscribers`
    );
    return json(res, 200, { counts, subscribers: await query(`${SUBSCRIBERS} limit 5000`) });
  }
  if (req.method === "DELETE") {
    await query("delete from subscribers where id = $1", [id(rest)]);
    return json(res, 200, { ok: true });
  }
  return json(res, 405, { error: "Not allowed." });
};

const reviews = async (req, res, rest) => {
  if (req.method === "GET") {
    // The ones that still need an answer come first
    return json(res, 200, { reviews: await query("select id, name, rating, body, status, created_at from reviews order by status = 'new' desc, created_at desc limit 1000") });
  }
  if (req.method === "PUT") {
    const status = req.body?.status;
    if (!["public", "hidden"].includes(status)) throw fail(400, "Choose publish or hide.");
    const rows = await query("update reviews set status = $2 where id = $1 returning id", [id(rest), status]);
    return rows.length ? json(res, 200, { ok: true }) : json(res, 404, { error: "That review is gone." });
  }
  if (req.method === "DELETE") {
    await query("delete from reviews where id = $1", [id(rest)]);
    return json(res, 200, { ok: true });
  }
  return json(res, 405, { error: "Not allowed." });
};

// Cells that start like a formula get a quote mark in front, so a spreadsheet won't run them.
const cell = (v) => {
  const s = v instanceof Date ? v.toISOString() : String(v ?? "");
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};
const csv = (res, name, cols, rows) => {
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${name}.csv"`);
  res.end([cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n"));
};

const text = (value, max, what) => {
  const s = String(value ?? "").trim();
  if (s.length > max) throw fail(400, `The ${what} is too long.`);
  return s;
};

const issues = async (req, res, rest) => {
  const [first, action] = rest.split("/");
  if (req.method === "GET") {
    return json(res, 200, {
      canSend: canSend(),
      from: process.env.NEWSLETTER_FROM || null,
      issues: await query(
        `select i.*, count(d.*)::int as total, count(*) filter (where d.status = 'sent')::int as delivered,
                count(*) filter (where d.status = 'failed')::int as failed
         from issues i left join deliveries d on d.issue_id = i.id group by i.id order by i.created_at desc limit 200`
      ),
    });
  }
  if (req.method === "POST" && !first) {
    const [row] = await query("insert into issues (subject, body) values ($1, $2) returning id",
      [text(req.body?.subject, 200, "subject"), text(req.body?.body, 100000, "text")]);
    return json(res, 201, row);
  }
  const issueId = id(first);
  if (req.method === "PUT") {
    const rows = await query("update issues set subject = $2, body = $3, updated_at = now() where id = $1 and status = 'draft' returning id",
      [issueId, text(req.body?.subject, 200, "subject"), text(req.body?.body, 100000, "text")]);
    if (!rows.length) throw fail(409, "This issue was already sent, so it can't be changed.");
    return json(res, 200, rows[0]);
  }
  if (req.method === "DELETE") {
    const rows = await query("delete from issues where id = $1 and status = 'draft' returning id", [issueId]);
    if (!rows.length) throw fail(409, "Only drafts can be deleted.");
    return json(res, 200, { ok: true });
  }
  if (req.method === "POST" && (action === "test" || action === "send")) {
    if (!canSend()) throw fail(503, "Sending is not set up yet. Add RESEND_API_KEY and NEWSLETTER_FROM on the server.");
    const [issue] = await query("select id, subject, body, status from issues where id = $1", [issueId]);
    if (!issue?.subject || !issue.body) throw fail(400, "Add a subject and some text first.");
    if (action === "test") {
      const to = cleanEmail(req.body?.email);
      if (!to) throw fail(400, "That email doesn't look right.");
      try {
        await sendOne(to, { ...issue, subject: `[Test] ${issue.subject}` }, "00000000-0000-0000-0000-000000000000");
      } catch (err) {
        throw fail(502, err.message);
      }
      return json(res, 200, { ok: true });
    }
    // One statement, so a double click can't queue the same issue twice.
    const rows = await query(
      `with claimed as (update issues set status = 'sending', updated_at = now()
         where id = $1 and status = 'draft' and exists (select 1 from subscribers where status = 'active') returning id)
       insert into deliveries (issue_id, subscriber_id)
       select claimed.id, s.id from claimed, subscribers s where s.status = 'active' returning subscriber_id`,
      [issueId]
    );
    if (!rows.length) throw fail(409, issue.status === "draft" ? "There is nobody on the list yet." : "This issue was already sent.");
    deliver(issueId);
    return json(res, 202, { recipients: rows.length });
  }
  return json(res, 405, { error: "Not allowed." });
};

export default async function handler(req, res, route) {
  if (req.method !== "GET" && !sameOrigin(req)) return json(res, 403, { error: "Not allowed." });
  if (route === "session") return session(req, res);
  if (!isSignedIn(req)) return json(res, 401, { error: "Sign in first." });
  if (route === "analytics" && req.method === "GET") return report(req, res);
  if (route === "live" && req.method === "GET") return live(req, res);
  if (route === "subscribers.csv" && req.method === "GET") {
    return csv(res, "subscribers", ["email", "status", "source", "created_at", "unsubscribed_at"], await query(SUBSCRIBERS));
  }
  if (route === "sales.csv" && req.method === "GET") {
    return csv(res, "playbook-sales", ["id", "paid_at", "name", "email", "country", "device", "amount_cents", "price_cents", "net_cents", "refunded_cents", "status", "email_status", "downloads", "note", "buyer_note"], await ordersForCsv());
  }
  if (route === "overview" && req.method === "GET") return overview(req, res);
  const [area, ...rest] = route.split("/");
  if (area === "subscribers") return subscribers(req, res, rest.join("/"));
  if (area === "sales") return sales(req, res, rest.join("/"));
  if (area === "emails") return emails(req, res, rest.join("/"));
  if (area === "reviews") return reviews(req, res, rest.join("/"));
  if (area === "issues") return issues(req, res, rest.join("/"));
  return json(res, 404, { error: "Not found." });
}
