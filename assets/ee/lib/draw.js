// Circuit symbols (IEEE style, as in Alexander & Sadiku), labels, and moving charge.
// Everything returns SVG text. Wires are drawn first, then the charge, then the symbols on top.

const NS = "http://www.w3.org/2000/svg";
const f = (x) => Number(x.toFixed(2));
export const place = (x, y, deg, inner, cls = "") => `<g${cls ? ` class="${cls}"` : ""} transform="translate(${f(x)} ${f(y)}) rotate(${deg})">${inner}</g>`;

/** Text with $maths$ in it: "$R_1$ = 4 kΩ", "$v_{ab}$" */
export const label = (x, y, s, { at = "middle", cls = "" } = {}) => {
  const math = (m) => m.replace(/([A-Za-z\u03c1\u2113\u0394\u03a9])(?:_(?:\{([^}]+)\}|(\w)))?|([^A-Za-z]+)/g, (_, base, long, one, other) => {
    if (other) return `<tspan class="t-up">${other}</tspan>`;
    const lower = long || one;
    return `<tspan class="t-it">${base}</tspan>${lower ? `<tspan class="t-sub" dy="4">${lower}</tspan><tspan dy="-4">\u200b</tspan>` : ""}`;
  });
  return `<text class="lb ${cls}" x="${f(x)}" y="${f(y)}" text-anchor="${at}" dominant-baseline="central">${s.split(/\$([^$]+)\$/).map((p, i) => (i % 2 ? math(p) : p)).join("")}</text>`;
};

export const wire = (d, cls = "") => `<path class="wire ${cls}" d="${d}"/>`;
export const dot = (x, y, cls = "") => `<circle class="node ${cls}" cx="${f(x)}" cy="${f(y)}" r="3.6"/>`;
export const terminal = (x, y) => `<circle class="terminal" cx="${x}" cy="${y}" r="3.6"/>`;
/** Hides the wire under a symbol. Goes in the layer below the charge. */
export const gap = (x, y, deg, half = 26) => place(x, y, deg, `<rect class="gap" x="${-half}" y="-4" width="${2 * half}" height="8"/>`);

export const resistor = (x, y, deg = 0, cls = "") => place(x, y, deg, `<path class="sym" d="M-26 0H-24L-20 -8L-12 8L-4 -8L4 8L12 -8L20 8L24 0H26"/>`, cls);
/** + is on the side the angle points to: -90 is up */
export const vsource = (x, y, deg = -90, cls = "") => place(x, y, deg, `<circle class="sym body" r="18"/><path class="sym thin" d="M4 0H12M8 -4V4M-8 -4V4"/>`, cls);
export const isource = (x, y, deg = -90, cls = "") => place(x, y, deg, `<circle class="sym body" r="18"/><path class="sym" d="M-10 0H6"/><path class="ink" d="M12 0L3 -4.500V4.500Z"/>`, cls);
/** A cell: the long line is + */
export const cell = (x, y, deg = 0, cls = "") => place(x, y, deg, `<path class="sym" d="M5 -13V13"/><path class="sym thick" d="M-5 -7V7"/>`, cls);
export const box = (x, y, w = 40, h = 58, cls = "") => `<rect class="sym body ${cls}" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="3"/>`;
export const lamp = (x, y, glow = 0) => `<circle class="glow" cx="${x}" cy="${y}" r="${f(20 + 26 * glow)}" opacity="${f(Math.min(1, glow) * 0.75)}"/><circle class="sym body" cx="${x}" cy="${y}" r="17"/><path class="sym" d="M${x - 12} ${y - 12}l24 24M${x + 12} ${y - 12}l-24 24"/>`;
/** Reference direction of a current: a head on the wire. Angle 0 points right, 90 down */
export const arrow = (x, y, deg, cls = "tone-i") => place(x, y, deg, `<path class="head ${cls}" d="M8 0L-6 -5.500V5.500Z"/>`);
export const plus = (x, y, cls = "tone-v") => `<path class="sign ${cls}" d="M${x - 5} ${y}h10M${x} ${y - 5}v10"/>`;
export const minus = (x, y, cls = "tone-v") => `<path class="sign ${cls}" d="M${x - 5} ${y}h10"/>`;

/** An empty drawing with three layers: under (wires), flow (charge), over (symbols and labels) */
export const canvas = (host, w, h, title) => {
  host.innerHTML = `<svg class="drawing" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}" style="--w:${w}"><g class="under"></g><g class="flow"></g><g class="over"></g></svg>`;
  const svg = host.firstElementChild;
  const [under, flow, over] = svg.children;
  return {
    svg, flow,
    draw(a, b) { if (under.innerHTML0 !== a) { under.innerHTML = a; under.innerHTML0 = a; } if (over.innerHTML0 !== b) { over.innerHTML = b; over.innerHTML0 = b; } },
    name(s) { if (svg.getAttribute("aria-label") !== s) svg.setAttribute("aria-label", s); },
  };
};

/**
 * Charge moving along a path. The dots keep the same distance, so their speed is proportional to the current.
 * speed is in drawing units per second, negative runs backwards.
 */
export const charge = (layer, d, { space = 26, r = 3.4, cls = "", sign = "" } = {}) => {
  const path = document.createElementNS(NS, "path");
  path.setAttribute("d", d);
  const length = path.getTotalLength();
  const n = Math.max(1, Math.round(length / space));
  const table = Array.from({ length: Math.ceil(length) + 1 }, (_, i) => path.getPointAtLength(Math.min(i, length)));
  const g = document.createElementNS(NS, "g");
  g.setAttribute("class", `charge ${cls}`);
  g.innerHTML = `<g><circle r="${r}"/>${sign ? `<path d="M-2.200 0h4.400${sign === "+" ? "M0 -2.200v4.400" : ""}"/>` : ""}</g>`.repeat(n);
  layer.append(g);
  const dots = [...g.children];
  let at = 0;
  const paint = () => dots.forEach((c, k) => {
    const s = (((at + (k * length) / n) % length) + length) % length;
    const a = table[Math.floor(s)];
    const b = table[Math.min(table.length - 1, Math.floor(s) + 1)];
    const t = s % 1;
    c.setAttribute("transform", `translate(${f(a.x + (b.x - a.x) * t)} ${f(a.y + (b.y - a.y) * t)})`);
  });
  paint();
  return {
    length, space: length / n,
    speed: 0,
    step(dt) { if (this.speed) { at += this.speed * dt; paint(); } },
    show(on) { g.style.display = on ? "" : "none"; },
    remove() { g.remove(); },
  };
};
