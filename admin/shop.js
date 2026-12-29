// The Overview, Sales and Emails tabs.

import { barChart, funnel, lineChart, spark, withTip } from "./charts.js";
import {
  $, api, barList, cell, compare, country, countPeople, date, dayOf, el, emptyRow, groupBy, guard, money, num, pill,
  shift, shortDay, sureButton, time, title, today, traffic,
} from "./core.js";

const kept = (o) => (o.status === "disputed" ? 0 : o.amount_cents - o.refunded_cents);
const net = (o) => (o.status === "disputed" ? 0 : Math.max(0, o.net_cents - o.refunded_cents));
// Until the end of December 2026 the book could be taken for $0 with a note. Those copies never count as sales.
const isFree = (o) => o.note != null;
const isSale = (o) => !isFree(o);
const sum = (rows, of) => rows.reduce((a, r) => a + of(r), 0);
const between = (rows, from, to) => rows.filter((o) => { const d = dayOf(o.paid_at); return d >= from && d <= to; });
const tile = (name, value, note, href) =>
  el(href ? "a" : "div", { className: "panel-tile", ...(href ? { href } : {}) }, el("span", { textContent: name }), el("b", { textContent: value }), note instanceof Node ? note : el("small", { textContent: note || "" }));

const MAIL = {
  queued: ["Waiting", ""], sending: ["Sending", ""], sent: ["Sent", "good"], delivered: ["Delivered", "good"],
  bounced: ["Bounced", "bad"], complained: ["Marked as spam", "bad"], failed: ["Failed", "bad"],
};

/* -------------------------------------------------------------- overview */

const ACTIVITY = {
  sale: (a) => [`${a.who} bought the playbook`, [money(a.amount_cents), a.detail && country(a.detail)].filter(Boolean).join(", "), "#sales"],
  free: (a) => [`${a.who} took a free copy`, a.detail, "#sales"],
  download: (a) => [`${a.who} downloaded the ${a.detail === "pdf" ? "PDF" : "prompts"}`, "", "#sales"],
  email: (a) => [`Email to ${a.who}`, a.detail, "#emails"],
  review: (a) => [`${a.who} left a review`, `${a.detail} of 5 stars`, "#reviews"],
  subscriber: (a) => [`${a.who} joined the newsletter`, title(a.detail), "#subscribers"],
};

const badge = (view, n) => { $(`badge-${view}`).hidden = !n; $(`badge-${view}`).textContent = n > 99 ? "99+" : n; };
const perDay = (rows, day, of) => { const by = groupBy(rows, day); return (d) => of(by.get(d) || []); };

let seen = null;
export const redrawOverview = () => { if (seen) drawOverview(); };
const drawOverview = () => {
  const { o, s, d } = seen;
  const c = o.counts;
  const t = today();
  const daysNow = Array.from({ length: 30 }, (_, i) => shift(t, i - 29));
  const sold = s.orders.filter(isSale);
  const month = between(sold, shift(t, -29), t);
  const before = between(sold, shift(t, -59), shift(t, -30));
  const shape = (rows, of) => spark(daysNow.slice(0, -1).map(perDay(rows, (r) => dayOf(r.paid_at), of)));

  const views = d ? d.views : [];
  const nowViews = views.filter((v) => v.day >= daysNow[0]);
  const oldViews = views.filter((v) => v.day < daysNow[0] && v.day >= shift(t, -59));
  const visitorsOn = perDay(views, (v) => v.day, countPeople);
  const tiles = [
    d ? tile("Visitors", num.format(countPeople(nowViews)), compare(countPeople(nowViews), countPeople(oldViews), (n) => num.format(n)), "#analytics") : tile("Visitors", "–", seen.error || "Loading", "#analytics"),
    tile("Revenue", money(sum(month, kept)), compare(sum(month, kept), sum(before, kept), money), "#sales"),
    tile("Sales", num.format(month.length), compare(month.length, before.length, (n) => num.format(n)), "#sales"),
    tile("Subscribers", num.format(c.subscribers), c.subscribers_week ? `${num.format(c.subscribers_week)} joined this week` : "Nobody new this week", "#subscribers"),
  ];
  if (d) tiles[0].append(spark(daysNow.slice(0, -1).map(visitorsOn)));
  tiles[1].append(shape(month, (r) => sum(r, kept)));
  tiles[2].append(shape(month, (r) => r.length));
  $("ov-tiles").replaceChildren(...tiles);

  if (d) {
    lineChart($("ov-chart"), $("ov-table"), daysNow.map((day, i) => ({ label: shortDay(day), oldLabel: shortDay(shift(day, -30)), now: visitorsOn(day), old: visitorsOn(shift(day, -30)), partial: i === 29 })), { name: "Visitors", unit: "Day", show: (n) => num.format(n), height: innerWidth > 1240 ? 400 : 280 });
    const top = (key, name) => [...groupBy(nowViews, (v) => v[key])].map(([k, rows]) => [name(k), countPeople(rows)]).sort((a, b) => b[1] - a[1]).slice(0, 7);
    barList("ov-pages", top("page", title), { empty: "No visitors yet." });
    barList("ov-sources", top("source", (k) => k), { empty: "No visitors yet." });
    const on = (link) => countPeople(d.clicks.filter((x) => x.link === link && x.at.slice(0, 10) >= daysNow[0]));
    funnel($("ov-funnel"), [["Looked at the playbook", countPeople(nowViews.filter((v) => v.page === "playbook"))], ["Pressed Get the Playbook", on("playbook-cta")], ["Opened the checkout", on("playbook")], ["Bought it", month.length]], "Nobody looked at the playbook in this period.");
  } else if (seen.error) for (const id of ["ov-chart", "ov-pages", "ov-sources", "ov-funnel"]) $(id).replaceChildren(el(id === "ov-pages" || id === "ov-sources" ? "li" : "p", { className: "none", textContent: seen.error }));

  const todo = [];
  const add = (n, one, many, href) => { if (n) todo.push([n === 1 ? one : many.replace("#", num.format(n)), href]); };
  add(c.not_emailed, "1 buyer hasn't received the PDF by email", "# buyers haven't received the PDF by email", "#sales");
  add(c.email_problems, "1 email didn't arrive", "# emails didn't arrive", "#emails");
  add(c.reviews_waiting, "1 review is waiting for you", "# reviews are waiting for you", "#reviews");
  if (!o.salesConnected) todo.push(["Sales are not connected on the server yet", "#sales"]);
  if (o.salesError) todo.push([`Sales could not be updated: ${o.salesError}`, "#sales"]);
  if (!o.canMailBuyers) todo.push(["Buyer emails are off until a sending address is set on the server", "#emails"]);
  $("ov-todo").replaceChildren(...(todo.length
    ? todo.map(([text, href]) => el("li", {}, el("a", { href, textContent: text })))
    : [el("li", { className: "none", textContent: "Nothing right now. You're all caught up." })]));
  badge("sales", c.not_emailed);
  badge("emails", c.email_problems);
  badge("reviews", c.reviews_waiting);

  $("ov-activity").replaceChildren(...(o.activity.length ? o.activity.slice(0, 7).map((a) => {
    const [text, detail, href] = ACTIVITY[a.kind](a);
    return el("li", { className: `is-${a.kind}` }, el("a", { href }, el("span", { textContent: text }), el("small", { textContent: detail })), el("time", { textContent: time(a.at) }));
  }) : [el("li", { className: "none", textContent: "Sales, sign-ups, emails and reviews show up here." })]));
};

export const loadOverview = guard("ov-error", async () => {
  loadLive();
  const [o, s] = await Promise.all([api("overview"), api("sales")]);
  seen = { ...seen, o, s };
  drawOverview();
  try { seen = { ...seen, d: await traffic(30), error: "" }; } catch (err) {
    if (err.signedOut) throw err;
    seen = { ...seen, error: err.message };
  }
  drawOverview();
});

/** Who is on the site: people in the last 5 minutes, and page views of the last half hour. */
export const loadLive = async () => {
  let views;
  try { ({ views } = await api("live")); } catch (err) {
    if (!err.signedOut) { $("now-count").textContent = "–"; $("now-label").textContent = err.message; }
    return;
  }
  const here = views.filter((v) => v.ago < 300);
  const people = countPeople(here);
  $("now-count").textContent = num.format(people);
  $("now-label").textContent = people === 1 ? "person in the last 5 minutes" : "people in the last 5 minutes";
  const minutes = new Array(30).fill(0);
  for (const v of views) minutes[29 - Math.min(29, Math.floor(v.ago / 60))] += 1;
  const max = Math.max(1, ...minutes);
  $("now-bars").replaceChildren(...minutes.map((n, i) => {
    const bar = el("i");
    bar.style.height = `${n ? Math.max(8, (n / max) * 100) : 3}%`;
    return withTip(el("span", { className: n ? "on" : "" }, bar), i === 29 ? "This minute" : `${29 - i} min ago`, `${num.format(n)} page ${n === 1 ? "view" : "views"}`);
  }));
  // One line per person: the page they opened last
  const last = new Map();
  for (const v of views) if (!last.has(v.person)) last.set(v.person, v);
  $("now-list").replaceChildren(...(last.size ? [...last.values()].slice(0, 4).map((v) => el("li", {}, el("span", {}, el("b", { textContent: title(v.page) }), el("small", { textContent: `${country(v.country)}, from ${v.source}` })), el("time", { textContent: v.ago < 60 ? "Now" : `${Math.floor(v.ago / 60)} min` })))
    : [el("li", { className: "none", textContent: "No visits in the last 30 minutes." })]));
};

/* ----------------------------------------------------------------- sales */

let shop = null;
let days = 30;
let metric = "revenue";
// Sales from before this moment had a fixed price
const PAY_WHAT_YOU_WANT = "2026-12-25T19:45:00Z";
const METRICS = {
  revenue: { name: "Revenue", of: (rows) => sum(rows, kept), show: money },
  net: { name: "After fees", of: (rows) => sum(rows, net), show: money },
  sales: { name: "Sales", of: (rows) => rows.filter(isSale).length, show: (n) => num.format(n) },
  free: { name: "Free copies", of: (rows) => rows.filter(isFree).length, show: (n) => num.format(n) },
  refunds: { name: "Refunded", of: (rows) => sum(rows, (o) => (o.status === "disputed" ? o.amount_cents : o.refunded_cents)), show: money },
};

const period = () => {
  const end = today();
  const first = shop.orders.length ? dayOf(shop.orders.at(-1).paid_at) : end;
  // "All time" starts at the first sale, but never shows fewer than 7 days
  const start = days ? shift(end, 1 - days) : [first, shift(end, -6)].sort()[0];
  return { start, end, rows: between(shop.orders, start, end), old: days ? between(shop.orders, shift(start, -days), shift(start, -1)) : [] };
};

// What the buyer chose, before tax. Older orders may only have the total.
const chosen = (o) => o.price_cents ?? o.amount_cents;
const CHOICES = [100, 500, 1000, 1500];
const PRICES = [...CHOICES.map((c) => [`$${c / 100}`, (o) => chosen(o) === c]), ["Custom amount", (o) => !CHOICES.includes(chosen(o)) && o.paid_at >= PAY_WHAT_YOU_WANT], ["Old fixed price", (o) => !CHOICES.includes(chosen(o)) && o.paid_at < PAY_WHAT_YOU_WANT]];

const drawSales = () => {
  const p = period();
  document.querySelectorAll("[data-sale-days]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.saleDays) === days)));
  $("sa-tiles").replaceChildren(...Object.entries(METRICS).map(([key, m]) => {
    const now = m.of(p.rows);
    const b = el("button", { type: "button", className: "panel-tile" }, el("span", { textContent: m.name }), el("b", { textContent: m.show(now) }),
      days ? compare(now, m.of(p.old), m.show) : el("small", { textContent: "All time" }));
    b.setAttribute("aria-pressed", String(metric === key));
    b.addEventListener("click", () => { metric = key; drawSales(); $("sa-tiles").querySelector('[aria-pressed="true"]').focus(); });
    return b;
  }));

  const m = METRICS[metric];
  const span = Math.round((Date.parse(p.end) - Date.parse(p.start)) / 86400000) + 1;
  const monthly = span > 92;
  let list;
  if (monthly) {
    const by = groupBy(p.rows, (o) => dayOf(o.paid_at).slice(0, 7));
    list = [];
    for (let k = p.start.slice(0, 7); k <= p.end.slice(0, 7); k = shift(`${k}-28`, 5).slice(0, 7)) {
      list.push({ label: new Intl.DateTimeFormat("en-US", { month: "short", year: "2-digit", timeZone: "UTC" }).format(new Date(`${k}-01T00:00:00Z`)), now: m.of(by.get(k) || []) });
    }
  } else {
    const [by, was] = [groupBy(p.rows, (o) => dayOf(o.paid_at)), groupBy(p.old, (o) => dayOf(o.paid_at))];
    list = Array.from({ length: span }, (_, i) => {
      const day = shift(p.start, i);
      const old = shift(day, -days);
      return { label: shortDay(day), now: m.of(by.get(day) || []), ...(days ? { oldLabel: shortDay(old), old: m.of(was.get(old) || []) } : {}) };
    });
  }
  $("sa-chart-title").textContent = `${m.name} per ${monthly ? "month" : "day"}`;
  $("sa-chart-key").replaceChildren(el("span", {}, el("i"), days ? `Last ${days} days` : "All time"), ...(days ? [el("span", { className: "was" }, el("i"), `The ${days} days before`)] : []));
  barChart($("sa-chart"), $("sa-table"), list, { name: m.name, unit: monthly ? "Month" : "Day", show: m.show });

  const find = $("sa-search").value.trim().toLowerCase();
  const rows = p.rows.filter((o) => `${o.name || ""} ${o.email || ""} ${country(o.country)}`.toLowerCase().includes(find));
  $("sa-rows").replaceChildren(...(rows.length ? rows.map((o) => {
    const buyer = el("td", {}, o.name || "No name");
    buyer.append(el("small", { className: "under", textContent: o.email || "No email address" }));
    const status = isFree(o) ? pill("Free") : o.status === "paid" ? (o.refunded_cents ? pill("Part refunded") : pill("Paid", "good")) : pill(o.status === "refunded" ? "Refunded" : "Disputed", "bad");
    const mail = MAIL[o.email_status];
    const again = ["sent", "delivered"].includes(o.email_status);
    const send = o.email && o.status === "paid"
      ? sureButton(again ? "Send again" : "Send the PDF", "Send it now?", "sa-error", async () => {
        const got = await api(`sales/${o.id}/email`, "POST", { template: isFree(o) ? "playbook-free" : "playbook" });
        await loadSales();
        if (!["sent", "delivered"].includes(got.status)) throw new Error(`The email is not out yet: ${got.error || "it will be tried again in a few minutes"}`);
      }, `Send the PDF to ${o.name || o.email}`)
      : "";
    return el("tr", {}, cell(time(o.paid_at)), buyer, cell(country(o.country)), cell(money(o.amount_cents), "num"), cell(money(net(o)), "num"), cell(status),
      cell(mail ? pill(...mail) : pill("Not sent")), cell(o.downloads ? `${o.downloads}, last ${time(o.downloaded_at)}` : "None yet"), cell(send));
  }) : [emptyRow(9, shop.orders.length ? "No sales match." : "No sales yet. A new sale appears here within a minute.")]));
  $("sa-note").textContent = shop.connected
    ? `${shop.error ? `Whop could not be reached (${shop.error}). ` : ""}${shop.syncedAt ? `Updated ${time(shop.syncedAt)}.` : "Waiting for the first update."} Only playbook sales are counted. After fees is what Whop pays you.`
    : "Sales are not connected on the server yet. It needs WHOP_API_KEY and WHOP_ACCOUNT_ID.";
  const notes = p.rows.filter((o) => o.note || o.buyer_note);
  $("sa-notes").hidden = !notes.length;
  $("sa-notes-list").replaceChildren(...notes.slice(0, 100).map((o) => el("li", {},
    el("p", { textContent: o.note || o.buyer_note }), el("small", { textContent: [money(chosen(o)), o.name, o.email, time(o.paid_at)].filter(Boolean).join(", ") }))));
  drawFunnel(p);
};

let funnels = 0;
/** From visiting the page to buying. Traffic goes back 90 days at most. */
const drawFunnel = async (p) => {
  const mine = (funnels += 1);
  const range = days || 90;
  let d;
  try { d = await traffic(range); } catch (err) {
    if (mine === funnels && !err.signedOut) $("sa-funnel").replaceChildren(el("p", { className: "none", textContent: err.message }));
    return;
  }
  if (mine !== funnels) return;
  const start = shift(d.today, 1 - range);
  const views = d.views.filter((v) => v.page === "playbook" && v.day >= start);
  const on = (link) => d.clicks.filter((c) => c.link === link && c.at.slice(0, 10) >= start);
  const clicks = on("playbook");
  const wanted = countPeople(on("playbook-cta"));
  const samples = countPeople(on("playbook-sample"));
  const orders = p.rows.filter((o) => dayOf(o.paid_at) >= start);
  const sold = orders.filter(isSale);
  const free = orders.length - sold.length;
  const [seen, opened] = [countPeople(views), countPeople(clicks)];
  const of = (n, all, words) => (all && n <= all ? `${num.format(n)}, ${Math.round((n / all) * 100)}% ${words}` : num.format(n));
  funnel($("sa-funnel"), [
    ["Looked at the playbook page", seen],
    ["Pressed Get the Playbook", wanted, of(wanted, seen, "of visitors")],
    ["Opened the checkout", opened, of(opened, seen, "of visitors")],
    ["Bought it", sold.length, of(sold.length, seen, "of visitors")],
  ], "Nobody visited the playbook page in this period.");
  $("sa-samples").textContent = `${num.format(samples)} ${samples === 1 ? "person" : "people"} took the free sample${free ? `, and ${num.format(free)} ${free === 1 ? "person" : "people"} took the whole book when it could be $0` : ""}.`;
  const all = samples + orders.length;
  barList("sa-prices", [["Only the free sample", samples], ["$0, with a note", free], ...PRICES.map(([name, is]) => [name, sold.filter(is).length])]
    .filter(([name, n]) => n || !["Old fixed price", "$0, with a note"].includes(name)).map(([name, n]) => [name, n, all ? `${num.format(n)}, ${Math.round((n / all) * 100)}%` : "0"]));
  $("sa-average").textContent = [
    sold.length ? `Average price paid: ${money(Math.round(sum(sold, chosen) / sold.length))}.` : "No sales in this period.",
    seen ? `Revenue per visitor: ${money(Math.round(sum(sold, kept) / seen))}.` : "",
  ].join(" ").trim();
  const top = (rows, key) => [...groupBy(rows, key)].map(([k, list]) => [k, countPeople(list)]).sort((a, b) => b[1] - a[1]).slice(0, 8);
  barList("sa-sources", top(clicks, (c) => c.source), { empty: "Nobody opened the checkout in this period." });

  const codes = groupBy(views, (v) => v.country || "");
  const checkouts = groupBy(clicks, (c) => c.country || "");
  const buyers = groupBy(sold, (o) => o.country || "");
  const table = [...new Set([...codes.keys(), ...checkouts.keys(), ...buyers.keys()])].map((k) => ({
    k, seen: countPeople(codes.get(k) || []), opened: countPeople(checkouts.get(k) || []), sales: (buyers.get(k) || []).length, revenue: sum(buyers.get(k) || [], kept),
  })).sort((a, b) => b.revenue - a.revenue || b.sales - a.sales || b.opened - a.opened || b.seen - a.seen).slice(0, 25);
  $("sa-countries").replaceChildren(...(table.length ? table.map((r) => el("tr", {}, cell(country(r.k)), ...[num.format(r.seen), num.format(r.opened), num.format(r.sales), money(r.revenue)].map((t) => cell(t, "num"))))
    : [emptyRow(5, "Nobody visited the playbook page in this period.")]));
};

export const loadSales = guard("sa-error", async () => {
  shop = await api("sales");
  drawSales();
});
export const redrawSales = () => { if (shop) drawSales(); };
document.querySelectorAll("[data-sale-days]").forEach((b) => b.addEventListener("click", () => { days = Number(b.dataset.saleDays); redrawSales(); }));
$("sa-search").addEventListener("input", redrawSales);
$("sa-sync").addEventListener("click", guard("sa-error", async () => {
  $("sa-sync").disabled = true;
  try { await api("sales/sync", "POST"); await loadSales(); } finally { $("sa-sync").disabled = false; }
}));

/* ---------------------------------------------------------------- emails */

let mail = null;
let editing = null;
let saved = "";
let previewing = 0;

const values = () => ({ subject: $("em-subject").value, body: $("em-body").value, auto: $("em-auto").checked });
export const emailUnsaved = () => !$("em-editor").hidden && JSON.stringify(values()) !== saved;
const show = (frame, html) => { frame.srcdoc = html; };

const preview = async () => {
  const mine = (previewing += 1);
  try {
    const got = await api("emails/templates/preview", "POST", values());
    if (mine !== previewing) return;
    $("em-preview-subject").textContent = got.subject;
    show($("em-preview"), got.html);
    $("em-preview-error").textContent = "";
  } catch (err) { if (mine === previewing && !err.signedOut) $("em-preview-error").textContent = err.message; }
};
let typing;
for (const id of ["em-subject", "em-body"]) $(id).addEventListener("input", () => { clearTimeout(typing); typing = setTimeout(preview, 350); });

const edit = (t) => {
  if (emailUnsaved() && editing.key !== t.key && !$("em-status").dataset.warned) {
    $("em-status").dataset.warned = "1";
    $("em-status").textContent = "You have changes here that aren't saved. Save them, or choose Edit again to drop them.";
    return;
  }
  delete $("em-status").dataset.warned;
  editing = t;
  $("em-editor").hidden = false;
  $("em-title").textContent = t.name;
  $("em-subject").value = t.subject;
  $("em-body").value = t.body;
  $("em-auto").checked = t.auto;
  $("em-auto-text").textContent = t.audience === "free" ? "Send automatically after each free copy" : t.delay_days ? `Send automatically, ${t.delay_days} days after each sale from now on` : "Send automatically after each sale";
  $("em-attached").hidden = !t.attach_pdf;
  $("em-test-send").disabled = !mail.canSend;
  $("em-status").textContent = "";
  saved = JSON.stringify(values());
  preview();
  $("em-editor").scrollIntoView({ block: "start" });
  $("em-subject").focus({ preventScroll: true });
};

const drawLog = () => {
  const [template, status, find] = [$("em-f-template").value, $("em-f-status").value, $("em-search").value.trim().toLowerCase()];
  const rows = mail.log.filter((e) => (!template || e.template === template) && (!status || MAIL[e.status][1] === status) && `${e.recipient} ${e.name || ""}`.toLowerCase().includes(find));
  const names = new Map(mail.templates.map((t) => [t.key, t.name]));
  $("em-log").replaceChildren(...(rows.length ? rows.slice(0, 200).map((e) => {
    const to = el("td", {}, e.name || e.recipient);
    if (e.name) to.append(el("small", { className: "under", textContent: e.recipient }));
    const state = cell(pill(...MAIL[e.status]));
    if (e.error) state.append(el("small", { className: "under", textContent: e.error }));
    const open = el("button", { type: "button", textContent: "View" });
    open.setAttribute("aria-label", `View the email to ${e.recipient}`);
    open.addEventListener("click", guard("em-error", async () => {
      const got = await api(`emails/${e.id}`);
      $("mail-subject").textContent = got.subject;
      show($("mail-frame"), got.html);
      $("mail-view").showModal();
    }));
    return el("tr", {}, cell(time(e.at)), to, cell(`${names.get(e.template)}${e.automatic ? "" : ", sent by you"}`), state, cell(e.template.startsWith("playbook") ? (e.downloaded ? "Yes" : "Not yet") : ""), cell(open));
  }) : [emptyRow(6, mail.log.length ? "No emails match." : "No emails yet. Every email to a buyer is listed here.")]));
};

export const loadEmails = guard("em-error", async () => {
  mail = await api("emails");
  $("em-setup").hidden = mail.canSend;
  $("em-setup").textContent = "Sending is off until RESEND_API_KEY and SHOP_FROM are set on the server. You can edit the templates now.";
  const all = (of) => sum(mail.templates, of);
  const sent = all((t) => t.sent);
  const delivered = all((t) => t.delivered);
  $("em-tiles").replaceChildren(
    tile("Sent", num.format(sent), mail.from ? `From ${mail.from}` : ""),
    tile("Delivered", num.format(delivered), sent ? `${Math.round((delivered / sent) * 100)}% of sent` : ""),
    tile("Problems", num.format(all((t) => t.problems)), "Bounced, failed or marked as spam"),
    tile("Waiting", num.format(all((t) => t.waiting)), "Goes out within a minute"),
  );
  $("em-templates").replaceChildren(...mail.templates.map((t) => {
    const b = el("button", { type: "button", textContent: "Edit" });
    b.setAttribute("aria-label", `Edit ${t.name}`);
    b.addEventListener("click", () => edit(t));
    const name = el("td", { className: "panel-words" }, el("b", { textContent: t.name }), el("p", { textContent: t.about }));
    return el("tr", {}, name, cell(t.auto ? pill("Automatic", "good") : pill("Off")), cell(num.format(t.sent), "num"), cell(num.format(t.delivered), "num"), cell(num.format(t.problems), "num"), cell(t.last_sent ? time(t.last_sent) : "Never"), cell(b));
  }));
  const pick = $("em-f-template");
  const keep = pick.value;
  pick.replaceChildren(el("option", { value: "", textContent: "All templates" }), ...mail.templates.map((t) => el("option", { value: t.key, textContent: t.name })));
  pick.value = keep;
  $("em-vars").textContent = `These are filled in for each buyer: ${mail.variables.map((v) => `{${v}}`).join("  ")}`;
  drawLog();
});
for (const id of ["em-f-template", "em-f-status"]) $(id).addEventListener("change", drawLog);
$("em-search").addEventListener("input", drawLog);
$("em-editor").addEventListener("submit", (e) => {
  e.preventDefault();
  guard("em-error", async () => {
    await api(`emails/templates/${editing.key}`, "PUT", values());
    saved = JSON.stringify(values());
    $("em-status").textContent = `Saved ${time(new Date())}. The next email uses this text.`;
    await loadEmails();
  })();
});
$("em-close").addEventListener("click", () => {
  if (emailUnsaved() && !$("em-close").dataset.sure) {
    $("em-close").dataset.sure = "1";
    $("em-close").textContent = "Drop my changes?";
    setTimeout(() => { delete $("em-close").dataset.sure; $("em-close").textContent = "Close"; }, 4000);
    return;
  }
  $("em-editor").hidden = true;
});
$("em-test-send").addEventListener("click", guard("em-error", async () => {
  $("em-status").textContent = "Sending the test…";
  try {
    await api(`emails/templates/${editing.key}/test`, "POST", { ...values(), email: $("em-test").value });
    $("em-status").textContent = `Test sent to ${$("em-test").value}. Its download links are only examples.`;
  } catch (err) { $("em-status").textContent = ""; throw err; }
}));
$("mail-close").addEventListener("click", () => $("mail-view").close());
