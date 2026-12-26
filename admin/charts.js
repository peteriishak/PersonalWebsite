// The charts of the admin panel. Plain SVG and HTML, no library. Every chart has a table or a list
// with the same numbers next to it, and every mark answers to the pointer.

import { $, cell, el, emptyRow, num, svgEl } from "./core.js";
import { DOTS, SHAPES, SIZE } from "./world.js";

// Checked for color blindness and contrast on the card color. Use them in this order.
export const COLORS = ["#b04a1c", "#2f6fa8", "#b87d00", "#7a4a9c", "#5c7d22"];
const CONTEXT = "#ab947c";
const RAMP = ["#f0d9b9", "#e4b888", "#d3925a", "#ba6732", "#96431a", "#6b2b0c"];
const EMPTY = "#eadfcd";
const shade = (n, max) => (n ? RAMP[Math.min(RAMP.length - 1, Math.floor(Math.sqrt(n / max) * RAMP.length * 0.999))] : EMPTY);

/* ------------------------------------------------------------- the tooltip */

const tip = $("tip");
export const hideTip = () => { tip.hidden = true; };
/** rows: [text, color of its key or nothing] */
const showTip = (heading, rows, x, y) => {
  tip.replaceChildren(el("b", { textContent: heading }), ...rows.map(([text, color]) => {
    const row = el("span", { textContent: text });
    if (color) { const key = el("i"); key.style.background = color; row.prepend(key); }
    return row;
  }));
  tip.hidden = false;
  const half = tip.offsetWidth / 2 + 8;
  tip.style.left = `${Math.min(innerWidth - half, Math.max(half, x))}px`;
  const above = y - tip.offsetHeight - 12 > 0;
  tip.classList.toggle("below", !above);
  tip.style.top = `${y}px`;
};
/** Anything can carry a tooltip: withTip(node, "Tuesday, 14:00", "12 visitors") */
const tips = new WeakMap();
export const withTip = (node, heading, ...rows) => { tips.set(node, [heading, rows.map((r) => (Array.isArray(r) ? r : [r]))]); node.classList.add("has-tip"); return node; };
const reveal = (e) => {
  const node = e.target.closest?.(".has-tip");
  if (!node || !tips.has(node)) return;
  const box = node.getBoundingClientRect();
  showTip(...tips.get(node), box.left + box.width / 2, box.top);
};
document.addEventListener("pointerover", reveal);
document.addEventListener("focusin", reveal);
document.addEventListener("pointerout", (e) => { if (e.target.closest?.(".has-tip")) hideTip(); });
document.addEventListener("focusout", hideTip);
addEventListener("scroll", hideTip, { passive: true, capture: true });

/* ------------------------------------------------------ over time: a frame */

const niceTop = (max) => { for (let unit = 1; ; unit *= 10) for (const m of [1, 2, 4, 5, 10]) if (m * unit >= max && (m * unit) % 2 === 0) return m * unit; };
const PAD = { l: 54, r: 14, t: 14, b: 30 };

const frame = (chart, list, { name, unit, show, top, height = 280 }) => {
  const W = Math.max(280, chart.clientWidth);
  const H = height;
  const max = top || niceTop(Math.max(...list.flatMap((d) => [d.now || 0, d.old || 0]), 1));
  const y = (n) => PAD.t + (H - PAD.t - PAD.b) * (1 - n / max);
  const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, height: H, role: "img", tabindex: 0, "aria-label": `${name} per ${unit.toLowerCase()}. Use the arrow keys to read each value. The same numbers are in the table below.` });
  for (const v of [0, max / 2, max]) {
    svg.append(svgEl("line", { x1: PAD.l, x2: W - PAD.r, y1: y(v), y2: y(v), class: "grid" }));
    svg.append(svgEl("text", { x: PAD.l - 10, y: y(v) + 4, "text-anchor": "end" }, show(v)));
  }
  return { W, H, max, y, svg };
};
const labels = (svg, list, W, H, x) => {
  const step = Math.ceil(list.length / (W < 560 ? 4 : 8));
  list.forEach((d, i) => {
    if ((list.length - 1 - i) % step === 0) svg.append(svgEl("text", { x: Math.max(PAD.l + 4, Math.min(W - 20, x(i))), y: H - 8, "text-anchor": "middle" }, d.label));
  });
};
const asTable = (table, list, { name, unit, show }) => {
  const compared = list.some((d) => d.oldLabel);
  const cols = compared ? [unit, name, "Compared with", name] : [unit, name];
  table.replaceChildren(el("table", { className: "panel-table" },
    el("thead", {}, el("tr", {}, ...cols.map((t, i) => el("th", { textContent: t, className: i % 2 ? "num" : "" })))),
    el("tbody", {}, ...[...list].reverse().filter((d) => d.now !== null).map((d) => el("tr", {}, ...(compared ? [d.long || d.label, show(d.now), d.oldLabel, show(d.old)] : [d.long || d.label, show(d.now)]).map((t, i) => cell(t, i % 2 ? "num" : "")))))));
};
/** A line that follows the pointer or the arrow keys, and a tooltip with every value at that point. */
const crosshair = (svg, { W, H, y }, list, x, { show, dots }) => {
  const line = svgEl("line", { y1: PAD.t, y2: H - PAD.b, class: "cross", visibility: "hidden" });
  const marks = dots ? [svgEl("circle", { r: 4.5, class: "ring", fill: CONTEXT, visibility: "hidden" }), svgEl("circle", { r: 5, class: "ring", fill: COLORS[0], visibility: "hidden" })] : [];
  svg.append(line, ...marks);
  let at = -1;
  const go = (i) => {
    at = Math.min(list.length - 1, Math.max(0, i));
    const d = list[at];
    const values = [d.old, d.now];
    line.setAttribute("x1", x(at)); line.setAttribute("x2", x(at)); line.setAttribute("visibility", "visible");
    marks.forEach((m, k) => { const on = values[k] !== undefined && values[k] !== null; m.setAttribute("visibility", on ? "visible" : "hidden"); if (on) { m.setAttribute("cx", x(at)); m.setAttribute("cy", y(values[k])); } });
    const box = svg.getBoundingClientRect();
    const scale = box.width / W;
    showTip(`${d.long || d.label}${d.partial ? ", so far" : ""}`, [...(d.now === null ? [] : [[show(d.now), COLORS[0]]]), ...(d.oldLabel ? [[`${show(d.old)} on ${d.oldLabel}`, CONTEXT]] : [])], box.left + x(at) * scale, box.top + Math.min(...values.filter((v) => v !== undefined && v !== null).map(y)) * scale);
  };
  const leave = () => { line.setAttribute("visibility", "hidden"); marks.forEach((m) => m.setAttribute("visibility", "hidden")); hideTip(); };
  svg.addEventListener("pointermove", (e) => {
    const box = svg.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    let best = 0;
    for (let i = 1; i < list.length; i += 1) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
    go(best);
  });
  svg.addEventListener("pointerleave", leave);
  svg.addEventListener("blur", leave);
  svg.addEventListener("keydown", (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    go(at < 0 ? list.length - 1 : at + by);
  });
};

/** This period as a filled line, the one before as a quiet line. list: { label, now, oldLabel, old, partial } */
export const lineChart = (chart, table, list, options) => {
  const f = frame(chart, list, options);
  const { W, H, y, svg } = f;
  const x = (i) => PAD.l + 10 + ((W - PAD.l - PAD.r - 20) * i) / Math.max(1, list.length - 1);
  const known = list.map((d, i) => [i, d]).filter(([, d]) => d.now !== null);
  const points = (rows, get) => rows.map(([i, d]) => `${x(i).toFixed(1)} ${y(get(d)).toFixed(1)}`).join("L");
  if (list.some((d) => d.oldLabel)) svg.append(svgEl("path", { d: `M${points(list.map((d, i) => [i, d]), (d) => d.old)}`, class: "line", stroke: CONTEXT, "stroke-width": 1.5 }));
  if (known.length > 1) {
    svg.append(svgEl("path", { d: `M${points(known, (d) => d.now)}L${x(known.at(-1)[0])} ${y(0)}L${x(known[0][0])} ${y(0)}z`, fill: COLORS[0], opacity: 0.11 }));
    // The last stretch is dashed while its day or hour is still going
    const whole = known.at(-1)[1].partial ? known.slice(0, -1) : known;
    if (whole.length > 1) svg.append(svgEl("path", { d: `M${points(whole, (d) => d.now)}`, class: "line", stroke: COLORS[0], "stroke-width": 2 }));
    if (whole.length < known.length) svg.append(svgEl("path", { d: `M${points(known.slice(-2), (d) => d.now)}`, class: "line", stroke: COLORS[0], "stroke-width": 2, "stroke-dasharray": "3 5" }));
  }
  if (known.length) svg.append(svgEl("circle", { cx: x(known.at(-1)[0]), cy: y(known.at(-1)[1].now), r: 4.5, class: "ring", fill: COLORS[0] }));
  labels(svg, list, W, H, x);
  crosshair(svg, f, list, x, { ...options, dots: true });
  chart.replaceChildren(svg);
  if (table) asTable(table, list, options);
};

/** Columns for things that are counted now and then, such as sales. */
export const barChart = (chart, table, list, options) => {
  const f = frame(chart, list, options);
  const { W, H, y, svg } = f;
  const slot = (W - PAD.l - PAD.r) / list.length;
  const x = (i) => PAD.l + slot * (i + 0.5);
  const w = Math.min(24, Math.max(2, slot - Math.max(2, slot * 0.3)));
  list.forEach((d, i) => {
    const h = y(0) - y(d.now);
    if (h <= 0) return;
    const r = Math.min(4, w / 2, h);
    svg.append(svgEl("path", { d: `M${x(i) - w / 2} ${y(0)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`, fill: COLORS[0] }));
  });
  if (list.some((d) => d.oldLabel)) svg.append(svgEl("path", { d: `M${list.map((d, i) => `${x(i)} ${y(d.old)}`).join("L")}`, class: "line", stroke: CONTEXT, "stroke-width": 1.5 }));
  labels(svg, list, W, H, x);
  crosshair(svg, f, list, x, options);
  chart.replaceChildren(svg);
  if (table) asTable(table, list, options);
};

/** Columns made of a few kinds. list: { label, parts: [number per kind] } */
export const stackChart = (chart, list, names, { height = 220, show = (n) => num.format(n) } = {}) => {
  const W = Math.max(280, chart.clientWidth);
  const H = height;
  const max = niceTop(Math.max(1, ...list.map((d) => d.parts.reduce((a, b) => a + b, 0))));
  const y = (n) => PAD.t + (H - PAD.t - PAD.b) * (1 - n / max);
  const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, height: H, role: "img", "aria-label": `${names.join(" and ")}, ${list.map((d) => `${d.label}: ${d.parts.join(" and ")}`).slice(-14).join("; ")}` });
  for (const v of [0, max / 2, max]) svg.append(svgEl("line", { x1: PAD.l, x2: W - PAD.r, y1: y(v), y2: y(v), class: "grid" }), svgEl("text", { x: PAD.l - 10, y: y(v) + 4, "text-anchor": "end" }, show(v)));
  const slot = (W - PAD.l - PAD.r) / list.length;
  const w = Math.min(24, Math.max(2, slot - Math.max(2, slot * 0.3)));
  const x = (i) => PAD.l + slot * (i + 0.5);
  list.forEach((d, i) => {
    let from = y(0);
    d.parts.forEach((n, k) => {
      const h = y(0) - y(n);
      if (h > 0) svg.append(svgEl("rect", { x: x(i) - w / 2, y: from - h, width: w, height: Math.max(1, h - (k < d.parts.length - 1 && d.parts.slice(k + 1).some(Boolean) ? 2 : 0)), rx: Math.min(3, w / 2), fill: COLORS[k] }));
      from -= h;
    });
    svg.append(withTip(svgEl("rect", { x: x(i) - slot / 2, y: PAD.t, width: slot, height: H - PAD.t - PAD.b, class: "hit" }), d.label, ...names.map((name, k) => [`${name}: ${show(d.parts[k])}`, COLORS[k]])));
  });
  labels(svg, list, W, H, x);
  chart.replaceChildren(svg);
};
export const legend = (node, names) => node.replaceChildren(...names.map((name, i) => { const key = el("i"); key.style.background = COLORS[i]; return el("span", {}, key, name); }));

/** The shape of a number over time, small enough for a tile or a table cell. */
export const spark = (values, { area = true, width = 120, height = 32 } = {}) => {
  const max = Math.max(1, ...values);
  const p = values.map((v, i) => `${((i / Math.max(1, values.length - 1)) * width).toFixed(1)} ${(height - 2 - (v / max) * (height - 5)).toFixed(1)}`);
  const svg = svgEl("svg", { viewBox: `0 0 ${width} ${height}`, preserveAspectRatio: "none", class: "spark", "aria-hidden": "true" });
  if (area) svg.append(svgEl("path", { d: `M${p.join("L")}L${width} ${height}L0 ${height}z`, fill: COLORS[0], opacity: 0.1 }));
  svg.append(svgEl("path", { d: `M${p.join("L")}`, class: "line", stroke: COLORS[0], "stroke-width": 1.75, "vector-effect": "non-scaling-stroke" }));
  return svg;
};

/* ------------------------------------------------------------ other shapes */

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
/** grid[weekday][hour], Monday first */
export const heatmap = (node, grid, what) => {
  const max = Math.max(1, ...grid.flat());
  const hour = (h) => `${String(h).padStart(2, "0")}:00`;
  node.replaceChildren(
    el("div", { className: "heat", role: "img", ariaLabel: `${what} by weekday and hour. The busiest times are listed next to it.` },
      ...grid.flatMap((row, d) => [el("span", { textContent: DAYS[d].slice(0, 3) }), ...row.map((n, h) => {
        const box = el("i");
        box.style.background = shade(n, max);
        return withTip(box, `${DAYS[d]}, ${hour(h)} to ${hour((h + 1) % 24)}`, `${num.format(n)} ${what}`);
      })]),
      el("span"), ...Array.from({ length: 24 }, (_, h) => el("em", { textContent: h % 3 ? "" : hour(h) }))),
    scale(max, what));
};
const scale = (max, what) => el("p", { className: "scale" }, "0", ...[EMPTY, ...RAMP].map((c) => { const i = el("i"); i.style.background = c; return i; }), `${num.format(max)} ${what}`);

/** counts: Map of country code to { people, note } */
export const worldMap = (node, counts, { name, onPick, picked }) => {
  const max = Math.max(1, ...[...counts.values()].map((c) => c.people));
  const svg = svgEl("svg", { viewBox: `62 0 ${SIZE[0] - 92} ${SIZE[1]}`, role: "img", "aria-label": "Visitors by country. The table next to it has the same numbers." });
  const add = (code, shape) => {
    const c = counts.get(code);
    shape.setAttribute("fill", shade(c?.people || 0, max));
    withTip(shape, name(code), c ? `${num.format(c.people)} ${c.people === 1 ? "visitor" : "visitors"}` : "No visitors", ...(c?.note ? [c.note] : []));
    if (c) { shape.classList.add("on"); shape.addEventListener("click", () => onPick(code)); }
    if (picked === code) shape.classList.add("picked");
    svg.append(shape);
  };
  for (const [code, d] of Object.entries(SHAPES)) add(code, svgEl("path", { d }));
  for (const [code, [cx, cy]] of Object.entries(DOTS)) if (counts.has(code)) add(code, svgEl("circle", { cx, cy, r: 5, class: "dot" }));
  node.replaceChildren(svg, scale(max, "visitors"));
};

/** One whole split into a few parts, with the numbers beside it. rows: [label, number, key] */
export const shareBar = (node, rows, { empty = "No visitors in this period.", onPick, picked, order } = {}) => {
  const all = rows.reduce((a, r) => a + r[1], 0);
  if (!all) return node.replaceChildren(el("p", { className: "none", textContent: empty }));
  // A name keeps its color when the filter changes
  const sorted = [...rows].sort((a, b) => b[1] - a[1]);
  const color = (label, i) => { const k = order ? order.indexOf(label) : i; return k >= 0 && k < COLORS.length ? COLORS[k] : CONTEXT; };
  const top = sorted.slice(0, order ? 6 : 5);
  const rest = sorted.slice(top.length).reduce((a, r) => a + r[1], 0);
  if (rest) top.push(["Other", rest, null]);
  const pct = (n) => `${Math.round((n / all) * 100)}%`;
  const bar = el("div", { className: "share-bar" }, ...top.map(([label, n], i) => { const s = el("i"); s.style.flexGrow = n; s.style.background = color(label, i); return withTip(s, label, `${num.format(n)}, ${pct(n)}`); }));
  const list = el("ol", {}, ...top.map(([label, n, key = label], i) => {
    const dot = el("i"); dot.style.background = color(label, i);
    const row = el(onPick && key !== null ? "button" : "div", {}, dot, el("span", { textContent: label }), el("b", { textContent: pct(n) }), el("small", { textContent: num.format(n) }));
    if (onPick && key !== null) { row.type = "button"; row.setAttribute("aria-pressed", String(picked === key)); row.addEventListener("click", () => onPick(key)); }
    return el("li", {}, row);
  }));
  return node.replaceChildren(bar, list);
};

/** Steps people take one after the other. steps: [label, number, text for the right side] */
export const funnel = (node, steps, empty) => {
  const first = steps[0]?.[1];
  if (!first) return node.replaceChildren(el("p", { className: "none", textContent: empty }));
  return node.replaceChildren(el("ol", { className: "funnel" }, ...steps.map(([label, n, text], i) => {
    const bar = el("i");
    bar.style.width = `${Math.max(n ? 1.5 : 0, Math.min(100, (n / first) * 100))}%`;
    const before = i ? steps[i - 1][1] : 0;
    const step = i && before && n <= before ? `${Math.round((n / before) * 100)}% of the step before` : "";
    return el("li", {}, el("div", {}, el("span", { textContent: label }), el("b", { textContent: text || num.format(n) })), el("p", {}, bar), el("small", { textContent: step }));
  })));
};

/** A table that sorts by any column. cols: { name, get, show, num, better } */
const sorting = {};
export const sortTable = (id, cols, rows, { empty, limit = 12, onPick, picked, redraw }) => {
  const table = $(id);
  const s = (sorting[id] ||= { by: Math.max(0, cols.findIndex((c) => c.num)), down: true, all: false });
  const list = [...rows].sort((a, b) => {
    const [p, q] = [cols[s.by].get(a), cols[s.by].get(b)];
    const by = typeof p === "string" || typeof q === "string" ? String(p ?? "").localeCompare(String(q ?? "")) : (p ?? -1) - (q ?? -1);
    return s.down ? -by : by;
  });
  const again = () => sortTable(id, cols, rows, { empty, limit, onPick, picked, redraw });
  const head = el("tr", {}, ...cols.map((c, i) => {
    const th = el("th", { className: c.num ? "num" : "" });
    if (!c.get) { th.textContent = c.name; return th; }
    const b = el("button", { type: "button", textContent: c.name, title: c.about || "" });
    if (s.by === i) { th.setAttribute("aria-sort", s.down ? "descending" : "ascending"); b.append(el("i", { textContent: s.down ? "↓" : "↑" })); }
    b.addEventListener("click", () => { if (s.by === i) s.down = !s.down; else { s.by = i; s.down = Boolean(c.num); } again(); table.querySelectorAll("th")[i].querySelector("button").focus(); });
    th.append(b);
    return th;
  }));
  const shown = s.all ? list : list.slice(0, limit);
  const body = shown.length ? shown.map((r) => el("tr", {}, ...cols.map((c, i) => {
    const value = c.show ? c.show(c.get ? c.get(r) : r, r) : c.get(r);
    if (i === 0 && onPick) {
      const b = el("button", { type: "button", textContent: value });
      b.setAttribute("aria-pressed", String(picked === r.key));
      b.addEventListener("click", () => onPick(r.key));
      return cell(b);
    }
    return cell(value ?? "", `${c.num ? "num" : ""} ${c.tone ? c.tone(c.get(r)) : ""}`.trim());
  }))) : [emptyRow(cols.length, empty)];
  table.replaceChildren(el("thead", {}, head), el("tbody", {}, ...body));
  const more = table.closest(".panel-card").querySelector(".panel-more");
  if (more) {
    more.hidden = list.length <= limit;
    more.textContent = s.all ? "Show fewer" : `Show all ${num.format(list.length)}`;
    more.onclick = () => { s.all = !s.all; again(); };
  }
};
