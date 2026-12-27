import { animate, button, calm, choose, drag, frame, mount, slider } from "../lib/ui.js";
import { arrow, box, canvas, charge, dot, label, minus, plus, vsource, wire } from "../lib/draw.js";
import { plot } from "../lib/plot.js";
import { num, numTex, si, siTex } from "../lib/format.js";

/* Two points on a scale of potential. Voltage is the step between them. */
const potential = (host) => {
  const f = frame(host, "scale", "is-single");
  const c = canvas(f.pane.scale, 420, 320, "Two points at different potentials");
  let [va, vb, q, way, ride] = [9, 2, 1, "ab", 0.35];
  const [LO, HI] = [-6, 12];
  const Y = (v) => 286 - ((v - LO) / (HI - LO)) * 250;
  const update = () => {
    const [hi, lo] = way === "ab" ? [va, vb] : [vb, va];
    const [xh, xl] = way === "ab" ? [150, 330] : [330, 150];
    let s = `<path class="axis" d="M52 28V290"/>${label(12, 12, "Potential (V)", { at: "start", cls: "axis-name" })}`;
    for (let v = LO; v <= HI; v += 3) s += `<path class="grid" d="M52 ${Y(v)}H408"/>${label(44, Y(v), num(v), { at: "end", cls: "tick" })}`;
    s += `<path class="axis" d="M52 ${Y(0)}H408"/>`;
    const k = calm.matches ? 1 : Math.min(1, ride / 0.7);
    const e = k * k * (3 - 2 * k);
    const [bx, by] = [xl + (xh - xl) * e, Y(lo) + (Y(hi) - Y(lo)) * e];
    const shelf = (x, v, n) => `<path class="shelf" d="M${x - 52} ${Y(v)}h104"/>${label(x, Y(v) + 18, `$${n}$, ${si(v, "V")}`, { cls: "strong" })}`;
    c.draw(s, `${shelf(150, va, "a")}${shelf(330, vb, "b")}
      <path class="span tone-v" d="M240 ${Y(vb)}V${Y(va)}M234 ${Y(vb)}h12M234 ${Y(va)}h12"/>${label(254, (Y(va) + Y(vb)) / 2, `$v_{${way}}$ = ${si(hi - lo, "V")}`, { at: "start", cls: "halo tone-v strong" })}
      <circle class="proton" cx="${bx}" cy="${by - 14}" r="12"/><path class="proton-sign" d="M${bx - 5} ${by - 14}h10M${bx} ${by - 19}v10"/>`);
    const v = hi - lo;
    f.live(`\\cv{v_{${way}}} = \\cv{v_${way[0]}} - \\cv{v_${way[1]}} = ${numTex(hi)} - ${lo < 0 ? `(${numTex(lo)})` : numTex(lo)} = \\cv{${numTex(v)}\\,\\mathrm{V}}`, `\\cp{w} = \\cq{q}\\,\\cv{v_{${way}}} = ${numTex(q)}\\,\\mathrm{C}\\times ${v < 0 ? `(${numTex(v)}\\,\\mathrm{V})` : `${numTex(v)}\\,\\mathrm{V}`} = \\cp{${numTex(v * q)}\\,\\mathrm{J}}`);
    f.say(v > 0 ? `Lifting ${num(q)} C from $${way[1]}$ to $${way[0]}$ takes ${num(v * q)} J.` : v < 0 ? `The charge goes downhill from $${way[1]}$ to $${way[0]}$, so it gives back ${num(-v * q)} J.` : "Both points are at the same potential. Moving charge between them takes no energy.");
    f.reach(way === "ab" && v === -5, q === 3 && v * q === 24);
  };
  const sa = slider(f.controls, { label: "Potential of $a$", name: "Potential of a", min: LO, max: HI, step: 1, value: va, tone: "v", show: (v) => si(v, "V"), on: (v) => { va = v; update(); } });
  const sb = slider(f.controls, { label: "Potential of $b$", name: "Potential of b", min: LO, max: HI, step: 1, value: vb, tone: "v", show: (v) => si(v, "V"), on: (v) => { vb = v; update(); } });
  slider(f.controls, { label: "Charge, $\\cq{q}$", name: "Charge", min: 1, max: 5, step: 1, value: q, tone: "q", show: (v) => si(v, "C"), on: (v) => { q = v; update(); } });
  button(f.controls, "Swap the two leads", () => { way = way === "ab" ? "ba" : "ab"; update(); });
  let held = "a";
  drag(c.svg, (x, y, first) => {
    if (first) held = x < 240 ? "a" : "b";
    const v = Math.min(HI, Math.max(LO, Math.round(LO + ((286 - y) / 250) * (HI - LO))));
    if (held === "a") { va = v; sa.set(v); } else { vb = v; sb.set(v); }
    update();
  });
  update();
  animate(host, (dt) => { ride = (ride + dt / 2.6) % 1; update(); });
};

/* p = vi as an area */
const power = (host) => {
  const f = frame(host, "circuit area");
  const c = canvas(f.pane.circuit, 400, 300, "A source feeding an element");
  const p = plot(f.pane.area, { title: "Voltage times current drawn as an area" });
  const loop = "M80 150V50H320V250H80Z";
  const q = charge(c.flow, loop, { cls: "tone-i" });
  let [v, i] = [6, 1];
  const found = new Set();
  const update = () => {
    const w = v * i;
    c.draw(`${wire(loop)}<circle class="gap-fill" cx="80" cy="150" r="18"/>`, `${vsource(80, 150)}${label(50, 150, si(v, "V"), { at: "end", cls: "tone-v" })}
      <g style="--heat:${Math.min(1, w / 36).toFixed(2)}">${box(320, 150, 52, 76, "is-warm")}</g>${label(320, 150, si(w, "W"), { cls: "strong" })}
      ${plus(362, 122)}${minus(362, 178)}${label(362, 150, "$v$", { cls: "tone-v" })}${i ? arrow(206, 50, 0) : ""}${label(206, 28, `$i$ = ${si(i, "A")}`, { cls: "tone-i" })}`);
    p.draw({ x: { lo: 0, hi: 12, name: "$v$ (V)", by: 2 }, y: { lo: 0, hi: 3, name: "$i$ (A)", by: 0.5 }, marks: [
      { rect: [0, 0, v, i], tone: "p" }, { line: { fn: (x) => 12 / x, from: 3.9, to: 12 }, cls: "is-dash" }, { text: "12 W", at: [11.2, 12 / 11.2], dy: -13 },
      { guide: [v, i] }, { point: [v, i], tone: "p", drag: true }, ...(w > 5 ? [{ text: si(w, "W"), at: [v / 2, i / 2], cls: "strong" }] : [])] });
    f.live(`\\cp{p} = \\cv{v}\\,\\ci{i} = \\cv{${numTex(v)}\\,\\mathrm{V}}\\times\\ci{${siTex(i, "A")}} = \\cp{${numTex(w)}\\,\\mathrm{W}}`);
    f.say(w === 0 ? "One of them is zero, so no energy is handed over." : `Every second ${num(i)} C goes through, and each coulomb hands over ${num(v)} J. That makes ${num(w)} J per second.`);
    q.speed = i * 45;
    if (Math.abs(w - 12) < 1e-9) found.add(v);
    f.reach(found.size > 1);
  };
  const sv = slider(f.controls, { label: "Voltage, $\\cv{v}$", name: "Voltage", min: 0, max: 12, step: 0.5, value: v, tone: "v", show: (x) => si(x, "V"), on: (x) => { v = x; update(); } });
  const sc = slider(f.controls, { label: "Current, $\\ci{i}$", name: "Current", min: 0, max: 3, step: 0.25, value: i, tone: "i", show: (x) => si(x, "A"), on: (x) => { i = x; update(); } });
  drag(p.svg, (x, y) => {
    v = Math.min(12, Math.max(0, Math.round(p.x(x) * 2) / 2));
    i = Math.min(3, Math.max(0, Math.round(p.y(y) * 4) / 4));
    sv.set(v); sc.set(i); update();
  });
  update();
  animate(host, (dt) => q.step(dt));
};

/* The passive sign convention */
export const absorbed = (v, i, plusTop, down) => (plusTop === down ? v * i : -v * i);
const signs = (host) => {
  const f = frame(host, "element", "is-single");
  const c = canvas(f.pane.element, 420, 290, "An element with its voltage polarity and current direction");
  const flow = charge(c.flow, "M210 16V274", { cls: "tone-i" });
  let [top, down, v, i] = [true, true, 4, 3];
  const update = () => {
    const p = absorbed(v, i, top, down);
    const takes = p > 0;
    const sign = top ? [plus(258, 96), minus(258, 194)] : [minus(258, 96), plus(258, 194)];
    // the energy arrow points at the element when it absorbs and away from it when it supplies
    const energy = takes ? "M30 145h92m-14 -11l14 11l-14 11" : "M122 145h-92m14 -11l-14 11l14 11";
    c.draw(wire("M210 16V274"), `<g style="--heat:${takes ? 0.55 : 0}">${box(210, 145, 74, 104, "is-warm")}</g>${sign.join("")}${label(258, 145, `$v$ = ${si(v, "V")}`, { at: "start", cls: "tone-v" })}
      ${arrow(210, down ? 52 : 40, down ? 90 : -90)}${label(228, 40, `$i$ = ${si(i, "A")}`, { at: "start", cls: "tone-i" })}
      <path class="energy" d="${energy}"/>${label(76, 118, "Energy", { cls: "tone-p" })}${label(210, 145, takes ? "absorbs" : "supplies", { cls: "strong" })}${label(76, 172, si(Math.abs(p), "W"), { cls: "strong tone-p" })}`);
    f.live(`\\cp{p} = ${takes ? "+" : "-"}\\cv{v}\\,\\ci{i} = ${takes ? "" : "-"}(${numTex(v)}\\,\\mathrm{V})(${numTex(i)}\\,\\mathrm{A}) = \\cp{${numTex(p)}\\,\\mathrm{W}}`);
    f.say(takes ? "The current enters at the **+** mark, so the element **absorbs** power, as a resistor does." : "The current enters at the **\u2212** mark, so the element **supplies** power, as a battery does.");
    flow.speed = (down ? 1 : -1) * i * 16;
    f.reach(p === -12, !top && !down);
  };
  choose(f.controls, { name: "Polarity of the voltage", value: true, options: [[true, "$+$ on top"], [false, "$+$ at the bottom"]], on: (x) => { top = x; update(); } });
  choose(f.controls, { name: "Direction of the current", value: true, options: [[true, "Current down"], [false, "Current up"]], on: (x) => { down = x; update(); } });
  slider(f.controls, { label: "Voltage, $\\cv{v}$", name: "Voltage", min: 1, max: 12, step: 1, value: v, tone: "v", show: (x) => si(x, "V"), on: (x) => { v = x; update(); } });
  slider(f.controls, { label: "Current, $\\ci{i}$", name: "Current", min: 1, max: 6, step: 1, value: i, tone: "i", show: (x) => si(x, "A"), on: (x) => { i = x; update(); } });
  update();
  animate(host, (dt) => flow.step(dt));
};

/* Energy is the area under the power */
const energy = (host) => {
  const f = frame(host, "area", "is-single");
  const g = plot(f.pane.area, { w: 480, h: 280, left: 58, title: "Power against time with the energy as the area" });
  let [p, h] = [60, 8];
  const update = () => {
    const kwh = (p * h) / 1000;
    const hi = [25, 125, 600, 2500].find((x) => x >= p * 1.15);
    g.draw({ x: { lo: 0, hi: 24, name: "$t$ (h)", by: 4 }, y: { lo: 0, hi, name: "$p$ (W)" }, marks: [{ rect: [0, 0, h, p], tone: "p" }, { line: [[0, p], [h, p], [h, 0]], tone: "p" }, ...(h >= 5 && p / hi > 0.2 ? [{ text: `${num(kwh)} kWh`, at: [h / 2, p / 2], cls: "strong" }] : [])] });
    f.live(`\\cp{w} = \\cp{p}\\,t = ${numTex(p, 4)}\\,\\mathrm{W}\\times ${numTex(h)}\\,\\mathrm{h} = \\cp{${numTex(kwh)}\\,\\mathrm{kWh}} = ${siTex(p * h * 3600, "J")}`);
    f.reach(Math.abs(kwh - 1) < 1e-9);
  };
  let sp;
  choose(f.controls, { name: "Device", value: 60, options: [[10, "LED lamp"], [60, "Laptop"], [2000, "Kettle"]], on: (x) => { p = x; sp.set(x); update(); } });
  sp = slider(f.controls, { label: "Power, $\\cp{p}$", name: "Power", min: 10, max: 2000, step: 10, value: p, tone: "p", show: (x) => `${num(x, 4)} W`, on: (x) => { p = x; update(); } });
  slider(f.controls, { label: "Time on, $t$", name: "Hours", min: 0, max: 24, step: 0.5, value: h, show: (x) => `${num(x)} h`, on: (x) => { h = x; update(); } });
  update();
};

/* Worked problem: four elements whose powers add up to zero. k = +1 when the current enters at + */
export const FOUR = [{ v: 24, i: 3, k: -1 }, { v: 10, i: 3, k: 1 }, { v: 14, i: 4, k: 1 }, { v: 14, i: 1, k: -1 }];
const problem = (host) => {
  const f = frame(host, "circuit", "is-single");
  const c = canvas(f.pane.circuit, 440, 290, "Four elements: 24 volts, 10 volts, and two of 14 volts in parallel");
  const net = "M60 60H380V240H60ZM270 60V240";
  const spots = [[60, 150, 44, 64], [160, 60, 70, 40], [270, 150, 44, 64], [380, 150, 44, 64]];
  const step = (n) => {
    const on = n >= 1 && n <= 4 ? n - 1 : -1;
    const boxes = spots.map(([x, y, w, h], k) => box(x, y, w, h, k === on ? "is-on" : "") + label(x, y, `$p_${k + 1}$`, { cls: "strong" })).join("");
    const power = FOUR.map((e, k) => (n > k ? label(...[[60, 262], [160, 100], [270, 262], [380, 262]][k], si(e.k * e.v * e.i, "W"), { cls: "strong tone-p" }) : "")).join("");
    c.draw(wire(net), `${boxes}${dot(270, 60)}${dot(270, 240)}${power}
      ${plus(28, 124)}${minus(28, 176)}${label(28, 150, "24 V", { cls: "tone-v" })}${arrow(60, 90, -90)}${label(74, 90, "3 A", { at: "start", cls: "tone-i" })}
      ${plus(114, 38)}${minus(206, 38)}${label(160, 24, "10 V", { cls: "tone-v" })}
      ${plus(236, 124)}${minus(236, 176)}${label(236, 150, "14 V", { cls: "tone-v" })}${arrow(270, 92, 90)}${label(284, 92, "4 A", { at: "start", cls: "tone-i" })}
      ${plus(346, 124)}${minus(346, 176)}${label(344, 150, "14 V", { cls: "tone-v" })}${arrow(380, 90, -90)}${label(394, 90, "1 A", { at: "start", cls: "tone-i" })}`);
  };
  step(0);
  return { step };
};

if (typeof document !== "undefined") mount({ potential, power, signs, energy, problem });
