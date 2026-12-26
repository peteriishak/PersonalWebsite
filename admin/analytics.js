// The Analytics tab. One report is loaded for the chosen period, and everything on the page is
// counted from it here, so a filter changes every number at once.

import { $, api, compare, country, countPeople, el, groupBy, length, num, pill, saveCsv, shift, shortDay, title, traffic, tz } from "./core.js";
import { funnel, heatmap, hideTip, legend, lineChart, shareBar, sortTable, spark, stackChart, worldMap } from "./charts.js";

let data = null;
let days = 30;
let metric = "visitors";
let part = "summary";
let request = 0;
let shown = null;

const PARTS = ["summary", "pages", "sources", "audience", "clicks"];
const span = () => (days === 365 ? 364 : days);
const pct = (n) => `${Math.round(n)}%`;
const count = (n) => num.format(Math.round(n));
const plural = (n, one, many = `${one}s`) => `${num.format(n)} ${n === 1 ? one : many}`;
const total = (rows, of) => rows.reduce((a, r) => a + of(r), 0);

/** Links inside the site are recorded by address: "/blog/my-post/" reads better as "Blog, my post". */
export const linkName = (name) => {
  if (!/^\/[^/]/.test(name || "")) return name === "/" ? "Home page" : name || "Unknown";
  const [first, ...rest] = name.replace(/[?#].*$/, "").split("/").filter(Boolean);
  return [title(first), ...rest.map((r) => r.replace(/-/g, " "))].join(", ");
};
const when = (at) => { const [day, time] = at.split(" "); return `${day === data.today ? "Today" : shortDay(day)}, ${time}`; };

/* ---------------------------------------------------------------- counting */

const rate = (s) => {
  const visitors = new Set(s.views.map((v) => v.person));
  return visitors.size ? (new Set(s.clicks.map((c) => c.person).filter((p) => visitors.has(p))).size / visitors.size) * 100 : 0;
};
const quick = (v) => v.pages === 1 && v.seconds < 10;
const bounce = (visits) => (visits.length ? (visits.filter(quick).length / visits.length) * 100 : 0);
const stay = (visits) => (visits.length ? total(visits, (v) => v.seconds) / visits.length : 0);

const METRICS = {
  visitors: { name: "Visitors", of: (s) => countPeople(s.views), show: count },
  visits: { name: "Visits", of: (s) => s.visits.length, show: count, needs: "visits" },
  views: { name: "Page views", of: (s) => total(s.views, (r) => r.count), show: count },
  depth: { name: "Pages per visit", of: (s) => (s.visits.length ? total(s.visits, (v) => v.pages) / s.visits.length : 0), show: (n) => (Math.round(n * 10) / 10).toString(), needs: "visits" },
  time: { name: "Time per visit", of: (s) => stay(s.visits), show: length, needs: "visits" },
  bounce: { name: "Left right away", of: (s) => bounce(s.visits), show: pct, needs: "visits", percent: true, less: true, about: "Visits that saw one page for less than 10 seconds" },
  clicks: { name: "Clicks", of: (s) => s.clicks.length, show: count },
  rate: { name: "Visitors who clicked", of: rate, show: pct, percent: true },
};

const FILTERS = {
  page: { name: "Page", show: title }, source: { name: "Came from", show: (k) => k }, country: { name: "Country", show: country },
  city: { name: "City", show: (k) => k || "Unknown" }, device: { name: "Device", show: (k) => k || "Unknown" },
  browser: { name: "Browser", show: (k) => k || "Unknown" }, os: { name: "System", show: (k) => k || "Unknown" }, campaign: { name: "Campaign", show: (k) => k },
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

/** Everything of this period (now) and of the one before (old), after the filters. */
const split = () => {
  const start = shift(data.today, 1 - span());
  const oldStart = shift(start, -span());
  const on = Object.keys(filters);
  const match = (r, keys) => keys.every((k) => !(k in filters) || (r[k] || "") === filters[k]);
  const views = data.views.filter((r) => match(r, on));
  // A click doesn't record these, so they come from the same person's page views
  const extra = ["city", "browser", "os", "campaign"].filter((k) => k in filters);
  const people = new Set(data.views.filter((r) => match(r, extra)).map((r) => r.person));
  // Visits and reading times know the person and the day. That is enough to filter them too.
  const seen = new Set(views.map((v) => `${v.person} ${v.day}`));
  const same = (r) => !on.length || seen.has(`${r.person} ${r.day}`);
  const all = {
    views,
    clicks: data.clicks.filter((r) => match(r, ["page", "source", "country", "device"]) && (!extra.length || people.has(r.person))).map((c) => ({ ...c, day: c.at.slice(0, 10), hour: Number(c.at.slice(11, 13)) })),
    visits: data.visits.filter(same),
    reading: data.reading.filter((r) => same(r) && (!filters.page || r.page === filters.page)),
  };
  const now = {};
  const old = {};
  for (const [k, rows] of Object.entries(all)) {
    now[k] = rows.filter((r) => r.day >= start && r.day <= data.today);
    // Today is only compared with the same hours of yesterday
    old[k] = rows.filter((r) => r.day >= oldStart && r.day < start && (days !== 1 || r.hour === undefined || r.hour <= data.hour));
  }
  return { now, old, start, all };
};
const before = () => (days === 1 ? "yesterday by this time" : days === 365 ? "the 12 months before" : `the ${days} days before`);

/** The period cut into hours, days or weeks. Each piece holds its own rows, now and before. */
const buckets = (s) => {
  const cut = (rows, of) => { const by = groupBy(rows, of); return (k) => by.get(k) || []; };
  const get = (set, of) => { const parts = Object.fromEntries(Object.entries(set).map(([k, rows]) => [k, cut(rows, of)])); return (k) => Object.fromEntries(Object.entries(parts).map(([name, f]) => [name, f(k)])); };
  if (days === 1) {
    const yesterday = Object.fromEntries(Object.entries(s.all).map(([k, rows]) => [k, rows.filter((r) => r.day === shift(data.today, -1))]));
    const [a, b] = [get(s.now, (r) => r.hour), get(yesterday, (r) => r.hour)];
    return Array.from({ length: 24 }, (_, h) => { const label = `${String(h).padStart(2, "0")}:00`; return { label, oldLabel: `yesterday, ${label}`, now: h <= data.hour ? a(h) : null, old: b(h), partial: h === data.hour }; });
  }
  const size = days === 365 ? 7 : 1;
  const oldStart = shift(s.start, -span());
  const index = (from) => (r) => Math.floor((Date.parse(r.day) - Date.parse(from)) / 86400000 / size);
  const [a, b] = [get(s.now, index(s.start)), get(s.old, index(oldStart))];
  const list = Array.from({ length: span() / size }, (_, i) => {
    const day = shift(s.start, i * size);
    return { label: shortDay(day), long: size > 1 ? `Week of ${shortDay(day)}` : "", oldLabel: shortDay(shift(oldStart, i * size)), now: a(i), old: b(i), partial: i === span() / size - 1, day };
  });
  // A year usually starts long before the first visitor. Begin where the numbers begin.
  const first = list.findIndex((d) => d.now.views.length);
  return compared(s) || first < 1 ? list : list.slice(Math.min(first, list.length - 4));
};
const compared = (s) => s.old.views.length > 0;

/* ------------------------------------------------------- numbers and chart */

const usable = (m) => !(m.needs && data.missing.includes(m.needs));
const drawTiles = (s, list) => {
  $("tiles").replaceChildren(...Object.entries(METRICS).map(([key, m]) => {
    const ok = usable(m);
    const [now, old] = [m.of(s.now), m.of(s.old)];
    let note;
    if (!ok) note = el("small", { textContent: "Not available right now" });
    else if (m.percent && s.old.views.length) {
      const d = Math.round(now) - Math.round(old);
      note = el("small", { textContent: d ? `${d > 0 ? "Up" : "Down"} ${plural(Math.abs(d), "point")}` : "No change", className: d ? ((d > 0) !== Boolean(m.less) ? "up" : "down") : "" });
    } else note = compare(now, old, m.show, "yet", m.less);
    const tile = el("button", { type: "button", className: "panel-tile", title: m.about || "" },
      el("span", { textContent: m.name }), el("b", { textContent: ok ? m.show(now) : "–" }), note, spark(list.filter((d) => d.now && !d.partial).map((d) => m.of(d.now))));
    tile.setAttribute("aria-pressed", String(metric === key));
    tile.addEventListener("click", () => { metric = key; draw(); $("tiles").querySelector('[aria-pressed="true"]').focus(); });
    return tile;
  }));
};
const drawChart = (s, list) => {
  const m = METRICS[metric];
  const unit = days === 1 ? "Hour" : days === 365 ? "Week" : "Day";
  $("chart-title").textContent = `${m.name} per ${unit.toLowerCase()}`;
  $("chart-key").replaceChildren(el("span", {}, el("i"), days === 1 ? "Today" : days === 365 ? "Last 12 months" : `Last ${days} days`),
    ...(compared(s) ? [el("span", { className: "was" }, el("i"), days === 1 ? "Yesterday" : before()[0].toUpperCase() + before().slice(1))] : []));
  lineChart($("chart"), $("chart-table"), list.map((d) => ({ label: d.label, long: d.long, now: d.now ? m.of(d.now) : null, partial: d.partial, ...(compared(s) ? { oldLabel: d.oldLabel, old: m.of(d.old) } : {}) })),
    { name: m.name, unit, show: m.show, top: m.percent ? 100 : 0 });
};

/* ---------------------------------------------------------- what stands out */

const DAY_NAMES = ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"];
const weekday = (day) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
const ENOUGH = 10;

const insights = (s) => {
  const out = [];
  const [now, old] = [METRICS.visitors.of(s.now), METRICS.visitors.of(s.old)];
  if (old >= ENOUGH) {
    const d = Math.round((now / old - 1) * 100);
    out.push([Math.abs(d) < 5 ? "even" : d > 0 ? "up" : "down", Math.abs(d) < 5 ? `Traffic is steady: ${plural(now, "visitor")}, about the same as ${before()}.` : `${plural(now, "visitor")}, ${Math.abs(d)}% ${d > 0 ? "more" : "fewer"} than ${before()}.`]);
  }
  const mover = (key, words) => {
    const [a, b] = [groupBy(s.now.views, (v) => v[key] || ""), groupBy(s.old.views, (v) => v[key] || "")];
    return [...new Set([...a.keys(), ...b.keys()])].filter(Boolean).map((k) => ({ k, d: countPeople(a.get(k) || []) - countPeople(b.get(k) || []), n: countPeople(a.get(k) || []) })).sort((x, y) => y.d - x.d).map((r) => ({ ...r, text: words(FILTERS[key].show(r.k)) }));
  };
  if (s.old.views.length) {
    const pages = mover("page", (n) => n);
    const [best, worst] = [pages[0], pages.at(-1)];
    if (best?.d >= 5) out.push(["up", `${best.text} is growing the most: ${plural(best.d, "more visitor", "more visitors")} than ${before()}.`, () => pick("page")(best.k)]);
    if (worst?.d <= -5) out.push(["down", `${worst.text} lost the most: ${plural(-worst.d, "fewer visitor", "fewer visitors")} than ${before()}.`, () => pick("page")(worst.k)]);
    const from = mover("source", (n) => n).filter((r) => r.k !== "Direct")[0];
    if (from?.d >= 5) out.push(["up", `${from.text} sends you more people than before: ${plural(from.n, "visitor")}, up by ${num.format(from.d)}.`, () => pick("source")(from.k)]);
  }
  const sources = [...groupBy(s.now.views, (v) => v.source)].map(([k, views]) => ({ k, n: countPeople(views), r: rate({ views, clicks: s.now.clicks }) })).filter((r) => r.n >= ENOUGH).sort((a, b) => b.r - a.r);
  const all = rate(s.now);
  if (sources.length > 1 && sources[0].r >= all * 1.3) out.push(["star", `Visitors from ${sources[0].k} are the most interested: ${pct(sources[0].r)} click something. The average is ${pct(all)}.`, () => pick("source")(sources[0].k)]);
  if (days >= 7 && now >= ENOUGH) {
    const [byDay, byHour] = [new Array(7).fill(0), new Array(24).fill(0)];
    for (const v of s.now.views) { byDay[weekday(v.day)] += 1; byHour[v.hour] += 1; }
    const [d, h] = [byDay.indexOf(Math.max(...byDay)), byHour.indexOf(Math.max(...byHour))];
    out.push(["clock", `${DAY_NAMES[d]} are the busiest, and ${String(h).padStart(2, "0")}:00 is the busiest hour. That's a good time to post.`]);
  }
  const entries = [...groupBy(s.now.visits, (v) => v.entry)].map(([k, v]) => ({ k, n: v.length, b: bounce(v) })).filter((r) => r.n >= ENOUGH).sort((a, b) => b.b - a.b);
  if (entries[0]?.b >= 60) out.push(["down", `${pct(entries[0].b)} of visits that start on ${title(entries[0].k)} leave right away.`, () => pick("page")(entries[0].k)]);
  if (data.errors.length && !Object.keys(filters).length) out.push(["down", `Something broke in the browser of ${plural(total(data.errors, (e) => e.people), "visitor")}. The details are under Pages.`]);
  return out.slice(0, 6);
};
const ICONS = { up: "↑", down: "↓", even: "=", star: "★", clock: "◷" };
const drawInsights = (s) => {
  const list = insights(s);
  $("insights").replaceChildren(...(list.length ? list.map(([kind, text, go]) => {
    const inner = [el("i", { className: kind, textContent: ICONS[kind], ariaHidden: "true" }), el("span", { textContent: text })];
    const b = el(go ? "button" : "div", {}, ...inner);
    if (go) { b.type = "button"; b.addEventListener("click", go); }
    return el("li", {}, b);
  }) : [el("li", { className: "none", textContent: "Not enough visits to say anything useful yet." })]));
};

/* --------------------------------------------------------------- the parts */

const change = { name: "Change", num: true, get: (r) => (shown && !compared(shown) ? null : r.people - r.old), show: (d) => (d === null ? "–" : changed(d)), tone: (d) => (d > 0 ? "up" : d < 0 ? "down" : ""), about: "Compared with the period before" };
const changed = (d) => (d ? `${d > 0 ? "+" : "-"}${num.format(Math.abs(d))}` : "Same");
const trend = { name: "Trend", show: (r) => spark(r.trend, { area: false, width: 90, height: 24 }) };

/** One row per value of a column, with everything known about those visitors. */
const rowsBy = (s, list, key) => {
  const [views, old, clicks] = [groupBy(s.now.views, (v) => v[key] || ""), groupBy(s.old.views, (v) => v[key] || ""), groupBy(s.now.clicks, (c) => c[key] || "")];
  // The day that is still going would look like a drop
  const by = list.filter((d) => d.now && !d.partial).map((d) => groupBy(d.now.views, (v) => v[key] || ""));
  // A visit belongs to where its person came from that day
  const owner = new Map(s.now.views.map((v) => [`${v.person} ${v.day}`, v[key] || ""]));
  const visits = groupBy(s.now.visits, (v) => owner.get(`${v.person} ${v.day}`) ?? "");
  const everyone = countPeople(s.now.views) || 1;
  return [...views].map(([k, rows]) => {
    const [people, own] = [new Set(rows.map((r) => r.person)), visits.get(k) || []];
    const clicked = key in (s.now.clicks[0] || {}) ? clicks.get(k) || [] : s.now.clicks.filter((c) => people.has(c.person));
    return {
      key: k, name: FILTERS[key].show(k), people: people.size, old: countPeople(old.get(k) || []), share: (people.size / everyone) * 100, views: total(rows, (r) => r.count),
      visits: own.length, bounce: bounce(own), time: stay(own), clicks: clicked.length, rate: rate({ views: rows, clicks: clicked }),
      checkout: countPeople(clicked.filter((c) => c.link === "playbook")), trend: by.map((g) => countPeople(g.get(k) || [])),
    };
  });
};
const column = (name, key, show = count, more = {}) => ({ name, num: true, get: (r) => r[key], show, ...more });
const NAME = (name) => ({ name, get: (r) => r.name });
const bars = (id, rows, key, empty) => sortTable(id, [NAME(FILTERS[key].name), column("Visitors", "people"), change, trend], rows, { empty, limit: 8, onPick: pick(key), picked: filters[key] });

const pageRows = (s, list) => {
  const [entries, exits, reading, clicks] = [groupBy(s.now.visits, (v) => v.entry), groupBy(s.now.visits, (v) => v.exit), groupBy(s.now.reading, (r) => r.page), groupBy(s.now.clicks, (c) => c.page)];
  return rowsBy(s, list, "page").map((r) => {
    const read = reading.get(r.key) || [];
    const opens = total(read, (x) => x.count);
    const deep = read.filter((x) => x.depth !== null);
    const first = entries.get(r.key) || [];
    return { ...r, entries: first.length, bounce: first.length ? bounce(first) : null, exits: (exits.get(r.key) || []).length, open: opens ? total(read, (x) => x.seconds) / opens : null, depth: deep.length ? (total(deep, (x) => x.depth) / deep.length) * 100 : null, clicks: (clicks.get(r.key) || []).length };
  });
};
const maybe = (show) => (v) => (v === null ? "–" : show(v));

const VITALS = [["lcp", "Main content shows", (v) => `${(v / 1000).toFixed(1)}s`, 2500, 4000], ["inp", "Answers a tap", (v) => `${Math.round(v)}ms`, 200, 500], ["cls", "Page jumps around", (v) => v.toFixed(2), 0.1, 0.25], ["fcp", "First thing shows", (v) => `${(v / 1000).toFixed(1)}s`, 1800, 3000]];

let pageData = [];
let sourceData = [];
let countryData = [];
let linkData = [];
const DRAW = {
  summary: (s, list) => {
    drawInsights(s);
    bars("t-top-pages", rowsBy(s, list, "page"), "page", "No visitors in this period.");
    bars("t-top-sources", rowsBy(s, list, "source"), "source", "No visitors in this period.");
    // One day has no weekdays to compare
    $("heat").closest(".panel-card").hidden = days === 1;
    $("insights").closest(".panel-card").classList.toggle("span-5", days !== 1);
    const grid = Array.from({ length: 7 }, () => new Array(24).fill(0));
    const seen = new Set();
    for (const v of s.now.views) { const k = `${v.person} ${v.day} ${v.hour}`; if (!seen.has(k)) { seen.add(k); grid[weekday(v.day)][v.hour] += 1; } }
    heatmap($("heat"), grid, "visitors");
    const on = (link) => countPeople(s.now.clicks.filter((c) => c.link === link));
    funnel($("an-funnel"), [["Came to the site", countPeople(s.now.views)], ["Looked at the playbook", countPeople(s.now.views.filter((v) => v.page === "playbook"))], ["Pressed Get the Playbook", on("playbook-cta")], ["Opened the checkout", on("playbook")]], "No visitors in this period.");
  },
  pages: (s, list) => {
    pageData = pageRows(s, list);
    sortTable("t-pages", [NAME("Page"), column("Visitors", "people"), change, column("Views", "views"), column("Visits started here", "entries"), column("Left right away", "bounce", maybe(pct), { about: "Of the visits that started here" }), column("Ended here", "exits"), column("Time open", "open", maybe(length)), column("Read", "depth", maybe(pct), { about: "How far down the page people get, on average" }), column("Clicks", "clicks"), trend],
      pageData, { empty: "No visitors in this period.", limit: 15, onPick: pick("page"), picked: filters.page });
    const v = data.vitals;
    $("vitals").replaceChildren(...(v ? VITALS.filter(([k]) => v[k] !== null).map(([k, name, show, good, poor]) => el("div", { className: "vital" }, el("span", { textContent: name }), el("b", { textContent: show(Number(v[k])) }), v[k] <= good ? pill("Good", "good") : v[k] <= poor ? pill("Could be faster") : pill("Slow", "bad")))
      : [el("p", { className: "none", textContent: data.missing.includes("vitals") ? "Not available right now." : "No measurements yet. Turn on web vitals in the PostHog project settings and they appear here." })]));
    sortTable("t-errors", [{ name: "Problem", get: (r) => r.text || r.type, show: (_, r) => { const t = el("div", { className: "panel-words" }); t.append(el("b", { textContent: r.type || "Error" }), el("p", { textContent: r.text })); return t; } }, { name: "Page", get: (r) => title(r.page) }, column("Times", "count"), column("Visitors", "people"), { name: "Last seen", get: (r) => r.at, show: (at) => when(at) }],
      data.errors, { empty: data.missing.includes("errors") ? "Not available right now." : "Nothing broke in this period.", limit: 5 });
  },
  sources: (s, list) => {
    sourceData = rowsBy(s, list, "source");
    const cols = (name) => [NAME(name), column("Visitors", "people"), column("Share", "share", pct), change, column("Visits", "visits"), column("Time per visit", "time", length), column("Left right away", "bounce", pct), column("Clicked something", "rate", pct), column("Opened checkout", "checkout"), trend];
    sortTable("t-sources", cols("Came from"), sourceData, { empty: "No visitors in this period.", limit: 15, onPick: pick("source"), picked: filters.source });
    sortTable("t-campaigns", cols("Campaign"), rowsBy(s, list, "campaign").filter((r) => r.key), { empty: "No links with a campaign name were used. Add ?utm_campaign=name to a link you share.", limit: 10, onPick: pick("campaign"), picked: filters.campaign });
  },
  audience: (s, list) => {
    countryData = rowsBy(s, list, "country");
    worldMap($("map"), new Map(countryData.filter((r) => r.key).map((r) => [r.key, { people: r.people, note: `${pct(r.share)} of everyone, ${plural(r.clicks, "click")}` }])), { name: country, onPick: pick("country"), picked: filters.country });
    sortTable("t-countries", [NAME("Country"), column("Visitors", "people"), column("Share", "share", pct), change, column("Clicked", "rate", pct)], countryData, { empty: "No visitors in this period.", limit: 7, onPick: pick("country"), picked: filters.country });
    const people = (key) => [...groupBy(s.now.views, (v) => v[key] || "")].map(([k, rows]) => [FILTERS[key].show(k), countPeople(rows), k]);
    shareBar($("share-device"), people("device"), { onPick: pick("device"), picked: filters.device, order: ["Desktop", "Mobile", "Tablet"] });
    shareBar($("share-browser"), people("browser"), { onPick: pick("browser"), picked: filters.browser, order: ["Chrome", "Safari", "Mobile Safari", "Firefox", "Microsoft Edge"] });
    shareBar($("share-os"), people("os"), { onPick: pick("os"), picked: filters.os, order: ["Windows", "Mac OS X", "iOS", "Android", "Linux"] });
    bars("t-cities", rowsBy(s, list, "city").filter((r) => r.key), "city", "No cities in this period.");
    const first = new Map(data.firsts);
    const names = ["New", "Came back"];
    legend($("k-returning"), names);
    // New on the day of the first visit ever, or in the week of it when the chart shows weeks
    stackChart($("returning"), list.filter((d) => d.now).map((d) => {
      const group = new Set(d.now.views.map((v) => v.person));
      const fresh = [...group].filter((p) => { const f = first.get(p); return !f || f >= (d.day || data.today); }).length;
      return { label: d.label, parts: [fresh, group.size - fresh] };
    }), names);
    const known = new Set(s.now.views.map((v) => v.person));
    const back = [...known].filter((p) => first.has(p) && first.get(p) < s.start).length;
    $("returning-note").textContent = data.missing.includes("firsts") ? "Who came back is not available right now." : known.size ? `${pct((back / known.size) * 100)} of the visitors had been here before this period started.` : "";
    const steps = [["Under 10 seconds", (v) => v.seconds < 10], ["10 to 60 seconds", (v) => v.seconds >= 10 && v.seconds < 60], ["1 to 3 minutes", (v) => v.seconds >= 60 && v.seconds < 180], ["3 to 10 minutes", (v) => v.seconds >= 180 && v.seconds < 600], ["Over 10 minutes", (v) => v.seconds >= 600]];
    const longest = Math.max(1, ...steps.map(([, is]) => s.now.visits.filter(is).length));
    $("l-length").replaceChildren(...(s.now.visits.length ? steps.map(([name, is]) => { const n = s.now.visits.filter(is).length; const bar = el("i"); bar.style.width = `${(n / longest) * 100}%`; return el("li", {}, el("div", {}, bar, el("span", { textContent: name }), el("b", { textContent: `${num.format(n)}, ${pct((n / s.now.visits.length) * 100)}` }))); }) : [el("li", { className: "none", textContent: "No visits in this period." })]));
  },
  clicks: (s) => {
    const kind = $("f-kind").value;
    const clicks = s.now.clicks.filter((c) => !kind || c.kind === kind);
    const old = groupBy(s.old.clicks, (c) => c.link);
    const tracked = new Set(data.links.map((l) => l.link));
    linkData = [...groupBy(clicks, (c) => c.link)].map(([link, list]) => ({ link, key: link, name: linkName(list[0].name), destination: list[0].destination, list }));
    if (!Object.keys(filters).length && (!kind || kind === "outbound")) {
      const seen = new Set(linkData.map((r) => r.link));
      for (const l of data.links) if (!seen.has(l.link)) linkData.push({ ...l, key: l.link, list: [] });
    }
    linkData = linkData.map((r) => ({ ...r, n: r.list.length, people: r.list.length, old: (old.get(r.link) || []).length, persons: countPeople(r.list), last: r.list[0]?.at || "" }));
    sortTable("t-links", [
      { name: "Link", get: (r) => r.name, show: (_, r) => { const t = el("div", {}, r.name); if (r.destination && r.destination !== r.name) t.append(el("small", { textContent: r.destination })); return t; } },
      column("Clicks", "n"), change, column("People", "persons"), { name: "Last click", get: (r) => r.last, show: (at) => (at ? when(at) : "No clicks yet") },
      { name: "", show: (r) => {
        if (!tracked.has(r.link) || ["playbook", "playbook-cta", "playbook-sample", "playbook-free"].includes(r.link)) return "";
        const b = el("button", { type: "button", textContent: "Copy tracked link" });
        b.addEventListener("click", async () => {
          try { await navigator.clipboard.writeText(`${location.origin}/go/${r.link}`); b.textContent = "Copied"; } catch (_) { b.textContent = "Couldn't copy"; }
          $("live").textContent = b.textContent;
          setTimeout(() => { b.textContent = "Copy tracked link"; }, 1600);
        });
        return b;
      } },
    ], linkData, { empty: "No clicks in this period.", limit: 12 });
    const spots = [...groupBy(clicks, (c) => `${title(c.page)}, ${title(c.placement).toLowerCase()}`)].map(([name, list]) => ({ name, key: name, n: list.length, persons: countPeople(list) }));
    sortTable("t-spots", [NAME("Page and spot"), column("Clicks", "n"), column("People", "persons")], spots, { empty: "No clicks in this period.", limit: 8 });
    sortTable("t-recent", [{ name: "When", get: (c) => c.at, show: when, num: false }, { name: "Link", get: (c) => linkName(c.name) }, { name: "Page", get: (c) => title(c.page) }, { name: "Came from", get: (c) => c.source }, { name: "Country", get: (c) => country(c.country) }, { name: "Device", get: (c) => c.device || "Unknown" }], clicks.slice(0, 100), { empty: "No clicks in this period.", limit: 10 });
  },
};

/** Saves what the open part shows. */
const download = () => {
  if (!shown) return;
  const list = buckets(shown).filter((d) => d.now);
  const name = `${part}-${data.today}-${days}-days`;
  if (part === "pages") saveCsv(name, ["page", "visitors", "visitors_before", "views", "visits_started_here", "left_right_away_percent", "visits_ended_here", "seconds_open", "read_percent", "clicks"], pageData.map((r) => [r.name, r.people, r.old, r.views, r.entries, r.bounce === null ? "" : Math.round(r.bounce), r.exits, r.open === null ? "" : Math.round(r.open), r.depth === null ? "" : Math.round(r.depth), r.clicks]));
  else if (part === "sources") saveCsv(name, ["came_from", "visitors", "visitors_before", "visits", "seconds_per_visit", "left_right_away_percent", "clicked_percent", "opened_checkout"], sourceData.map((r) => [r.name, r.people, r.old, r.visits, Math.round(r.time), Math.round(r.bounce), Math.round(r.rate), r.checkout]));
  else if (part === "audience") saveCsv(name, ["country", "visitors", "visitors_before", "share_percent", "clicked_percent"], countryData.map((r) => [r.name, r.people, r.old, Math.round(r.share), Math.round(r.rate)]));
  else if (part === "clicks") saveCsv(name, ["link", "destination", "clicks", "clicks_before", "people", "last_click"], linkData.map((r) => [r.name, r.destination, r.n, r.old, r.persons, r.last]));
  else saveCsv(name, ["from", ...Object.keys(METRICS)], list.map((d) => [d.day || d.label, ...Object.values(METRICS).map((m) => Math.round(m.of(d.now) * 10) / 10)]));
};

const draw = () => {
  if (!data) return;
  hideTip();
  const s = split();
  shown = s;
  const list = buckets(s);
  drawTiles(s, list);
  drawChart(s, list);
  drawFilters();
  DRAW[part](s, list);
  $("note").textContent = `Times are in ${tz.replace(/_/g, " ")}. New visits can take a minute or two to show up. Bots are not counted.${data.truncated ? " There is more activity than this page can load, so the oldest part is missing." : ""}`;
};
export const redrawAnalytics = draw;

const load = async (fresh) => {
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
    $("report").classList.remove("is-empty");
    draw();
  } catch (err) {
    if (mine === request && !err.signedOut) $("an-error").textContent = err.message;
  } finally {
    if (mine === request) $("report").classList.remove("is-loading");
  }
  loadNow();
};
const loadNow = async () => {
  try {
    const { views } = await api("live");
    const n = countPeople(views.filter((v) => v.ago < 300));
    $("an-now").hidden = false;
    $("an-now").replaceChildren(el("i", { className: n ? "on" : "" }), n ? `${plural(n, "person", "people")} on the site now` : "Nobody on the site right now");
  } catch (_) { $("an-now").hidden = true; }
};

/** #analytics/pages opens the Pages part. */
export const openAnalytics = (wanted) => {
  part = PARTS.includes(wanted) ? wanted : "summary";
  for (const p of PARTS) $(`part-${p}`).hidden = p !== part;
  document.querySelectorAll(".panel-parts a").forEach((a) => (a.hash === `#analytics${part === "summary" ? "" : `/${part}`}` ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  if (data && data.days === days) draw();
  return load();
};

document.querySelectorAll("[data-days]").forEach((b) => b.addEventListener("click", () => { days = Number(b.dataset.days); load(); }));
$("f-page").addEventListener("change", () => { if ($("f-page").value) filters.page = $("f-page").value; else delete filters.page; draw(); });
$("f-kind").addEventListener("change", draw);
$("refresh").addEventListener("click", () => load(true));
$("an-csv").addEventListener("click", download);
