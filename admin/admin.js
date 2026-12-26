// Sign-in, the menu, and the Subscribers, Reviews and Newsletter tabs. Analytics is in analytics.js,
// and the overview, sales and buyer emails are in shop.js.

import { $, api, date, el, guard, num, sureButton, title } from "./core.js";
import { openAnalytics, redrawAnalytics } from "./analytics.js";
import { emailUnsaved, loadEmails, loadLive, loadOverview, loadSales, redrawOverview, redrawSales } from "./shop.js";

let resizing;
const redraw = () => { clearTimeout(resizing); resizing = setTimeout(() => { if (!$("view-analytics").hidden) redrawAnalytics(); if (!$("view-sales").hidden) redrawSales(); if (!$("view-overview").hidden) redrawOverview(); }, 150); };
addEventListener("resize", redraw);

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

/* ---------------------------------------------------------------- the menu */

const app = $("app");
const store = { get: () => { try { return localStorage.getItem("admin-menu"); } catch (_) { return null; } }, set: (v) => { try { localStorage.setItem("admin-menu", v); } catch (_) { /* private window */ } } };
const fold = (narrow) => {
  app.classList.toggle("is-narrow", narrow);
  const words = narrow ? "Make the menu wide" : "Make the menu narrow";
  $("fold").setAttribute("aria-pressed", String(narrow));
  $("fold").setAttribute("aria-label", words);
  $("fold").title = words;
};
fold(store.get() === "narrow");
$("fold").addEventListener("click", () => { const narrow = !app.classList.contains("is-narrow"); fold(narrow); store.set(narrow ? "narrow" : "wide"); redraw(); });

const small = matchMedia("(max-width: 900px)");
const menu = (open) => {
  app.classList.toggle("is-open", open);
  $("side-shade").hidden = !open;
  $("menu").setAttribute("aria-expanded", String(open));
  // Off the screen, so the keyboard must not reach it either
  $("side").inert = small.matches && !open;
};
small.addEventListener("change", () => menu(false));
$("menu").addEventListener("click", () => { menu(true); $("side").querySelector("[aria-current]").focus(); });
$("side-shade").addEventListener("click", () => menu(false));
addEventListener("keydown", (e) => { if (e.key === "Escape" && app.classList.contains("is-open")) { menu(false); $("menu").focus(); } });
menu(false);

/* ----------------------------------------------------- sign-in and routing */

const VIEWS = { overview: loadOverview, analytics: openAnalytics, sales: loadSales, emails: loadEmails, reviews: loadReviews, subscribers: loadPeople, issues: loadIssues };
let open = "";
const route = () => {
  const [name, part] = location.hash.slice(1).split("/");
  const view = VIEWS[name] ? name : "overview";
  for (const v of Object.keys(VIEWS)) $(`view-${v}`).hidden = v !== view;
  document.querySelectorAll(".side-nav a").forEach((a) => {
    if (a.hash !== `#${view}`) return a.removeAttribute("aria-current");
    a.setAttribute("aria-current", "page");
    $("bar-title").textContent = a.querySelector("span").textContent;
    document.title = `${a.querySelector("span").textContent} | Admin`;
  });
  menu(false);
  if (open !== view) scrollTo(0, 0);
  open = view;
  VIEWS[view](part);
};
// New sales, emails and visitors show up on their own while their tab is open
setInterval(() => {
  if (document.hidden || app.hidden) return;
  if (!$("view-overview").hidden) loadOverview();
  if (!$("view-sales").hidden && !$("view-sales").querySelector("[data-sure]")) loadSales();
}, 60000);
setInterval(() => { if (!document.hidden && !app.hidden && !$("view-overview").hidden) loadLive(); }, 30000);
document.addEventListener("signed-out", () => showLogin());
function showLogin() { app.hidden = true; $("login").hidden = false; $("password").focus(); }
const showApp = () => { $("login").hidden = true; app.hidden = false; route(); };

$("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  guard("login-error", async () => {
    const button = e.target.querySelector("button");
    button.disabled = true;
    try { await api("session", "POST", { password: $("password").value }); $("password").value = ""; showApp(); } finally { button.disabled = false; }
  })();
});
$("sign-out").addEventListener("click", async () => { await api("session", "DELETE").catch(() => {}); location.reload(); });
addEventListener("hashchange", () => { if (!app.hidden) route(); });
api("session").then(showApp, showLogin);
