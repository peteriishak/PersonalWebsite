const $ = (id) => document.getElementById(id);
const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const num = new Intl.NumberFormat("en-US");

// Everything from the server is set as text, never as HTML.
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const svgEl = (tag, attrs = {}, text) => {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};

const api = async (path, method = "GET", body) => {
  let res;
  try {
    res = await fetch(`/api/admin/${path}`, {
      method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined,
    });
  } catch (_) {
    throw new Error("No connection. Check your internet, then try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== "session") { showLogin(); throw Object.assign(new Error("Sign in again."), { signedOut: true }); }
  if (!res.ok) throw new Error(data.error || "That didn't work. Try again in a minute.");
  return data;
};
const guard = (errorId, fn) => async (...args) => {
  $(errorId).textContent = "";
  try { await fn(...args); } catch (err) { if (!err.signedOut) $(errorId).textContent = err.message; }
};

/* ------------------------------------------------------------- analytics */

let data = null;
let days = 30;
let metric = "visitors";
let allLinks = false;
let request = 0;

const countPeople = (rows) => new Set(rows.map((r) => r.person)).size;
const groupBy = (rows, key) => {
  const groups = new Map();
  for (const r of rows) { const k = key(r); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
  return groups;
};
/** Links inside the site are recorded by address: "/blog/my-post/" reads better as "Blog, my post". */
const linkName = (name) => {
  if (!/^\/[^/]/.test(name)) return name === "/" ? "Home page" : name;
  const [first, ...rest] = name.replace(/[?#].*$/, "").split("/").filter(Boolean);
  return [title(first), ...rest.map((r) => r.replace(/-/g, " "))].join(", ");
};
const title = (slug) => { const s = (slug || "").replace(/-/g, " "); return s ? s[0].toUpperCase() + s.slice(1) : "Not recorded"; };
const regions = new Intl.DisplayNames(["en"], { type: "region" });
const country = (code) => { if (!code) return "Unknown"; try { return regions.of(code); } catch (_) { return code; } };
const shift = (day, by) => { const d = new Date(`${day}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + by); return d.toISOString().slice(0, 10); };
const shortDay = (day) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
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

const split = () => {
  const start = shift(data.today, 1 - days);
  const page = $("f-page").value;
  const on = (r) => !page || r.page === page;
  const views = data.views.filter(on);
  const clicks = data.clicks.filter(on);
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
    const note = el("small");
    if (!old) note.textContent = now ? `Nothing to compare with ${days === 1 ? "yesterday" : "yet"}` : "None yet";
    else if (key === "rate") {
      const d = Math.round(now) - Math.round(old);
      note.textContent = d ? `${d > 0 ? "Up" : "Down"} ${Math.abs(d)} ${Math.abs(d) === 1 ? "point" : "points"}` : "No change";
      note.className = d > 0 ? "up" : d < 0 ? "down" : "";
    } else {
      const d = Math.round((now / old - 1) * 100);
      note.textContent = d ? `${d > 0 ? "Up" : "Down"} ${num.format(Math.abs(d))}%, was ${m.show(old)}` : "No change";
      note.className = d > 0 ? "up" : d < 0 ? "down" : "";
    }
    const tile = el("button", { type: "button", className: "panel-tile" }, el("span", { textContent: m.name }), el("b", { textContent: m.show(now) }), note);
    tile.setAttribute("aria-pressed", String(metric === key));
    tile.addEventListener("click", () => { metric = key; draw(); $("tiles").querySelector('[aria-pressed="true"]').focus(); });
    return tile;
  }));
};

const niceTop = (max) => { for (let unit = 1; ; unit *= 10) for (const m of [2, 4, 10]) if (m * unit >= max) return m * unit; };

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

  const W = Math.max(300, $("chart").clientWidth);
  const H = 270;
  const pad = { l: 44, r: 6, t: 12, b: 28 };
  const top = metric === "rate" ? 100 : niceTop(Math.max(...list.flatMap((d) => [d.now, d.old]), 1));
  const x = (i) => pad.l + ((W - pad.l - pad.r) * i) / list.length;
  const slot = (W - pad.l - pad.r) / list.length;
  const y = (n) => pad.t + (H - pad.t - pad.b) * (1 - n / top);
  const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `${$("chart-title").textContent}. The same numbers are in the table below.` });
  for (const v of [0, top / 2, top]) {
    svg.append(svgEl("line", { x1: pad.l, x2: W - pad.r, y1: y(v), y2: y(v), stroke: "rgba(50,39,31,.13)" }));
    svg.append(svgEl("text", { x: pad.l - 9, y: y(v) + 4, "text-anchor": "end" }, m.show(v)));
  }
  const barW = Math.min(26, Math.max(2, slot - Math.max(2, slot * 0.28)));
  const step = Math.ceil(list.length / (W < 560 ? 4 : 8));
  list.forEach((d, i) => {
    const left = x(i) + (slot - barW) / 2;
    const h = y(0) - y(d.now);
    if (h > 0) {
      const r = Math.min(4, barW / 2, h);
      svg.append(svgEl("path", { d: `M${left} ${y(0)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${barW - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`, fill: "#9c4f26" }));
    }
    if ((list.length - 1 - i) % step === 0) svg.append(svgEl("text", { x: Math.min(W - 22, x(i) + slot / 2), y: H - 6, "text-anchor": "middle" }, d.label));
  });
  svg.append(svgEl("polyline", { points: list.map((d, i) => `${x(i) + slot / 2},${y(d.old)}`).join(" "), fill: "none", stroke: "#8a7664", "stroke-width": 2, "stroke-dasharray": "5 4", "stroke-linejoin": "round" }));
  const tip = $("tip");
  list.forEach((d, i) => {
    const hit = svgEl("rect", { class: "hit", x: x(i), y: pad.t, width: slot, height: H - pad.t - pad.b });
    hit.addEventListener("pointerenter", () => {
      tip.replaceChildren(el("b", { textContent: `${d.label}: ${m.show(d.now)}` }), `${d.oldLabel}: ${m.show(d.old)}`);
      tip.hidden = false;
      const box = hit.getBoundingClientRect();
      const half = tip.offsetWidth / 2 + 8;
      tip.style.left = `${Math.min(innerWidth - half, Math.max(half, box.left + box.width / 2))}px`;
      tip.style.top = `${box.top + ((Math.min(y(d.now), y(d.old)) - pad.t) * box.height) / (H - pad.t - pad.b)}px`;
    });
    hit.addEventListener("pointerleave", () => { tip.hidden = true; });
    svg.append(hit);
  });
  $("chart").append(svg);
  $("chart-table").append(el("table", { className: "panel-table" },
    el("thead", {}, el("tr", {}, ...[hourly ? "Hour" : "Day", m.name, "Compared with", m.name].map((t, i) => el("th", { textContent: t, className: i % 2 ? "num" : "" })))),
    el("tbody", {}, ...[...list].reverse().map((d) => el("tr", {}, ...[d.label, m.show(d.now), d.oldLabel, m.show(d.old)].map((t, i) => el("td", { textContent: t, className: i % 2 ? "num" : "" })))))));
};

const drawList = (id, rows, key, name, onPick) => {
  const groups = [...groupBy(rows, key)].map(([k, list]) => [k, countPeople(list)]).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const max = groups[0]?.[1] || 1;
  $(id).replaceChildren(...(groups.length ? groups.map(([k, n]) => {
    const bar = el("i");
    bar.style.width = `${(n / max) * 100}%`;
    const row = el(onPick ? "button" : "div", {}, bar, el("span", { textContent: name(k), title: name(k) }), el("b", { textContent: num.format(n) }));
    if (onPick) { row.type = "button"; row.addEventListener("click", () => onPick(k)); }
    return el("li", {}, row);
  }) : [el("li", { className: "none", textContent: "No visitors in this period." })]));
};

const drawLinks = (s) => {
  const kind = $("f-kind").value;
  const clicks = s.clicks.filter((c) => !kind || c.kind === kind);
  const tracked = new Set(data.links.map((l) => l.link));
  const rows = [...groupBy(clicks, (c) => c.link)].map(([link, list]) => ({ link, name: linkName(list[0].name), destination: list[0].destination, list })).sort((a, b) => b.list.length - a.list.length);
  if (!$("f-page").value && (!kind || kind === "outbound")) {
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
  drawList("l-pages", s.views, (v) => v.page, title, (page) => { $("f-page").value = $("f-page").value === page ? "" : page; draw(); });
  drawList("l-source", s.views, (v) => v.source, (k) => k);
  drawList("l-country", s.views, (v) => v.country, country);
  drawList("l-device", s.views, (v) => v.device || "Unknown", (k) => k);
  drawLinks(s);
  $("note").textContent = `Times are in ${tz.replace(/_/g, " ")}. New visits can take a minute or two to show up. Bots are not counted.${days === 1 ? " Yesterday is a full day, so today looks low until the evening." : ""}${data.truncated ? " There is more activity than this page can load, so the oldest part is missing." : ""}`;
};

const loadAnalytics = async () => {
  const mine = (request += 1);
  document.querySelectorAll("[data-days]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.days) === days)));
  $("an-error").textContent = "";
  $("report").classList.add("is-loading");
  try {
    const got = await api(`analytics?days=${days}&tz=${encodeURIComponent(tz)}`);
    if (mine !== request) return;
    data = got;
    const select = $("f-page");
    const keep = select.value;
    const pages = [...new Set([...data.views, ...data.clicks].map((r) => r.page))].sort();
    select.replaceChildren(el("option", { value: "", textContent: "All pages" }), ...pages.map((p) => el("option", { value: p, textContent: title(p) })));
    select.value = pages.includes(keep) ? keep : "";
    draw();
  } catch (err) {
    if (mine === request && !err.signedOut) $("an-error").textContent = err.message;
  } finally {
    if (mine === request) $("report").classList.remove("is-loading");
  }
};
document.querySelectorAll("[data-days]").forEach((b) => b.addEventListener("click", () => { days = Number(b.dataset.days); loadAnalytics(); }));
$("f-page").addEventListener("change", draw);
$("f-kind").addEventListener("change", draw);
$("refresh").addEventListener("click", loadAnalytics);
$("links-more").addEventListener("click", () => { allLinks = !allLinks; draw(); });
let resizing;
addEventListener("resize", () => { clearTimeout(resizing); resizing = setTimeout(() => { if (!$("view-analytics").hidden) draw(); }, 150); });
addEventListener("scroll", () => { $("tip").hidden = true; }, { passive: true });

/* ----------------------------------------------------------- subscribers */

let people = [];
const date = (iso) => (iso ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(iso)) : "");

const drawPeople = () => {
  const find = $("s-search").value.trim().toLowerCase();
  const rows = people.filter((p) => p.email.toLowerCase().includes(find));
  $("su-rows").replaceChildren(...(rows.length ? rows.map((p) => {
    const b = el("button", { type: "button", textContent: "Delete" });
    b.setAttribute("aria-label", `Delete ${p.email}`);
    // Two clicks: the first one only asks
    b.addEventListener("click", guard("su-error", async () => {
      if (!b.dataset.sure) {
        b.dataset.sure = "1";
        b.textContent = "Really delete?";
        setTimeout(() => { delete b.dataset.sure; b.textContent = "Delete"; }, 4000);
        return;
      }
      await api(`subscribers/${p.id}`, "DELETE");
      await loadPeople();
    }));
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
    actions.append(act("Delete", async (b) => {
      if (!b.dataset.sure) {
        b.dataset.sure = "1";
        b.textContent = "Really delete?";
        setTimeout(() => { delete b.dataset.sure; b.textContent = "Delete"; }, 4000);
        return;
      }
      await api(`reviews/${r.id}`, "DELETE");
      await loadReviews();
    }));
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
addEventListener("beforeunload", (e) => { if (!$("editor").hidden && text() !== saved) e.preventDefault(); });

/* ------------------------------------------------------ sign-in and tabs */

const VIEWS = { analytics: loadAnalytics, subscribers: loadPeople, issues: loadIssues, reviews: loadReviews };
const route = () => {
  const view = VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : "analytics";
  for (const v of Object.keys(VIEWS)) $(`view-${v}`).hidden = v !== view;
  document.querySelectorAll(".panel-tabs a").forEach((a) => (a.hash === `#${view}` ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  VIEWS[view]();
};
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
