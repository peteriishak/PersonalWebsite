// The parts of /api/admin/ about sales and buyer emails, plus the numbers on the Overview tab.
// admin.mjs has already checked that the visitor is signed in.

import { query } from "../db.mjs";
import { fail, json } from "../http.mjs";
import {
  SAMPLE, VARIABLES, buyerHtml, canMailBuyers, fill, salesConnected, sendBuyerMail, sendQueued, state, syncSales,
} from "../shop.mjs";
import { cleanEmail } from "./newsletter.mjs";

const ORDERS = `select o.id, o.name, o.email, o.amount_cents, o.price_cents, o.net_cents, o.refunded_cents, o.status, o.country, o.device, o.paid_at, o.note,
    (select n.note from checkout_notes n where n.order_id = o.id limit 1) as buyer_note,
    (select count(*)::int from downloads d where d.order_id = o.id) as downloads,
    (select max(created_at) from downloads d where d.order_id = o.id) as downloaded_at,
    (select status from emails e where e.order_id = o.id and e.template in ('playbook', 'playbook-free') order by e.id desc limit 1) as email_status
  from orders o order by o.paid_at desc`;

export const sales = async (req, res, rest) => {
  if (req.method === "POST" && rest === "sync") {
    if (!salesConnected()) throw fail(503, "Whop is not connected on the server yet.");
    try { await syncSales(); } catch (err) { throw fail(502, `${err.message}. Try again in a minute.`); }
    return json(res, 200, { ok: true });
  }
  const send = /^([\w-]+)\/email$/.exec(rest);
  if (req.method === "POST" && send) {
    if (!canMailBuyers()) throw fail(503, "Sending email is not set up on the server yet.");
    // Sending twice by accident is worse than waiting a minute
    const rows = await query(
      `insert into emails (template, order_id, recipient)
       select t.key, o.id, o.email from orders o, email_templates t
       where o.id = $1 and t.key = $2 and o.email is not null
         and not exists (select 1 from emails e where e.order_id = o.id and e.template = t.key and e.created_at > now() - interval '1 minute')
       on conflict do nothing returning id`,
      [send[1], String(req.body?.template || "")]
    );
    if (!rows.length) throw fail(409, "That email was just sent, or this order has no address.");
    await sendQueued();
    const [mail] = await query("select status, error from emails where id = $1", [rows[0].id]);
    return json(res, 200, mail);
  }
  if (req.method !== "GET" || rest) return json(res, 405, { error: "Not allowed." });
  return json(res, 200, { connected: salesConnected(), ...state, orders: await query(`${ORDERS} limit 5000`) });
};

export const ordersForCsv = () => query(ORDERS);

const words = (value, max, what) => {
  const s = String(value ?? "").replace(/\r\n?/g, "\n").trim();
  if (!s) throw fail(400, `Add ${what} first.`);
  if (s.length > max) throw fail(400, `That is too long. Shorten ${what}.`);
  return s;
};
const draft = (body) => {
  const d = { subject: words(body?.subject, 200, "a subject").replace(/\n/g, " "), body: words(body?.body, 20000, "some text") };
  for (const [, key] of `${d.subject}\n${d.body}`.matchAll(/\{(\w+)\}/g)) {
    if (!VARIABLES.includes(key)) throw fail(400, `{${key}} is not one of the blanks that get filled in. Use ${VARIABLES.map((v) => `{${v}}`).join(", ")}.`);
  }
  return d;
};

export const emails = async (req, res, rest) => {
  const [first, key, action] = rest.split("/");
  if (req.method === "GET" && !first) {
    return json(res, 200, {
      canSend: canMailBuyers(), from: process.env.SHOP_FROM || null, variables: VARIABLES,
      templates: await query(
        `select t.key, t.name, t.about, t.subject, t.body, t.attach_pdf, t.auto, t.delay_days, t.audience, t.updated_at,
           count(e.id) filter (where e.status in ('sent', 'delivered', 'bounced', 'complained'))::int as sent,
           count(e.id) filter (where e.status = 'delivered')::int as delivered,
           count(e.id) filter (where e.status in ('bounced', 'complained', 'failed'))::int as problems,
           count(e.id) filter (where e.status in ('queued', 'sending'))::int as waiting,
           max(e.sent_at) as last_sent
         from email_templates t left join emails e on e.template = t.key group by t.key order by t.delay_days, t.key`
      ),
      log: await query(
        `select e.id, e.template, e.recipient, e.subject, e.status, e.error, e.automatic, coalesce(e.sent_at, e.created_at) as at, o.name,
           exists (select 1 from downloads d where d.order_id = e.order_id and d.created_at >= e.created_at) as downloaded
         from emails e left join orders o on o.id = e.order_id order by e.id desc limit 1000`
      ),
    });
  }
  if (req.method === "GET" && /^\d{1,15}$/.test(first)) {
    const [mail] = await query("select subject, body from emails where id = $1", [first]);
    if (!mail?.body) throw fail(404, "This email has no text yet.");
    return json(res, 200, { subject: mail.subject, html: buyerHtml(mail.body) });
  }
  if (first !== "templates") return json(res, 404, { error: "Not found." });
  if (req.method === "POST" && key === "preview") {
    const d = draft(req.body);
    return json(res, 200, { subject: fill(d.subject, SAMPLE), html: buyerHtml(fill(d.body, SAMPLE)) });
  }
  const [template] = await query("select key, auto, attach_pdf from email_templates where key = $1", [String(key || "")]);
  if (!template) throw fail(404, "That template is gone.");
  if (req.method === "PUT" && !action) {
    const d = draft(req.body);
    // Turning it on counts from now, so old buyers don't suddenly get an email
    await query(
      `update email_templates set subject = $2, body = $3, auto_since = case when $4 and not auto then now() else auto_since end,
         auto = $4, updated_at = now() where key = $1`,
      [template.key, d.subject, d.body, req.body.auto === true]
    );
    return json(res, 200, { ok: true });
  }
  if (req.method === "POST" && action === "test") {
    if (!canMailBuyers()) throw fail(503, "Sending email is not set up on the server yet.");
    const to = cleanEmail(req.body?.email);
    if (!to) throw fail(400, "That email doesn't look right.");
    const d = draft(req.body);
    try {
      await sendBuyerMail({ to, subject: `[Test] ${fill(d.subject, SAMPLE)}`, body: fill(d.body, SAMPLE), attachPdf: template.attach_pdf });
    } catch (err) { throw fail(502, err.message); }
    return json(res, 200, { ok: true });
  }
  return json(res, 405, { error: "Not allowed." });
};

export const overview = async (req, res) => {
  const [counts] = await query(
    `select (select count(*)::int from reviews where status = 'new') as reviews_waiting,
       (select count(*)::int from subscribers where status = 'active') as subscribers,
       (select count(*)::int from subscribers where status = 'active' and created_at > now() - interval '7 days') as subscribers_week,
       (select count(*)::int from emails where status in ('failed', 'bounced', 'complained')) as email_problems,
       (select count(*)::int from orders o where o.status = 'paid' and not exists (
          select 1 from emails e where e.order_id = o.id and e.template in ('playbook', 'playbook-free') and e.status in ('sent', 'delivered'))) as not_emailed`
  );
  const activity = await query(
    `select * from (
       (select case when note is null then 'sale' else 'free' end as kind, coalesce(name, email, 'Someone') as who, coalesce(left(note, 90), country) as detail, amount_cents, paid_at as at from orders order by paid_at desc limit 12)
       union all (select 'download', coalesce(o.name, o.email, 'Someone'), d.file, null, d.created_at from downloads d join orders o on o.id = d.order_id order by d.created_at desc limit 12)
       union all (select 'email', recipient, t.name || ', ' || e.status, null, coalesce(e.sent_at, e.created_at) from emails e join email_templates t on t.key = e.template order by e.id desc limit 12)
       union all (select 'review', name, rating::text, null, created_at from reviews order by created_at desc limit 12)
       union all (select 'subscriber', email, source, null, created_at from subscribers order by created_at desc limit 12)
     ) x order by at desc limit 12`
  );
  return json(res, 200, { counts, activity, salesConnected: salesConnected(), canMailBuyers: canMailBuyers(), salesError: state.error });
};
