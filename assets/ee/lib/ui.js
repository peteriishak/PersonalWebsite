// The frame around a figure: panes for drawings, a line of live maths, controls, and small goals to reach.

import { renderTex, richText } from "./format.js";

export const el = (tag, cls = "", html = "") => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html) node.innerHTML = html;
  return node;
};
export const rich = (s) => richText(globalThis.katex, s);
export const calm = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)") || { matches: true };

/**
 * frame(host, "circuit graph") gives { pane: { circuit, graph }, live(tex...), say(text), controls, goals(tests) }
 * Panes sit side by side when there is room.
 */
export const frame = (host, names, cls = "") => {
  const stage = host.querySelector(".fig-stage");
  stage.innerHTML = "";
  stage.className = `fig-stage is-ready ${cls}`;
  const panes = el("div", "panes");
  const pane = {};
  for (const n of names.split(" ")) { pane[n] = el("div", `pane pane-${n}`); panes.append(pane[n]); }
  const liveBox = el("div", "live");
  liveBox.hidden = true;
  const sayBox = el("p", "say");
  sayBox.hidden = true;
  const controls = el("div", "controls");
  stage.append(panes, liveBox, sayBox, controls);
  let shown = "";
  const items = [...host.querySelectorAll(".goals li")];
  return {
    pane, controls,
    live(...lines) {
      const next = lines.join("\n");
      if (next === shown) return;
      shown = next;
      liveBox.hidden = false;
      liveBox.innerHTML = lines.map((t) => `<div>${renderTex(globalThis.katex, t)}</div>`).join("");
      // On a phone a long line gets a little smaller before it has to scroll.
      liveBox.style.fontSize = "";
      const fit = (liveBox.clientWidth - 20) / Math.max(1, liveBox.scrollWidth - 20);
      if (fit < 1) liveBox.style.fontSize = `${Math.max(0.78, fit) * 100}%`;
    },
    say(s) { const h = rich(s); sayBox.hidden = false; if (sayBox.innerHTML !== h) sayBox.innerHTML = h; },
    /** One test per goal in the page. A goal that was reached stays ticked. */
    reach(...tests) {
      tests.forEach((ok, i) => {
        if (!ok || !items[i] || items[i].classList.contains("is-done")) return;
        items[i].classList.add("is-done");
        items[i].querySelector(".goal-state").textContent = "Done";
      });
    },
  };
};

/** A slider for one quantity. `tone` is v, i, p or q. `show` turns the value into text. */
export const slider = (box, { label, name, min, max, step, value, tone = "", show, on }) => {
  const row = el("label", `slider ${tone ? `tone-${tone}` : ""}`);
  const input = document.createElement("input");
  Object.assign(input, { type: "range", min, max, step, value });
  input.setAttribute("aria-label", name);
  const out = el("output");
  row.append(el("span", "slider-name", rich(label)), input, out);
  box.append(row);
  const paint = () => {
    const x = Number(input.value);
    row.style.setProperty("--at", `${(100 * (x - min)) / (max - min)}%`);
    const s = show ? show(x) : String(x);
    out.textContent = s;
    input.setAttribute("aria-valuetext", s);
  };
  input.addEventListener("input", () => { paint(); on(Number(input.value)); });
  paint();
  return { row, set(x) { input.value = x; paint(); }, get: () => Number(input.value), hide(h) { row.hidden = h; } };
};

/** A row of choices where one is always on: options is [[value, text], ...] */
export const choose = (box, { name, options, value, on }) => {
  const group = el("div", "choose");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", name);
  const buttons = options.map(([v, text]) => {
    const b = el("button", "", rich(text));
    b.type = "button";
    b.addEventListener("click", () => { set(v); on(v); });
    group.append(b);
    return [v, b];
  });
  const set = (v) => buttons.forEach(([k, b]) => b.setAttribute("aria-pressed", String(k === v)));
  set(value);
  box.append(group);
  return { set, group };
};

export const button = (box, text, on) => {
  const b = el("button", "press", rich(text));
  b.type = "button";
  b.addEventListener("click", on);
  box.append(b);
  return b;
};

/** Calls step(seconds) on every frame while the figure is on screen. Stands still when the reader asked for less motion. */
export const animate = (host, step, { always = false } = {}) => {
  let seen = false;
  let last = 0;
  let id = 0;
  const tick = (now) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    step(dt);
    id = requestAnimationFrame(tick);
  };
  const sync = () => {
    cancelAnimationFrame(id);
    last = 0;
    if (seen && !document.hidden && (always || !calm.matches)) id = requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { rootMargin: "80px" }).observe(host);
  document.addEventListener("visibilitychange", sync);
  calm.addEventListener("change", sync);
};

/** Moves a point with the pointer: to(x, y) gets coordinates of the drawing's viewBox */
export const drag = (svg, to) => {
  const move = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    to(p.x, p.y, e.type === "pointerdown");
  };
  svg.classList.add("can-drag");
  svg.addEventListener("pointerdown", (e) => { svg.setPointerCapture(e.pointerId); move(e); });
  svg.addEventListener("pointermove", (e) => { if (svg.hasPointerCapture(e.pointerId)) move(e); });
};

/** Starts the figures of a lesson: { name: (host) => handle } */
export const mount = (figures) => {
  const run = () => {
    for (const host of document.querySelectorAll("[data-fig]")) {
      const make = figures[host.dataset.fig];
      if (!make) throw new Error(`No figure called ${host.dataset.fig}`);
      host.handle = make(host);
      host.dispatchEvent(new CustomEvent("ready", { bubbles: true }));
    }
  };
  // KaTeX is a deferred script in front of this module, so it is there. Its fonts change the size of labels, so wait for them briefly.
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))]).then(run);
};
