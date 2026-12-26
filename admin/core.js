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
export const svgEl = (tag, attrs = {}, text) => {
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

/** "Up 20%, was 10", or a plain sentence when there is nothing to compare with. less: a smaller number is better. */
export const compare = (now, old, show, was = "yet", less = false) => {
  const note = el("small");
  if (!old) note.textContent = now ? `Nothing to compare with ${was}` : "None yet";
  else {
    const d = Math.round((now / old - 1) * 100);
    note.textContent = d && show(now) !== show(old) ? `${d > 0 ? "Up" : "Down"} ${num.format(Math.abs(d))}%, was ${show(old)}` : "No change";
    note.className = d && show(now) !== show(old) ? ((d > 0) !== less ? "up" : "down") : "";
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

const reports = new Map();
/** Traffic for a period. Kept for a minute, because several tabs use it. */
export const traffic = (days, fresh) => {
  const hit = reports.get(days);
  if (!fresh && hit && Date.now() - hit.at < 60000) return hit.data;
  const data = api(`analytics?days=${days}&tz=${encodeURIComponent(tz)}${fresh ? "&fresh=1" : ""}`);
  reports.set(days, { at: Date.now(), data });
  data.catch(() => reports.delete(days));
  return data;
};

/** Saves rows as a file that opens in any spreadsheet. */
export const saveCsv = (name, header, rows) => {
  const cellText = (v) => { const s = String(v ?? ""); return `"${(/^[=+\-@\t\r]/.test(s) && Number.isNaN(Number(s)) ? `'${s}` : s).replace(/"/g, '""')}"`; };
  const a = el("a", { download: `${name}.csv`, href: URL.createObjectURL(new Blob([[header, ...rows].map((r) => r.map(cellText).join(",")).join("\r\n")], { type: "text/csv" })) });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
/** 75 -> "1m 15s" */
export const length = (seconds) => { const s = Math.round(seconds || 0); return s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${Math.floor(s / 3600)}h ${Math.round((s % 3600) / 60)}m`; };
