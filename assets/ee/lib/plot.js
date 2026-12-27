// Graphs with real axes: a name and a unit on each one, round tick values, and a scale both ways.

import { label } from "./draw.js";
import { num } from "./format.js";

const f = (x) => Number(x.toFixed(2));
const step = (span, about) => {
  const raw = span / about;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].find((k) => k * p >= raw * 0.999) * p;
};
const ticks = (lo, hi, by) => { const out = []; for (let k = Math.ceil(lo / by - 1e-9); k * by <= hi + by * 1e-9; k += 1) out.push(k * by); return out; };

/**
 * plot(host, { w, h, title }) gives draw(spec), and X, Y, x, y to convert between data and drawing.
 * spec: { x: { lo, hi, name, by }, y: {...}, marks: [...] } with marks
 *   { line: [[x, y], ...] | fn, tone, cls, n }    { area: fn | points, from, to, tone }    { point: [x, y], tone, drag }
 *   { guide: [x, y], tone } dashed lines from a point to both axes    { text, at: [x, y], dx, dy, anchor, cls }
 *   { hline: y } { vline: x } { rect: [x0, y0, x1, y1], tone }
 */
export const plot = (host, { w = 400, h = 300, title, left = 50, right = 18, top = 28, bottom = 40 }) => {
  host.innerHTML = `<svg class="drawing plot" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}" style="--w:${w}"></svg>`;
  const svg = host.firstElementChild;
  const id = `c${Math.random().toString(36).slice(2, 8)}`;
  const me = { svg };
  let ax = { lo: 0, hi: 1 };
  let ay = { lo: 0, hi: 1 };
  me.X = (v) => left + ((v - ax.lo) / (ax.hi - ax.lo)) * (w - left - right);
  me.Y = (v) => h - bottom - ((v - ay.lo) / (ay.hi - ay.lo)) * (h - top - bottom);
  me.x = (px) => ax.lo + ((px - left) / (w - left - right)) * (ax.hi - ax.lo);
  me.y = (py) => ay.lo + ((h - bottom - py) / (h - top - bottom)) * (ay.hi - ay.lo);
  const { X, Y } = me;
  const points = (m) => {
    if (Array.isArray(m)) return m;
    const [a, b] = [m.from ?? ax.lo, m.to ?? ax.hi];
    const n = m.n || 160;
    return Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [t, m.fn(t)]; });
  };
  const path = (pts) => pts.map(([x, y], i) => `${i ? "L" : "M"}${f(X(x))} ${f(Y(y))}`).join("");

  me.draw = ({ x, y, marks }) => {
    [ax, ay] = [x, y];
    const base = Y(Math.min(Math.max(0, y.lo), y.hi));
    const side = X(Math.min(Math.max(0, x.lo), x.hi));
    let s = `<clipPath id="${id}"><rect x="${left}" y="${top}" width="${w - left - right}" height="${h - top - bottom}"/></clipPath>`;
    for (const t of ticks(x.lo, x.hi, x.by || step(x.hi - x.lo, 6))) s += `<path class="grid" d="M${f(X(t))} ${top}V${h - bottom}"/>${label(X(t), h - bottom + 14, num(t), { cls: "tick" })}`;
    for (const t of ticks(y.lo, y.hi, y.by || step(y.hi - y.lo, 5))) s += `<path class="grid" d="M${left} ${f(Y(t))}H${w - right}"/>${label(left - 8, Y(t), num(t), { at: "end", cls: "tick" })}`;
    s += `<path class="axis" d="M${left} ${f(base)}H${w - right}M${f(side)} ${top}V${h - bottom}"/>`;
    s += label(left - 40, 11, y.name, { at: "start", cls: "axis-name" }) + label(w - right, h - 8, x.name, { at: "end", cls: "axis-name" });
    let inside = "";
    let outside = "";
    for (const m of marks) {
      const tone = `${m.tone ? `tone-${m.tone}` : ""} ${m.cls || ""}`;
      if (m.line) inside += `<path class="trace ${tone}" d="${path(points(m.line))}"/>`;
      if (m.area) { const pts = points(m.area); inside += `<path class="area ${tone}" d="${path(pts)}L${f(X(pts.at(-1)[0]))} ${f(Y(0))}L${f(X(pts[0][0]))} ${f(Y(0))}Z"/>`; }
      if (m.rect) { const [a, b, c, d] = m.rect; inside += `<rect class="area ${tone}" x="${f(X(Math.min(a, c)))}" y="${f(Y(Math.max(b, d)))}" width="${f(Math.abs(X(c) - X(a)))}" height="${f(Math.abs(Y(d) - Y(b)))}"/>`; }
      if (m.hline !== undefined) inside += `<path class="guide ${tone}" d="M${left} ${f(Y(m.hline))}H${w - right}"/>`;
      if (m.vline !== undefined) inside += `<path class="guide ${tone}" d="M${f(X(m.vline))} ${top}V${h - bottom}"/>`;
      if (m.guide) inside += `<path class="guide ${tone}" d="M${f(side)} ${f(Y(m.guide[1]))}H${f(X(m.guide[0]))}V${f(base)}"/>`;
      if (m.point) outside += `${m.drag ? `<circle class="grab ${tone}" cx="${f(X(m.point[0]))}" cy="${f(Y(m.point[1]))}" r="13"/>` : ""}<circle class="point ${tone}" cx="${f(X(m.point[0]))}" cy="${f(Y(m.point[1]))}" r="6"/>`;
      if (m.text) outside += label(X(m.at[0]) + (m.dx || 0), Y(m.at[1]) + (m.dy || 0), m.text, { at: m.anchor || "middle", cls: `note ${tone}` });
    }
    svg.innerHTML = `${s}<g clip-path="url(#${id})">${inside}</g>${outside}`;
  };
  return me;
};
