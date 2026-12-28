// Polar plots of a radiation pattern. 0 degrees points up and angles grow clockwise, as in the lecture's Fig. 3.7.

import { label } from "../../ee/lib/draw.js";
import { num } from "../../ee/lib/format.js";

const f = (x) => Number(x.toFixed(2));
export const FLOOR = -30;

/**
 * polar(host, { title }) gives draw(spec) and angle(x, y) to turn a pointer position into degrees, -180 to 180.
 * spec: { db, max, rings, turn, marks: [...] } where a mark is one of
 *   { fn, tone, cls, from, to }     a pattern: fn(theta in radians) gives power. from and to are in degrees
 *   { ray: deg, tone, cls, to }     a line from the middle      { dot: deg, r, tone, drag }
 *   { arc: [a, b], at, tone, text } an angle with its name      { text, deg, r, cls, anchor }
 */
export const polar = (host, { w = 400, h = 340, title, R = 132, cx = w / 2, cy = h / 2 }) => {
  host.innerHTML = `<svg class="drawing polar" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}" style="--w:${w}"></svg>`;
  const svg = host.firstElementChild;
  let [db, max] = [false, 1];
  const size = (p) => (db ? Math.max(0, (10 * Math.log10(Math.max(p / max, 1e-9)) - FLOOR) / -FLOOR) : p / max) * R;
  const at = (deg, r) => { const t = (deg * Math.PI) / 180; return [f(cx + r * Math.sin(t)), f(cy - r * Math.cos(t))]; };
  const outline = (fn, from = -180, to = 180) => {
    const n = Math.max(12, Math.round((to - from) * 2));
    return Array.from({ length: n + 1 }, (_, i) => { const d = from + ((to - from) * i) / n; return `${i ? "L" : "M"}${at(d, size(fn((d * Math.PI) / 180))).join(" ")}`; }).join("");
  };
  return {
    svg, at, size: (p) => size(p),
    angle: (x, y) => (Math.atan2(x - cx, cy - y) * 180) / Math.PI,
    reach: (x, y) => Math.hypot(x - cx, y - cy) / R,
    name(s) { svg.setAttribute("aria-label", s); },
    draw(spec) {
      db = Boolean(spec.db);
      max = spec.max || 1;
      const rings = db ? [0, -10, -20] : spec.rings || [1, 0.75, 0.5, 0.25];
      let s = `<circle class="p-back" cx="${cx}" cy="${cy}" r="${R}"/>`;
      for (const k of rings) s += `<circle class="grid" cx="${cx}" cy="${cy}" r="${f(db ? R * (1 - k / FLOOR) : (R * k))}"/>`;
      for (let d = 0; d < 180; d += 30) s += `<path class="grid" d="M${at(d, R).join(" ")}L${at(d + 180, R).join(" ")}"/>`;
      for (const d of [0, 45, 90, 135, 180, -135, -90, -45]) if (!spec.bare) s += label(...at(d, R + 17), `${num(d)}°`, { cls: "tick" });
      let top = "";
      for (const m of spec.marks) {
        const tone = `${m.tone ? `tone-${m.tone}` : ""} ${m.cls || ""}`;
        if (m.fn) s += `<path class="lobe ${tone}" d="${outline(m.fn, m.from, m.to)}${m.from === undefined ? "Z" : `L${cx} ${cy}Z`}"/>`;
        if (m.ray !== undefined) s += `<path class="ray ${tone}" d="M${cx} ${cy}L${at(m.ray, (m.to ?? 1) * R).join(" ")}"/>`;
        if (m.arc) {
          const [a, b] = m.arc;
          const r = m.at * R;
          top += `<path class="arc ${tone}" d="M${at(a, r).join(" ")}A${f(r)} ${f(r)} 0 ${b - a > 180 ? 1 : 0} 1 ${at(b, r).join(" ")}"/>`;
          if (m.text) top += label(...at(m.where ?? (a + b) / 2, r + 15), m.text, { cls: `halo strong ${tone}`, at: m.anchor });
        }
        if (m.dot !== undefined) { const [x, y] = at(m.dot, m.r === undefined ? size(m.p) : m.r * R); top += `${m.drag ? `<circle class="grab ${tone}" cx="${x}" cy="${y}" r="14"/>` : ""}<circle class="point ${tone}" cx="${x}" cy="${y}" r="${m.size || 6}"/>`; }
        if (m.text && m.deg !== undefined) top += label(...at(m.deg, m.r * R), m.text, { cls: `halo ${tone}`, at: m.anchor });
      }
      if (!spec.bare) rings.forEach((k) => { const [x, y] = at(spec.turn ?? 60, db ? R * (1 - k / FLOOR) : R * k); top += label(x, y, db ? `${num(k)} dB` : num(k * (spec.show ?? 1)), { cls: "tick halo" }); });
      svg.innerHTML = s + top + (spec.over || "");
    },
  };
};

/** The antenna itself at the middle of a plot */
export const wireAt = (x, y, half, deg = 0) => `<g transform="translate(${x} ${y}) rotate(${deg})"><path class="rod-wire" d="M0 ${-half}V-3M0 3V${half}"/></g>`;
