// Sign-in, tabs, and the Analytics, Subscribers, Reviews and Newsletter tabs. The rest is in shop.js.

import {
  $, api, barChart, barList, cell, compare, country, countPeople, date, el, emptyRow, groupBy, guard, num, pill, shift,
  shortDay, sureButton, title, traffic, tz,
} from "./core.js";
import { emailUnsaved, loadEmails, loadOverview, loadSales, redrawSales } from "./shop.js";

/* ------------------------------------------------------------- analytics */

let data = null;
let days = 30;
let metric = "visitors";
let allLinks = false;
let request = 0;

/** Links inside the site are recorded by address: "/blog/my-post/" reads better as "Blog, my post". */
const linkName = (name) => {
  if (!/^\/[^/]/.test(name)) return name === "/" ? "Home page" : name;
  const [first, ...rest] = name.replace(/[?#].*$/, "").split("/").filter(Boolean);
  return [title(first), ...rest.map((r) => r.replace(/-/g, " "))].join(", ");
};
const when = (at) => { const [day, time] = at.split(" "); return `${day === data.today ? "Today" : shortDay(day)}, ${time}`; };

const rate = (views, clicks) => {
  const visitors = new Set(views.map((v) => v.person));
  const both = [...new Set(clicks.map((c) => c.person))].filter((p) => visitors.has(p)).length;
  return visitors.size ? (both / visitors.size) * 100 : 0;
};
const METRICS = {
  visitors: { name: "Visitors", of: (v) => countPeople(v), show: (n) => num.format(n) },
  views: { name: "Page views", of: (v) => v.reduce((a, r) => a + r.count, 0), show: (n) => num.format(n) },
  clicks: { name: "Clicks", of: (_, c) => c.length, show: (n) => num.format(n) },
  rate: { name: "Visitors who clicked", of: rate, show: (n) => `${Math.round(n)}%` },
};

// Clicking a row anywhere filters the whole report by it
const FILTERS = {
  page: { name: "Page", show: title }, source: { name: "Came from", show: (k) => k }, country: { name: "Country", show: country },
  city: { name: "City", show: (k) => k || "Unknown" }, device: { name: "Device", show: (k) => k || "Unknown" },
  browser: { name: "Browser", show: (k) => k || "Unknown" }, campaign: { name: "Campaign", show: (k) => k },
};
const filters = {};
const pick = (key) => (value) => {
  if (filters[key] === value) delete filters[key]; else filters[key] = value;
  $("f-page").value = filters.page || "";
  draw();
};
const drawFilters = () => {
  const on = Object.entries(filters);
  $("filters").hidden = !on.length;
  $("filters").replaceChildren(...on.map(([key, value]) => {
    const b = el("button", { type: "button", textContent: `${FILTERS[key].name}: ${FILTERS[key].show(value)} ×` });
    b.setAttribute("aria-label", `Remove the filter ${FILTERS[key].name}: ${FILTERS[key].show(value)}`);
    b.addEventListener("click", () => pick(key)(value));
    return b;
  }), ...(on.length > 1 ? [el("button", { type: "button", className: "clear", textContent: "Clear all", onclick: () => { for (const k of Object.keys(filters)) delete filters[k]; $("f-page").value = ""; draw(); } })] : []));
};

const split = () => {
  const start = shift(data.today, 1 - days);
  const match = (r, keys) => keys.every((k) => !(k in filters) || (r[k] || "") === filters[k]);
  const views = data.views.filter((r) => match(r, Object.keys(FILTERS)));
  // A click doesn't record these three, so they come from the same person's page views
  const extra = ["city", "browser", "campaign"].filter((k) => k in filters);
  const people = new Set(data.views.filter((r) => match(r, extra)).map((r) => r.person));
  const clicks = data.clicks.filter((r) => match(r, ["page", "source", "country", "device"]) && (!extra.length || people.has(r.person)));
  const now = (d) => d >= start && d <= data.today;
  const was = (d) => d < start && d >= shift(start, -days);
  return {
    views: views.filter((v) => now(v.day)), clicks: clicks.filter((c) => now(c.at.slice(0, 10))),
    oldViews: views.filter((v) => was(v.day)), oldClicks: clicks.filter((c) => was(c.at.slice(0, 10))),
  };
};
const before = () => (days === 1 ? "yesterday" : `the ${days} days before`);

const drawTiles = (s) => {
  $("tiles").replaceChildren(...Object.entries(METRICS).map(([key, m]) => {
    const now = m.of(s.views, s.clicks);
    const old = m.of(s.oldViews, s.oldClicks);
    let note;
    if (key === "rate" && old) {
      const d = Math.round(now) - Math.round(old);
      note = el("small", { textContent: d ? `${d > 0 ? "Up" : "Down"} ${Math.abs(d)} ${Math.abs(d) === 1 ? "point" : "points"}` : "No change", className: d > 0 ? "up" : d < 0 ? "down" : "" });
    } else note = compare(now, old, m.show, days === 1 ? "yesterday" : "yet");
    const tile = el("button", { type: "button", className: "panel-tile" }, el("span", { textContent: m.name }), el("b", { textContent: m.show(now) }), note);
    tile.setAttribute("aria-pressed", String(metric === key));
    tile.addEventListener("click", () => { metric = key; draw(); $("tiles").querySelector('[aria-pressed="true"]').focus(); });
    return tile;
  }));
};

const drawChart = (s) => {
  const m = METRICS[metric];
  const hourly = days === 1 && metric === "clicks";
  $("chart-title").textContent = `${m.name} per ${hourly ? "hour" : "day"}`;
  const key = [el("span", {}, el("i"), days === 1 ? "Today" : `Last ${days} days`)];
  if (!(days === 1 && !hourly)) key.push(el("span", { className: "was" }, el("i"), before()[0].toUpperCase() + before().slice(1)));
  $("chart-key").replaceChildren(...key);
  $("chart").replaceChildren();
  $("chart-table").replaceChildren();
  if (days === 1 && !hourly) {
    $("chart-key").replaceChildren();
    $("chart").append(el("p", { className: "none", textContent: "One day is a single number, shown above. Choose Clicks to see today by the hour, or a longer range for a chart." }));
    return;
  }

  const byDay = (rows, get) => groupBy(rows, get);
  let list;
  if (hourly) {
    const hour = (rows) => byDay(rows, (c) => c.at.slice(11, 13));
    const [a, b] = [hour(s.clicks), hour(s.oldClicks)];
    list = Array.from({ length: 24 }, (_, h) => { const k = String(h).padStart(2, "0"); return { label: `${k}:00`, oldLabel: `${k}:00 yesterday`, now: (a.get(k) || []).length, old: (b.get(k) || []).length }; });
  } else {
    const [v, c, ov, oc] = [byDay(s.views, (r) => r.day), byDay(s.clicks, (r) => r.at.slice(0, 10)), byDay(s.oldViews, (r) => r.day), byDay(s.oldClicks, (r) => r.at.slice(0, 10))];
    list = Array.from({ length: days }, (_, i) => {
      const day = shift(data.today, i - days + 1);
      const old = shift(day, -days);
      return { label: shortDay(day), oldLabel: shortDay(old), now: m.of(v.get(day) || [], c.get(day) || []), old: m.of(ov.get(old) || [], oc.get(old) || []) };
    });
  }

  barChart($("chart"), $("chart-table"), list, { name: m.name, unit: hourly ? "Hour" : "Day", show: m.show, top: metric === "rate" ? 100 : 0 });
};

const drawList = (id, rows, key) => {
  const groups = [...groupBy(rows, (r) => r[key] || "")].map(([k, list]) => [FILTERS[key].show(k), countPeople(list), undefined, k]).sort((a, b) => b[1] - a[1]).slice(0, 8);
  barList(id, groups, { empty: key === "campaign" ? "No links with a campaign name were used." : "No visitors in this period.", onPick: pick(key), picked: filters[key] });
};

let allCountries = false;
const drawCountries = (s) => {
  const [views, old, clicks] = [groupBy(s.views, (v) => v.country || ""), groupBy(s.oldViews, (v) => v.country || ""), groupBy(s.clicks, (c) => c.country || "")];
  const all = countPeople(s.views) || 1;
  const rows = [...views].map(([k, list]) => ({ k, people: countPeople(list), old: countPeople(old.get(k) || []), views: list.reduce((a, r) => a + r.count, 0), clicks: clicks.get(k) || [], rate: rate(list, clicks.get(k) || []) }))
    .sort((a, b) => b.people - a.people || b.views - a.views);
  $("countries").replaceChildren(...(rows.length ? rows.slice(0, allCountries ? 300 : 10).map((r) => {
    const b = el("button", { type: "button", textContent: country(r.k) });
    b.setAttribute("aria-pressed", String(filters.country === r.k));
    b.addEventListener("click", () => pick("country")(r.k));
    const change = r.people - r.old;
    return el("tr", {}, cell(b), cell(num.format(r.people), "num"), cell(`${Math.round((r.people / all) * 100)}%`, "num"), cell(change ? `${change > 0 ? "+" : "-"}${num.format(Math.abs(change))}` : "Same", `num ${change > 0 ? "up" : change < 0 ? "down" : ""}`),
      cell(num.format(r.views), "num"), cell(num.format(r.clicks.length), "num"), cell(`${Math.round(r.rate)}%`, "num"));
  }) : [emptyRow(7, "No visitors in this period.")]));
  $("countries-more").hidden = rows.length <= 10;
  $("countries-more").textContent = allCountries ? "Show fewer" : `Show all ${rows.length} countries`;
};

const drawLinks = (s) => {
  const kind = $("f-kind").value;
  const clicks = s.clicks.filter((c) => !kind || c.kind === kind);
  const tracked = new Set(data.links.map((l) => l.link));
  const rows = [...groupBy(clicks, (c) => c.link)].map(([link, list]) => ({ link, name: linkName(list[0].name), destination: list[0].destination, list })).sort((a, b) => b.list.length - a.list.length);
  if (!Object.keys(filters).length && (!kind || kind === "outbound")) {
    const seen = new Set(rows.map((r) => r.link));
    for (const l of data.links) if (!seen.has(l.link)) rows.push({ ...l, list: [] });
  }
  const shown = allLinks ? rows : rows.slice(0, 10);
  $("links").replaceChildren(...(shown.length ? shown.map((r) => {
    const n = r.list.length;
    const name = el("td", {}, r.name);
    if (r.destination && r.destination !== r.name) name.append(el("small", { textContent: r.destination }));
    const action = el("td");
    if (tracked.has(r.link)) {
      const b = el("button", { type: "button", textContent: "Copy tracked link" });
      b.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(`${location.origin}/go/${r.link}`); b.textContent = "Copied"; } catch (_) { b.textContent = "Couldn't copy"; }
        $("live").textContent = b.textContent;
        setTimeout(() => { b.textContent = "Copy tracked link"; }, 1600);
      });
      action.append(b);
    }
    return el("tr", {}, name, el("td", { className: "num", textContent: num.format(n) }), el("td", { className: "num", textContent: num.format(countPeople(r.list)) }), el("td", { textContent: n ? when(r.list[0].at) : "No clicks yet" }), action);
  }) : [el("tr", {}, el("td", { className: "none", colSpan: 5, textContent: "No clicks in this period." }))]));
  $("links-more").hidden = rows.length <= 10;
  $("links-more").textContent = allLinks ? "Show fewer" : `Show all ${rows.length} links`;
  $("recent").replaceChildren(...(clicks.length
    ? clicks.slice(0, 20).map((c) => el("tr", {}, ...[when(c.at), linkName(c.name), title(c.page), title(c.placement), c.source, country(c.country), c.device || "Unknown"].map((t) => el("td", { textContent: t }))))
    : [el("tr", {}, el("td", { className: "none", colSpan: 7, textContent: "No clicks in this period." }))]));
};

const draw = () => {
  if (!data) return;
  $("tip").hidden = true;
  const s = split();
  drawTiles(s);
  drawChart(s);
  drawFilters();
  drawList("l-pages", s.views, "page");
  drawList("l-source", s.views, "source");
  drawList("l-campaign", s.views.filter((v) => v.campaign), "campaign");
  drawCountries(s);
  drawList("l-city", s.views.filter((v) => v.city), "city");
  drawList("l-device", s.views, "device");
  drawList("l-browser", s.views, "browser");
  drawLinks(s);
  $("note").textContent = `Times are in ${tz.replace(/_/g, " ")}. New visits can take a minute or two to show up. Bots are not counted.${days === 1 ? " Yesterday is a full day, so today looks low until the evening." : ""}${data.truncated ? " There is more activity than this page can load, so the oldest part is missing." : ""}`;
};

const loadAnalytics = async (fresh) => {
  const mine = (request += 1);
  document.querySelectorAll("[data-days]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.days) === days)));
  $("an-error").textContent = "";
  $("report").classList.add("is-loading");
  try {
    const got = await traffic(days, fresh);
    if (mine !== request) return;
    data = got;
    const select = $("f-page");
    const pages = [...new Set([...data.views, ...data.clicks].map((r) => r.page))].sort();
    select.replaceChildren(el("option", { value: "", textContent: "All pages" }), ...pages.map((p) => el("option", { value: p, textContent: title(p) })));
    if (filters.page && !pages.includes(filters.page)) delete filters.page;
    select.value = filters.page || "";
    draw();
  } catch (err) {
    if (mine === request && !err.signedOut) $("an-error").textContent = err.message;
  } finally {
    if (mine === request) $("report").classList.remove("is-loading");
  }
};
document.querySelectorAll("[data-days]").forEach((b) => b.addEventListener("click", () => { days = Number(b.dataset.days); loadAnalytics(); }));
$("f-page").addEventListener("change", () => { if ($("f-page").value) filters.page = $("f-page").value; else delete filters.page; draw(); });
$("f-kind").addEventListener("change", draw);
$("refresh").addEventListener("click", () => loadAnalytics(true));
$("countries-more").addEventListener("click", () => { allCountries = !allCountries; draw(); });
$("links-more").addEventListener("click", () => { allLinks = !allLinks; draw(); });
let resizing;
addEventListener("resize", () => { clearTimeout(resizing); resizing = setTimeout(() => { if (!$("view-analytics").hidden) draw(); if (!$("view-sales").hidden) redrawSales(); }, 150); });
addEventListener("scroll", () => { $("tip").hidden = true; }, { passive: true });

/* ----------------------------------------------------------- subscribers */

let people = [];

const drawPeople = () => {
  const find = $("s-search").value.trim().toLowerCase();
  const rows = people.filter((p) => p.email.toLowerCase().includes(find));
  $("su-rows").replaceChildren(...(rows.length ? rows.map((p) => {
    const b = sureButton("Delete", "Really delete?", "su-error", async () => { await api(`subscribers/${p.id}`, "DELETE"); await loadPeople(); }, `Delete ${p.email}`);
    return el("tr", {}, el("td", { textContent: p.email }), el("td", {}, el("span", { className: `panel-pill${p.status === "active" ? " good" : ""}`, textContent: p.status === "active" ? "Subscribed" : "Left" })),
      el("td", { textContent: title(p.source) }), el("td", { textContent: date(p.created_at) }), el("td", {}, b));
  }) : [el("tr", {}, el("td", { className: "none", colSpan: 5, textContent: people.length ? "Nobody matches that search." : "Nobody has signed up yet. New sign-ups appear here right away." }))]));
};
const loadPeople = guard("su-error", async () => {
  const got = await api("subscribers");
  people = got.subscribers;
  $("su-tiles").replaceChildren(...[["Subscribed", got.counts.active], ["Joined in the last 7 days", got.counts.week], ["Left", got.counts.left]].map(([k, n]) =>
    el("div", { className: "panel-tile" }, el("span", { textContent: k }), el("b", { textContent: num.format(n) }))));
  drawPeople();
});
$("s-search").addEventListener("input", drawPeople);

/* --------------------------------------------------------------- reviews */

const loadReviews = guard("re-error", async () => {
  const { reviews } = await api("reviews");
  $("re-rows").replaceChildren(...(reviews.length ? reviews.map((r) => {
    const act = (label, run) => {
      const b = el("button", { type: "button", textContent: label });
      b.setAttribute("aria-label", `${label} the review by ${r.name}`);
      b.addEventListener("click", guard("re-error", () => run(b)));
      return b;
    };
    const set = (status) => async () => { await api(`reviews/${r.id}`, "PUT", { status }); await loadReviews(); };
    const actions = el("td", { className: "panel-row-actions" });
    if (r.status !== "public") actions.append(act("Publish", set("public")));
    if (r.status !== "hidden") actions.append(act("Hide", set("hidden")));
    actions.append(sureButton("Delete", "Really delete?", "re-error", async () => { await api(`reviews/${r.id}`, "DELETE"); await loadReviews(); }, `Delete the review by ${r.name}`));
    const label = { new: "Waiting for you", public: "Public", hidden: "Hidden" }[r.status];
    return el("tr", {}, el("td", { textContent: `${r.rating} of 5` }), el("td", { className: "panel-words" }, el("b", { textContent: r.name }), el("p", { textContent: r.body })),
      el("td", {}, el("span", { className: `panel-pill${r.status === "public" ? " good" : ""}`, textContent: label })), el("td", { textContent: date(r.created_at) }), actions);
  }) : [el("tr", {}, el("td", { className: "none", colSpan: 5, textContent: "No reviews yet. New ones wait here until you publish them." }))]));
});

/* ---------------------------------------------------------------- issues */

let issues = [];
let editing = null;
let ready = false;
let saved = "";
let polling;

const text = () => JSON.stringify([$("is-subject").value, $("is-body").value]);
const openEditor = (issue) => {
  editing = issue;
  $("editor").hidden = false;
  $("is-subject").value = issue.subject;
  $("is-body").value = issue.body;
  saved = text();
  $("is-status").textContent = "";
  $("is-confirm").hidden = true;
  $("is-send").disabled = $("is-send-test").disabled = !ready;
  $("editor").scrollIntoView({ block: "center" });
  $("is-subject").focus({ preventScroll: true });
};
const loadIssues = guard("is-error", async () => {
  const got = await api("issues");
  issues = got.issues;
  ready = got.canSend;
  $("is-setup").hidden = ready;
  $("is-setup").textContent = "You can write and save drafts now. Sending is off until an email address for the newsletter is connected on the server.";
  $("is-rows").replaceChildren(...(issues.length ? issues.map((i) => {
    const name = el("td");
    if (i.status === "draft") {
      const b = el("button", { type: "button", textContent: i.subject || "No subject yet" });
      b.addEventListener("click", () => openEditor(i));
      name.append(b);
    } else name.append(i.subject);
    const label = { draft: "Draft", sending: `Sending, ${i.delivered + i.failed} of ${i.total}`, sent: "Sent" }[i.status];
    return el("tr", {}, name, el("td", {}, el("span", { className: `panel-pill${i.status === "sent" ? " good" : ""}`, textContent: label })),
      el("td", { className: "num", textContent: num.format(i.delivered) }), el("td", { className: "num", textContent: num.format(i.failed) }), el("td", { textContent: date(i.sent_at || i.updated_at) }));
  }) : [el("tr", {}, el("td", { className: "none", colSpan: 5, textContent: "Nothing written yet. Start with Write an issue." }))]));
  clearTimeout(polling);
  if (issues.some((i) => i.status === "sending") && !$("view-issues").hidden) polling = setTimeout(loadIssues, 4000);
});
const saveDraft = async () => {
  const body = { subject: $("is-subject").value, body: $("is-body").value };
  if (editing.id) await api(`issues/${editing.id}`, "PUT", body);
  else editing = { ...editing, ...(await api("issues", "POST", body)) };
  saved = text();
};
$("new-issue").addEventListener("click", () => openEditor({ id: null, subject: "", body: "" }));
$("editor").addEventListener("submit", (e) => { e.preventDefault(); guard("is-error", async () => { await saveDraft(); $("is-status").textContent = "Draft saved."; await loadIssues(); })(); });
$("is-delete").addEventListener("click", guard("is-error", async () => {
  if (editing.id) await api(`issues/${editing.id}`, "DELETE");
  $("editor").hidden = true;
  await loadIssues();
}));
$("is-send-test").addEventListener("click", guard("is-error", async () => {
  $("is-status").textContent = "Sending the test…";
  try {
    await saveDraft();
    await api(`issues/${editing.id}/test`, "POST", { email: $("is-test").value });
    $("is-status").textContent = `Test sent to ${$("is-test").value}.`;
  } catch (err) { $("is-status").textContent = ""; throw err; }
}));
$("is-send").addEventListener("click", guard("is-error", async () => {
  await saveDraft();
  const { counts } = await api("subscribers");
  $("is-confirm-text").textContent = `This goes to ${num.format(counts.active)} ${counts.active === 1 ? "person" : "people"} and can't be undone.`;
  $("is-confirm").hidden = false;
  $("is-no").focus();
}));
$("is-no").addEventListener("click", () => { $("is-confirm").hidden = true; });
$("is-yes").addEventListener("click", guard("is-error", async () => {
  $("is-yes").disabled = true;
  try {
    await saveDraft();
    await api(`issues/${editing.id}/send`, "POST");
    $("editor").hidden = true;
    await loadIssues();
  } finally { $("is-yes").disabled = false; }
}));
addEventListener("beforeunload", (e) => { if ((!$("editor").hidden && text() !== saved) || emailUnsaved()) e.preventDefault(); });

/* ------------------------------------------------------ sign-in and tabs */

const VIEWS = { overview: loadOverview, analytics: () => loadAnalytics(), sales: loadSales, emails: loadEmails, subscribers: loadPeople, issues: loadIssues, reviews: loadReviews };
const route = () => {
  const view = VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : "overview";
  for (const v of Object.keys(VIEWS)) $(`view-${v}`).hidden = v !== view;
  document.querySelectorAll(".panel-tabs a").forEach((a) => (a.hash === `#${view}` ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  document.querySelector(".panel-tabs [aria-current]").scrollIntoView({ block: "nearest", inline: "center" });
  VIEWS[view]();
};
// New sales and emails show up on their own while one of these tabs is open
setInterval(() => {
  if (document.hidden || $("app").hidden) return;
  if (!$("view-overview").hidden) loadOverview();
  if (!$("view-sales").hidden && !$("view-sales").querySelector("[data-sure]")) loadSales();
}, 60000);
document.addEventListener("signed-out", () => showLogin());
function showLogin() { $("app").hidden = true; $("login").hidden = false; $("password").focus(); }
const showApp = () => { $("login").hidden = true; $("app").hidden = false; route(); };

$("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  guard("login-error", async () => {
    const button = e.target.querySelector("button");
    button.disabled = true;
    try { await api("session", "POST", { password: $("password").value }); $("password").value = ""; showApp(); } finally { button.disabled = false; }
  })();
});
$("sign-out").addEventListener("click", async () => { await api("session", "DELETE").catch(() => {}); location.reload(); });
addEventListener("hashchange", () => { if (!$("app").hidden) route(); });
api("session").then(showApp, showLogin);
