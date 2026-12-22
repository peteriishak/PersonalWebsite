// Playbook sales and the emails buyers get. Once a minute it copies new sales from Whop, sends the
// emails that are due, and asks Resend what happened to the recent ones.
//
//   WHOP_API_KEY, WHOP_ACCOUNT_ID   reading sales, and the PDF and code that go out
//   RESEND_API_KEY, SHOP_FROM       sending, for example: LarkLabs <support@example.com>

import { query } from "./db.mjs";
import { SITE, lastEvent, layout, post, toHtml, toText } from "./mail.mjs";

const API = process.env.WHOP_API_URL || "https://api.whop.com/api/v1";
const PRODUCT = "prod_LzwZN6noiOoiL";
const LESSON = "lesn_5DeqjrWweZraq";
const EVERY = Number(process.env.SHOP_EVERY_MS) || 60000;
const CHECK_AFTER = Number(process.env.SHOP_CHECK_AFTER_S ?? 20);
const REPLY_TO = "peterishak.dev@gmail.com";

export const salesConnected = () => Boolean(process.env.WHOP_API_KEY && process.env.WHOP_ACCOUNT_ID);
export const canMailBuyers = () => Boolean(process.env.RESEND_API_KEY && process.env.SHOP_FROM);
export const state = { syncedAt: null, error: null };

const whop = async (path) => {
  const res = await fetch(API + path, {
    headers: { authorization: `Bearer ${process.env.WHOP_API_KEY}` }, signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Whop answered ${res.status}`);
  return res.json();
};

/* ---------------------------------------------------------------- sales */

const cents = (money) => Math.round(Number(money?.amount || 0) * 100);
const device = (ua) => (!ua ? null : /ipad|tablet/i.test(ua) ? "Tablet" : /mobi|iphone|android/i.test(ua) ? "Mobile" : "Desktop");

/** Keeps only what the admin panel shows. Addresses, card details and IPs stay at Whop. */
export const toOrder = (p) => {
  const refunded = cents(p.refunded_amount);
  return [
    p.id, p.user?.name || p.billing_address?.name || null, p.customer_email || null, cents(p.usd_total), cents(p.amount_after_fees), refunded,
    p.dispute_created_at ? "disputed" : refunded > 0 && refunded >= cents(p.usd_total) ? "refunded" : "paid",
    p.billing_address?.country || p.payment_instrument?.card?.issuing_country || null, device(p.user_agent), p.paid_at,
  ];
};

let syncing;
/** Reads every page, so a refund of an old sale is noticed too. */
export const syncSales = () => {
  syncing ||= (async () => {
    try {
      let after = "";
      for (let page = 0; page < 100; page += 1) {
        const got = await whop(`/payments?account_id=${encodeURIComponent(process.env.WHOP_ACCOUNT_ID)}&product_id=${PRODUCT}&first=50${after}`);
        for (const p of got.data) {
          if (p.product_id !== PRODUCT || !p.paid_at) continue;
          await query(
            `insert into orders (id, name, email, amount_cents, net_cents, refunded_cents, status, country, device, paid_at)
             values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             on conflict (id) do update set name = excluded.name, email = excluded.email, amount_cents = excluded.amount_cents,
               net_cents = excluded.net_cents, refunded_cents = excluded.refunded_cents, status = excluded.status,
               country = excluded.country, device = excluded.device, updated_at = now()`,
            toOrder(p)
          );
        }
        if (!got.page_info?.has_next_page || !got.page_info.end_cursor) break;
        after = `&after=${encodeURIComponent(got.page_info.end_cursor)}`;
      }
      Object.assign(state, { syncedAt: new Date().toISOString(), error: null });
    } catch (err) {
      state.error = err.message;
      throw err;
    } finally {
      syncing = null;
    }
  })();
  return syncing;
};

/* ------------------------------------------------------- the PDF and code */

const FILES = {
  pdf: { name: "The Electronics Homelab Playbook.pdf", type: "application/pdf", starts: "%PDF" },
  code: { name: "playbook-code.zip", type: "application/zip", starts: "PK" },
};
const kept = new Map();

/** The files live in the Whop lesson, never in this repository. A copy is kept for an hour. */
export const bookFile = async (kind) => {
  const file = FILES[kind];
  const hit = kept.get(kind);
  if (hit && Date.now() - hit.at < 3600000) return { ...file, body: hit.body };
  try {
    const found = (await whop(`/course_lessons/${LESSON}`)).attachments?.find((a) => a.content_type === file.type);
    if (!found) throw new Error(`The ${kind} is missing from the Whop lesson`);
    const res = await fetch(found.url, { signal: AbortSignal.timeout(30000) });
    const body = Buffer.from(await res.arrayBuffer());
    if (!res.ok || !body.subarray(0, 8).toString("latin1").startsWith(file.starts)) throw new Error(`The ${kind} could not be read from Whop`);
    kept.set(kind, { at: Date.now(), body });
    return { ...file, body };
  } catch (err) {
    if (hit) return { ...file, body: hit.body };
    throw err;
  }
};

/* --------------------------------------------------------------- emails */

export const firstName = (name) => {
  const word = String(name || "").trim().split(/\s+/)[0];
  // Anything that isn't plainly a name (a handle, an address, code) becomes "there"
  if (!/^\p{L}[\p{L}\p{M}'’-]{1,24}$/u.test(word)) return "there";
  return word[0].toUpperCase() + (word === word.toUpperCase() ? word.slice(1).toLowerCase() : word.slice(1));
};

export const SAMPLE = { name: "Sam", token: "00000000-0000-4000-8000-000000000000" };
export const VARIABLES = ["first_name", "pdf_link", "code_link", "review_link"];

export const fill = (text, order) => {
  const values = {
    first_name: firstName(order.name),
    pdf_link: `${SITE}/api/playbook/pdf?t=${order.token}`,
    code_link: `${SITE}/api/playbook/code?t=${order.token}`,
    review_link: `${SITE}/playbook/review/?utm_source=email&utm_medium=email&utm_campaign=playbook-buyers`,
  };
  return text.replace(/\{(\w+)\}/g, (all, key) => values[key] ?? all);
};

const FOOTER = "You get this because you bought The Electronics Homelab Playbook.";
export const buyerHtml = (body) => layout(toHtml(body), FOOTER);

export const sendBuyerMail = async ({ to, subject, body, attachPdf }, key) => {
  const pdf = attachPdf ? await bookFile("pdf") : null;
  return post({
    from: process.env.SHOP_FROM, to: [to], reply_to: REPLY_TO, subject,
    html: buyerHtml(body), text: `${toText(body)}\n\n${FOOTER}\n`,
    ...(pdf ? { attachments: [{ filename: pdf.name, content: pdf.body.toString("base64") }] } : {}),
  }, key);
};

/** Queues the automatic emails that are due. The unique index makes sure nobody gets one twice. */
const queueDue = () =>
  query(
    `insert into emails (template, order_id, recipient, automatic)
     select t.key, o.id, o.email, true from email_templates t join orders o
       on o.paid_at >= t.auto_since and o.paid_at + make_interval(days => t.delay_days) between now() - interval '14 days' and now()
     where t.auto and o.status = 'paid' and o.email is not null
       and not exists (select 1 from emails e where e.template = t.key and e.order_id = o.id)
     on conflict do nothing`
  );

const TRIES = 5;
let sending;
/** Sends what is queued, one at a time. The text is stored before sending, so a retry is identical
 *  and Resend can recognise it by its key. */
export const sendQueued = () => {
  sending ||= (async () => {
    while (canMailBuyers()) {
      const [mail] = await query(
        `update emails set status = 'sending', attempts = attempts + 1, updated_at = now()
         where id = (select id from emails
           where (status = 'queued' and next_try_at <= now()) or (status = 'sending' and updated_at < now() - interval '5 minutes')
           order by id limit 1 for update skip locked)
         returning *`
      );
      if (!mail) return;
      try {
        const [t] = await query("select subject, body, attach_pdf from email_templates where key = $1", [mail.template]);
        if (mail.body === null) {
          const [order] = await query("select name, token from orders where id = $1", [mail.order_id]);
          mail.subject = fill(t.subject, order || SAMPLE);
          mail.body = fill(t.body, order || SAMPLE);
          await query("update emails set subject = $2, body = $3 where id = $1", [mail.id, mail.subject, mail.body]);
        }
        const id = await sendBuyerMail({ to: mail.recipient, subject: mail.subject, body: mail.body, attachPdf: t.attach_pdf }, `playbook-mail-${mail.id}`);
        await query("update emails set status = 'sent', error = null, provider_id = $2, sent_at = now(), updated_at = now() where id = $1", [mail.id, id]);
      } catch (err) {
        const again = mail.attempts < TRIES && (!err.code || err.code === 429 || err.code >= 500);
        await query(
          `update emails set status = $2, error = $3, updated_at = now(), next_try_at = now() + make_interval(mins => $4) where id = $1`,
          [mail.id, again ? "queued" : "failed", err.message.slice(0, 300), 2 ** mail.attempts]
        );
        console.error(`Buyer email ${mail.id} not sent:`, err.message);
      }
    }
  })().finally(() => { sending = null; });
  return sending;
};

const RESULTS = { delivered: "delivered", opened: "delivered", clicked: "delivered", bounced: "bounced", suppressed: "bounced", complained: "complained", failed: "failed" };
/** Delivered can still turn into a spam complaint later, so recent ones are asked about again. */
const checkSent = async () => {
  const rows = await query(
    `select id, provider_id, status from emails where provider_id is not null and (
       (status = 'sent' and sent_at between now() - interval '3 days' and now() - make_interval(secs => $1)) or
       (status = 'delivered' and sent_at > now() - interval '14 days' and updated_at < now() - interval '12 hours'))
     order by updated_at limit 10`,
    [CHECK_AFTER]
  );
  for (const row of rows) {
    let status = row.status;
    // Resend can need a moment before it knows a new email. One that can't be read must not hold up the rest.
    try { status = RESULTS[await lastEvent(row.provider_id)] || status; } catch (err) { console.error(`Buyer email ${row.id} could not be checked:`, err.message); }
    await query("update emails set status = $2, updated_at = now() where id = $1", [row.id, status]);
    await new Promise((r) => setTimeout(r, 300));
  }
};

const step = async (name, run) => {
  try { await run(); } catch (err) { console.error(`${name} failed:`, err.message); }
};
export const startShop = () => {
  if (!process.env.DATABASE_URL) return;
  const tick = async () => {
    if (salesConnected()) await step("Reading sales from Whop", syncSales);
    if (canMailBuyers()) {
      await step("Queueing buyer emails", queueDue);
      await step("Sending buyer emails", sendQueued);
      await step("Checking sent emails", checkSent);
    }
    setTimeout(tick, EVERY).unref();
  };
  tick();
};
