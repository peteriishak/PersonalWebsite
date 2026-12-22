// Shared by every tab of the admin panel.

export const $ = (id) => document.getElementById(id);
export const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
export const num = new Intl.NumberFormat("en-US");
export const money = (cents) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

// Everything from the server is set as text, never as HTML.
export const el = (tag, props = {}, ...children) => {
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
export const cell = (content, className = "") => el("td", { className }, content);
export const pill = (text, kind = "") => el("span", { className: `panel-pill ${kind}`.trim(), textContent: text });
export const emptyRow = (colSpan, textContent) => el("tr", {}, el("td", { className: "none", colSpan, textContent }));

export const api = async (path, method = "GET", body) => {
  let res;
  try {
    res = await fetch(`/api/admin/${path}`, {
      method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined,
    });
  } catch (_) {
    throw new Error("No connection. Check your internet, then try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== "session") {
    document.dispatchEvent(new Event("signed-out"));
    throw Object.assign(new Error("Sign in again."), { signedOut: true });
  }
  if (!res.ok) throw new Error(data.error || "That didn't work. Try again in a minute.");
  return data;
};
export const guard = (errorId, fn) => async (...args) => {
  $(errorId).textContent = "";
  try { await fn(...args); } catch (err) { if (!err.signedOut) $(errorId).textContent = err.message; }
};
/** For anything that can't be undone: the first click only asks. */
export const sureButton = (label, ask, errorId, run, name) => {
  const b = el("button", { type: "button", textContent: label });
  if (name) b.setAttribute("aria-label", name);
  b.addEventListener("click", guard(errorId, async () => {
    if (!b.dataset.sure) {
      b.dataset.sure = "1";
      b.textContent = ask;
      setTimeout(() => { delete b.dataset.sure; b.textContent = label; }, 4000);
      return;
    }
    b.disabled = true;
    try { await run(); } finally { b.disabled = false; }
  }));
  return b;
};

export const countPeople = (rows) => new Set(rows.map((r) => r.person)).size;
export const groupBy = (rows, key) => {
  const groups = new Map();
  for (const r of rows) { const k = key(r); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
  return groups;
};
export const title = (slug) => { const s = (slug || "").replace(/-/g, " "); return s ? s[0].toUpperCase() + s.slice(1) : "Not recorded"; };
const regions = new Intl.DisplayNames(["en"], { type: "region" });
export const country = (code) => { if (!code) return "Unknown"; try { return regions.of(code); } catch (_) { return code; } };

/* Days are plain "2026-12-22" strings in your own time zone */
export const shift = (day, by) => { const d = new Date(`${day}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + by); return d.toISOString().slice(0, 10); };
export const shortDay = (day) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
export const dayOf = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(iso));
export const today = () => dayOf(Date.now());
export const date = (iso) => (iso ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(iso)) : "");
export const time = (iso) => {
  if (!iso) return "";
  const at = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: tz }).format(new Date(iso));
  const day = dayOf(iso);
  return `${day === today() ? "Today" : day === shift(today(), -1) ? "Yesterday" : shortDay(day)}, ${at}`;
};

/** "Up 20%, was 10", or a plain sentence when there is nothing to compare with. */
export const compare = (now, old, show, was = "yet") => {
  const note = el("small");
  if (!old) note.textContent = now ? `Nothing to compare with ${was}` : "None yet";
  else {
    const d = Math.round((now / old - 1) * 100);
    note.textContent = d ? `${d > 0 ? "Up" : "Down"} ${num.format(Math.abs(d))}%, was ${show(old)}` : "No change";
    note.className = d > 0 ? "up" : d < 0 ? "down" : "";
  }
  return note;
};

/** Rows with a bar behind them. Rows are [label, number, text shown on the right]. */
export const barList = (id, rows, { empty = "Nothing in this period.", onPick, picked } = {}) => {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  $(id).replaceChildren(...(rows.length ? rows.map(([label, n, text = num.format(n), key = label]) => {
    const bar = el("i");
    bar.style.width = `${(n / max) * 100}%`;
    const row = el(onPick ? "button" : "div", {}, bar, el("span", { textContent: label, title: label }), el("b", { textContent: text }));
    if (onPick) {
      row.type = "button";
      row.setAttribute("aria-pressed", String(picked === key));
      row.addEventListener("click", () => onPick(key));
    }
    return el("li", {}, row);
  }) : [el("li", { className: "none", textContent: empty })]));
};

const niceTop = (max) => { for (let unit = 1; ; unit *= 10) for (const m of [2, 4, 10]) if (m * unit >= max) return m * unit; };

/** Bars for this period and a dashed line for the one before. list: { label, now, oldLabel, old } */
export const barChart = (chart, table, list, { name, unit = "Day", show, top }) => {
  const compared = list.some((d) => d.oldLabel);
  const W = Math.max(300, chart.clientWidth);
  const H = 270;
  const pad = { l: 56, r: 6, t: 12, b: 28 };
  const max = top || niceTop(Math.max(...list.flatMap((d) => [d.now, d.old || 0]), 1));
  const slot = (W - pad.l - pad.r) / list.length;
  const x = (i) => pad.l + slot * i;
  const y = (n) => pad.t + (H - pad.t - pad.b) * (1 - n / max);
  const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `${name} per ${unit.toLowerCase()}. The same numbers are in the table below.` });
  for (const v of [0, max / 2, max]) {
    svg.append(svgEl("line", { x1: pad.l, x2: W - pad.r, y1: y(v), y2: y(v), stroke: "rgba(50,39,31,.13)" }));
    svg.append(svgEl("text", { x: pad.l - 9, y: y(v) + 4, "text-anchor": "end" }, show(v)));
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
  if (compared) svg.append(svgEl("polyline", { points: list.map((d, i) => `${x(i) + slot / 2},${y(d.old)}`).join(" "), fill: "none", stroke: "#8a7664", "stroke-width": 2, "stroke-dasharray": "5 4", "stroke-linejoin": "round" }));
  const tip = $("tip");
  list.forEach((d, i) => {
    const hit = svgEl("rect", { class: "hit", x: x(i), y: pad.t, width: slot, height: H - pad.t - pad.b });
    hit.addEventListener("pointerenter", () => {
      tip.replaceChildren(el("b", { textContent: `${d.label}: ${show(d.now)}` }), ...(compared ? [`${d.oldLabel}: ${show(d.old)}`] : []));
      tip.hidden = false;
      const box = hit.getBoundingClientRect();
      const half = tip.offsetWidth / 2 + 8;
      tip.style.left = `${Math.min(innerWidth - half, Math.max(half, box.left + box.width / 2))}px`;
      tip.style.top = `${box.top + ((Math.min(y(d.now), y(d.old || 0)) - pad.t) * box.height) / (H - pad.t - pad.b)}px`;
    });
    hit.addEventListener("pointerleave", () => { tip.hidden = true; });
    svg.append(hit);
  });
  chart.replaceChildren(svg);
  const cols = compared ? [unit, name, "Compared with", name] : [unit, name];
  table.replaceChildren(el("table", { className: "panel-table" },
    el("thead", {}, el("tr", {}, ...cols.map((t, i) => el("th", { textContent: t, className: i % 2 ? "num" : "" })))),
    el("tbody", {}, ...[...list].reverse().map((d) => el("tr", {}, ...(compared ? [d.label, show(d.now), d.oldLabel, show(d.old)] : [d.label, show(d.now)]).map((t, i) => cell(t, i % 2 ? "num" : "")))))));
};

const reports = new Map();
/** Traffic for a period. Kept for a minute, because several tabs use it. */
export const traffic = (days, fresh) => {
  const hit = reports.get(days);
  if (!fresh && hit && Date.now() - hit.at < 60000) return hit.data;
  const data = api(`analytics?days=${days}&tz=${encodeURIComponent(tz)}`);
  reports.set(days, { at: Date.now(), data });
  data.catch(() => reports.delete(days));
  return data;
};
