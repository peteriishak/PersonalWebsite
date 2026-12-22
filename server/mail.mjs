// Turns text into emails and hands them to Resend. The buyer emails are in shop.mjs, the newsletter
// is here. Newsletter sending stays off until RESEND_API_KEY and
// NEWSLETTER_FROM are set. NEWSLETTER_FROM looks like: Peter Ishak <hello@example.com>

import { query } from "./db.mjs";

export const SITE = "https://peterishak.dev";
const API = process.env.RESEND_API_URL || "https://api.resend.com";
const GAP = Number(process.env.NEWSLETTER_GAP_MS) || 600;

export const canSend = () => Boolean(process.env.RESEND_API_KEY && process.env.NEWSLETTER_FROM);

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const LINK = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
const inline = (s) =>
  esc(s).replace(LINK, '<a href="$2" style="color:#9c4f26">$1</a>').replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

/** A small subset of Markdown: # title, ## headings, lists that start with - or 1., **bold** and
 *  [links](https://...). A link alone in its paragraph becomes a button. */
export const toHtml = (body) =>
  body.replace(/\r/g, "").split(/\n{2,}/).filter((b) => b.trim()).map((block) => {
    const lines = block.trim().split("\n");
    const heading = lines.length === 1 && /^(#{1,3}) (.+)$/.exec(lines[0]);
    if (heading) {
      return heading[1] === "#"
        ? `<h1 style="margin:0 0 18px;font-size:27px;line-height:1.22">${inline(heading[2])}</h1>`
        : `<h2 style="margin:32px 0 10px;font-size:21px;line-height:1.3">${inline(heading[2])}</h2>`;
    }
    const button = lines.length === 1 && /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(lines[0].trim());
    if (button) {
      return `<p style="margin:0 0 22px"><a href="${esc(button[2])}" style="display:inline-block;padding:13px 24px;border-radius:99px;background:#32271f;color:#f8f1e6;font-weight:600;text-decoration:none">${esc(button[1])}</a></p>`;
    }
    for (const [tag, mark] of [["ul", /^[-*] /], ["ol", /^\d+\. /]]) {
      if (lines.every((l) => mark.test(l))) {
        return `<${tag} style="margin:0 0 18px;padding-left:24px">${lines.map((l) => `<li style="margin:0 0 8px">${inline(l.replace(mark, ""))}</li>`).join("")}</${tag}>`;
      }
    }
    return `<p style="margin:0 0 18px">${lines.map(inline).join("<br>")}</p>`;
  }).join("\n");

/** The same text for mail apps that don't show HTML. */
export const toText = (body) =>
  body.replace(/\r/g, "").replace(/^#{1,3} /gm, "").replace(LINK, "$1: $2").replace(/\*\*([^*]+)\*\*/g, "$1");

export const layout = (inner, footer) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;background:#f1e7d8;padding:28px 14px">
<div style="max-width:580px;margin:0 auto;background:#f8f1e6;border-radius:14px;padding:32px 28px;color:#32271f;font:17px/1.62 -apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
${inner}
<p style="margin:32px 0 0;padding-top:18px;border-top:1px solid #dccbb3;font-size:14px;color:#735f4e">${footer}</p>
</div></body></html>`;

/** Hands one email to Resend and returns its id there. */
export const post = async (mail, idempotencyKey) => {
  const res = await fetch(`${API}/emails`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "content-type": "application/json",
      ...(idempotencyKey ? { "idempotency-key": idempotencyKey } : {}),
    },
    body: JSON.stringify(mail),
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) throw Object.assign(new Error(`Resend answered ${res.status}: ${(await res.text()).slice(0, 200)}`), { code: res.status });
  return (await res.json()).id || null;
};

/** What happened to an email after it left: sent, delivered, bounced and so on. */
export const lastEvent = async (providerId) => {
  const res = await fetch(`${API}/emails/${encodeURIComponent(providerId)}`, {
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}` }, signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Resend answered ${res.status}`);
  return (await res.json()).last_event;
};

export const render = (issue, token) => {
  const leave = `${SITE}/newsletter/unsubscribe/?t=${token}`;
  return {
    html: layout(`<h1 style="margin:0 0 22px;font-size:27px;line-height:1.22">${esc(issue.subject)}</h1>\n${toHtml(issue.body)}`,
      `You get this because you signed up on <a href="${SITE}" style="color:#735f4e">peterishak.dev</a>. <a href="${leave}" style="color:#735f4e">Unsubscribe</a>.`),
    text: `${issue.subject}\n\n${toText(issue.body)}\n\nYou get this because you signed up on peterishak.dev.\nUnsubscribe: ${leave}\n`,
    headers: {
      "List-Unsubscribe": `<${SITE}/api/unsubscribe?t=${token}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
};

export const sendOne = (to, issue, token, idempotencyKey) =>
  post({
    from: process.env.NEWSLETTER_FROM,
    to: [to],
    subject: issue.subject,
    ...(process.env.NEWSLETTER_REPLY_TO ? { reply_to: process.env.NEWSLETTER_REPLY_TO } : {}),
    ...render(issue, token),
  }, idempotencyKey);

const running = new Set();

/** Works through everyone still queued for an issue. Safe to call again after a restart: each
 *  email carries a key, so Resend drops a repeat instead of sending it twice. */
export const deliver = async (issueId) => {
  if (running.has(issueId) || !canSend()) return;
  running.add(issueId);
  try {
    const [issue] = await query("select id, subject, body from issues where id = $1 and status = 'sending'", [issueId]);
    while (issue) {
      const [next] = await query(
        `select d.subscriber_id, s.email, s.token, s.status from deliveries d
         join subscribers s on s.id = d.subscriber_id
         where d.issue_id = $1 and d.status = 'queued' order by d.subscriber_id limit 1`,
        [issueId]
      );
      if (!next) {
        await query("update issues set status = 'sent', sent_at = now() where id = $1", [issueId]);
        break;
      }
      let error = null;
      if (next.status !== "active") {
        error = "Unsubscribed before this was sent";
      } else {
        for (let attempt = 1; ; attempt += 1) {
          try {
            await sendOne(next.email, issue, next.token, `issue-${issueId}-${next.subscriber_id}`);
            break;
          } catch (err) {
            // Too many requests or a problem at Resend: wait and retry. Anything else won't improve.
            if (attempt < 4 && (!err.code || err.code === 429 || err.code >= 500)) {
              await new Promise((r) => setTimeout(r, GAP * 4 ** attempt));
              continue;
            }
            error = err.message;
            break;
          }
        }
        await new Promise((r) => setTimeout(r, GAP));
      }
      await query("update deliveries set status = $3, error = $4, updated_at = now() where issue_id = $1 and subscriber_id = $2",
        [issueId, next.subscriber_id, error ? "failed" : "sent", error]);
    }
  } catch (err) {
    console.error(`Sending issue ${issueId} stopped:`, err.message);
  } finally {
    running.delete(issueId);
  }
};

export const resumeSending = async () => {
  if (!canSend()) return;
  try {
    for (const { id } of await query("select id from issues where status = 'sending'")) deliver(id);
  } catch (_) {}
};
