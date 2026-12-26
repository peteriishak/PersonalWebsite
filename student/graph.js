// The coordinate plane. A graph is redrawn from scratch each time something changes: give it a function with
// draw(), and call paint() after changing the numbers it reads. Points that can be moved are added once with
// handle() and stay in place while they are dragged. Labels are HTML on top, so they can hold real fractions.

import { t } from "./math.js";

const NS = "http://www.w3.org/2000/svg";
const svg = (tag, attrs = {}, parent) => {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined) node.setAttribute(k, v);
  parent?.append(node);
  return node;
};

export class Graph {
  /**
   * x, y      the part of the plane to show
   * ratio     height / width. Without it one step has the same length both ways, which right angles need
   * ticks     distance between numbers on each axis
   * bare      no grid and no axes, for pictures
   * mini      a thumbnail: no numbers
   */
  constructor(host, { x = [-8, 8], y = [-6, 6], ratio, ticks = [1, 1], names = ["x", "y"], bare = false, mini = false, label = "" } = {}) {
    Object.assign(this, { x, y, ratio, ticks, names, bare, mini, handles: [] });
    this.root = document.createElement("div");
    this.root.className = `graph${bare ? " is-bare" : ""}${mini ? " is-mini" : ""}`;
    this.root.dir = "ltr";
    this.svg = svg("svg", label ? { role: "group", "aria-label": label } : { "aria-hidden": "true" }, this.root);
    this.back = svg("g", {}, this.svg);
    this.shapes = svg("g", {}, this.svg);
    this.front = svg("g", {}, this.svg);
    this.tags = document.createElement("div");
    this.tags.className = "tags";
    this.root.append(this.tags);
    host.append(this.root);
    this.width = 0;
    new ResizeObserver(() => this.resize()).observe(this.root);
    this.resize();
  }

  resize() {
    const w = Math.round(this.root.clientWidth);
    if (!w || w === this.width) return;
    this.width = w;
    this.ux = w / (this.x[1] - this.x[0]);
    this.height = Math.round(this.ratio ? w * this.ratio : this.ux * (this.y[1] - this.y[0]));
    this.uy = this.height / (this.y[1] - this.y[0]);
    this.svg.setAttribute("viewBox", `0 0 ${w} ${this.height}`);
    this.svg.setAttribute("width", w);
    this.svg.setAttribute("height", this.height);
    if (!this.bare) this.grid();
    this.paint();
  }

  px(x) { return (x - this.x[0]) * this.ux; }
  py(y) { return (this.y[1] - y) * this.uy; }

  grid() {
    this.back.replaceChildren();
    const { width: w, height: h, back } = this;
    const [tx, ty] = this.ticks;
    let d = "";
    for (let x = Math.ceil(this.x[0] / tx) * tx; x <= this.x[1]; x += tx) d += `M${this.px(x)} 0V${h}`;
    for (let y = Math.ceil(this.y[0] / ty) * ty; y <= this.y[1]; y += ty) d += `M0 ${this.py(y)}H${w}`;
    svg("path", { d, class: "g-grid" }, back);
    const x0 = this.px(0);
    const y0 = this.py(0);
    svg("path", { d: `M0 ${y0}H${w}M${x0} ${h}V0`, class: "g-axis" }, back);
    if (this.mini) return;
    svg("path", { d: `M${w - 9} ${y0 - 5}L${w - 1} ${y0}L${w - 9} ${y0 + 5}M${x0 - 5} 9L${x0} 1L${x0 + 5} 9`, class: "g-axis" }, back);
    // Skip numbers when they would touch
    const everyX = Math.ceil(27 / (this.ux * tx)) * tx;
    const everyY = Math.ceil(21 / (this.uy * ty)) * ty;
    const word = (x, y, s, cls, anchor) => { svg("text", { x, y, class: cls, "text-anchor": anchor }, back).textContent = s; };
    const num = (v) => String(v).replace("-", "−");
    for (let x = Math.ceil(this.x[0] / everyX) * everyX; x < this.x[1] - 0.4 * tx; x += everyX) if (x && this.px(x) > 9) word(this.px(x), y0 + 16, num(x), "g-num", "middle");
    for (let y = Math.ceil(this.y[0] / everyY) * everyY; y < this.y[1] - 0.4 * ty; y += everyY) if (y && this.py(y) < h - 7) word(x0 - 7, this.py(y) + 4, num(y), "g-num", "end");
    if (this.x[0] < 0 && this.y[0] < 0) word(x0 - 6, y0 + 15, "0", "g-num", "end");
    word(w - 8, y0 - 10, this.names[0], "g-name", "end");
    word(x0 + 10, 14, this.names[1], "g-name", "start");
  }

  draw(fn) {
    this.fn = fn;
    this.paint();
    return this;
  }

  paint() {
    if (!this.width) return;
    this.shapes.replaceChildren();
    this.tags.replaceChildren();
    this.fn?.(this);
    for (const h of this.handles) this.place(h);
    // Keep every label inside the graph. Read all the sizes first, then move.
    const boxes = [...this.tags.children].map((el) => [el, el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]);
    for (const [el, x, y, w, h] of boxes) {
      el.style.left = `${Math.min(Math.max(x, 3), Math.max(this.width - w - 3, 3))}px`;
      el.style.top = `${Math.min(Math.max(y, 3), this.height - h - 3)}px`;
    }
  }

  /* ---------------------------------------------------------- shapes */

  path(d, { color = "ink", width = 2.5, dash, fill = "none", opacity, cap = "round" } = {}) {
    return svg("path", {
      d, class: `s-${color}${fill === "none" ? "" : " is-filled"}`, "stroke-width": width, "stroke-dasharray": dash, opacity,
      "stroke-linecap": cap, "stroke-linejoin": "round", fill: fill === "none" ? "none" : undefined,
    }, this.shapes);
  }

  /** The whole line through A and B, to the edges of the graph */
  through([x1, y1], [x2, y2], style) {
    if (x1 === x2 && y1 === y2) return undefined;
    const size = Math.hypot(x2 - x1, y2 - y1);
    const far = 2 * (this.x[1] - this.x[0] + this.y[1] - this.y[0] + Math.abs(x1) + Math.abs(y1));
    const [dx, dy] = [((x2 - x1) / size) * far, ((y2 - y1) / size) * far];
    return this.seg([x1 - dx, y1 - dy], [x1 + dx, y1 + dy], style);
  }

  /** y = mx + c with ordinary numbers */
  line(m, c, style) { return this.through([0, c], [1, m + c], style); }

  seg(a, b, style) { return this.path(`M${this.px(a[0])} ${this.py(a[1])}L${this.px(b[0])} ${this.py(b[1])}`, style); }

  arrow(a, b, style = {}) {
    const [x1, y1, x2, y2] = [this.px(a[0]), this.py(a[1]), this.px(b[0]), this.py(b[1])];
    const size = Math.hypot(x2 - x1, y2 - y1);
    if (size < 3) return;
    const [ux, uy] = [(x2 - x1) / size, (y2 - y1) / size];
    const k = Math.min(9, size * 0.5);
    this.path(`M${x1} ${y1}L${x2} ${y2}M${x2 - ux * k - uy * k * 0.62} ${y2 - uy * k + ux * k * 0.62}L${x2} ${y2}L${x2 - ux * k + uy * k * 0.62} ${y2 - uy * k - ux * k * 0.62}`, { width: 3, ...style });
  }

  area(points, { color = "ink", opacity = 0.1 } = {}) {
    this.path(`${points.map(([x, y], i) => `${i ? "L" : "M"}${this.px(x)} ${this.py(y)}`).join("")}Z`, { color, fill: "yes", width: 0, opacity });
  }

  dot([x, y], { color = "ink", r = 5.5, hollow = false } = {}) {
    svg("circle", { cx: this.px(x), cy: this.py(y), r, class: `d-${color}${hollow ? " is-hollow" : ""}` }, this.shapes);
  }

  star([x, y], color = "star") {
    const [cx, cy] = [this.px(x), this.py(y)];
    const d = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 5.5 : 13; const a = (Math.PI * i) / 5 - Math.PI / 2; return `${i ? "L" : "M"}${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`; }).join("");
    this.path(`${d}Z`, { color, fill: "yes", width: 1.5 });
  }

  /** The small square that marks a right angle at P, between two directions */
  corner([x, y], [ax, ay], [bx, by], color = "ink") {
    const k = 13;
    const unit = (dx, dy) => { const s = Math.hypot(dx * this.ux, dy * this.uy); return [(dx * this.ux * k) / s, (-dy * this.uy * k) / s]; };
    const [a, b] = [unit(ax, ay), unit(bx, by)];
    const [cx, cy] = [this.px(x), this.py(y)];
    this.path(`M${cx + a[0]} ${cy + a[1]}l${b[0]} ${b[1]}l${-a[0]} ${-a[1]}`, { color, width: 2 });
  }

  /** A label. `at` says which side of the point it sits on: n, s, e, w, ne, nw, se, sw or c */
  tag([x, y], text, { at = "ne", color = "ink", gap = 9, cls = "" } = {}) {
    const el = document.createElement("span");
    el.className = `tag t-${color} ${cls}`;
    el.innerHTML = t(text);
    this.tags.append(el);
    const [w, h] = [el.offsetWidth, el.offsetHeight];
    const diagonal = at.length === 2 ? 0.55 : 1;
    const left = at.includes("e") ? gap * diagonal : at.includes("w") ? -w - gap * diagonal : -w / 2;
    const top = at.includes("n") ? -h - gap * diagonal : at.includes("s") ? gap * diagonal : -h / 2;
    el.style.left = `${this.px(x) + left}px`;
    el.style.top = `${this.py(y) + top}px`;
  }

  /* ---------------------------------------------------- moving points */

  /**
   * A point to drag, or to move with the arrow keys.
   * at()          where it is now
   * move(x, y)    called with the new place, already rounded to `snap` and inside the graph
   * name          "A", for screen readers
   */
  handle({ at, move, name = "", color = "ink", snap = 1, axis, hidden = () => false }) {
    const g = svg("g", { class: `handle h-${color}`, tabindex: 0, role: "slider", "aria-label": `النقطة ${name}`, "aria-valuemin": this.x[0], "aria-valuemax": this.x[1] }, this.front);
    svg("circle", { r: 23, class: "h-hit" }, g);
    svg("circle", { r: 14, class: "h-ring" }, g);
    svg("circle", { r: 8, class: "h-dot" }, g);
    const h = { g, at, hidden };
    const go = (x, y) => {
      if (hidden()) return;
      const fit = (v, [lo, hi]) => Math.min(Math.max(Math.round(v / snap) * snap, Math.ceil(lo + 0.01)), Math.floor(hi - 0.01));
      const [ox, oy] = at();
      const nx = axis === "y" ? ox : fit(x, this.x);
      const ny = axis === "x" ? oy : fit(y, this.y);
      if (nx === ox && ny === oy) return;
      move(nx + 0, ny + 0);
      this.paint();
    };
    let off = null;
    g.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      const box = this.svg.getBoundingClientRect();
      const [x, y] = at();
      off = [e.clientX - box.left - this.px(x), e.clientY - box.top - this.py(y)];
      g.setPointerCapture(e.pointerId);
      g.classList.add("is-held");
      g.focus({ preventScroll: true });
      e.preventDefault();
    });
    g.addEventListener("pointermove", (e) => {
      if (!off) return;
      const box = this.svg.getBoundingClientRect();
      go(this.x[0] + (e.clientX - box.left - off[0]) / this.ux, this.y[1] - (e.clientY - box.top - off[1]) / this.uy);
    });
    const drop = () => { off = null; g.classList.remove("is-held"); };
    g.addEventListener("pointerup", drop);
    g.addEventListener("pointercancel", drop);
    // Safari doesn't always follow touch-action inside an SVG, and would scroll the page instead
    g.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
    g.addEventListener("keydown", (e) => {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!step) return;
      e.preventDefault();
      const [x, y] = at();
      go(x + step[0] * snap, y + step[1] * snap);
    });
    this.handles.push(h);
    if (this.width) this.place(h);
    return h;
  }

  place({ g, at, hidden }) {
    const [x, y] = at();
    g.setAttribute("transform", `translate(${this.px(x)} ${this.py(y)})`);
    g.style.display = hidden() ? "none" : "";
    g.setAttribute("aria-valuenow", x);
    g.setAttribute("aria-valuetext", `x = ${x}, y = ${y}`);
  }
}

/** The part of a line that is inside the graph, from left to right (or bottom to top) */
export const visible = (g, l) => {
  if (l.x) { const x = l.x.n / l.x.d; return [[x, g.y[0]], [x, g.y[1]]]; }
  const [m, c] = [l.m.n / l.m.d, l.c.n / l.c.d];
  if (!m) return [[g.x[0], c], [g.x[1], c]];
  const xs = [(g.y[0] - c) / m, (g.y[1] - c) / m].sort((a, b) => a - b);
  const [from, to] = [Math.max(g.x[0], xs[0]), Math.min(g.x[1], xs[1])];
  return from < to ? [[from, m * from + c], [to, m * to + c]] : null;
};
/** Draws a line from math.js and writes its name beside it, `along` of the way from its left end */
export const drawLine = (g, l, { name, along = 0.88, color = "ink", side, ...style } = {}) => {
  const ends = visible(g, l);
  if (!ends) return;
  const [a, b] = ends;
  g.through(a, b, { color, width: 3, ...style });
  if (!name) return;
  const at = [a[0] + (b[0] - a[0]) * along, a[1] + (b[1] - a[1]) * along];
  const m = l.x ? Infinity : l.m.n / l.m.d;
  g.tag(at, name, { color, at: side || (m === Infinity ? "e" : m === 0 ? "n" : m > 0 ? "se" : "ne"), gap: 11 });
};
