import { calm, animate, button, choose, drag, frame, mount, slider } from "../lib/ui.js";
import { canvas, charge, label } from "../lib/draw.js";
import { plot } from "../lib/plot.js";
import { num, numTex, si, siTex } from "../lib/format.js";

const E = 1.602e-19;
const PROTONS = 10;
const many = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;

/* A body with ten protons. Only the electrons can move. */
const balance = (host) => {
  const f = frame(host, "body", "is-single");
  const c = canvas(f.pane.body, 420, 250, "A body with protons and electrons");
  let n = 10;
  const spots = Array.from({ length: 16 }, (_, i) => (i < 10 ? [74 + (i % 5) * 68, i < 5 ? 78 : 146] : [40 + (i - 10) * 68, 112]));
  const update = () => {
    const net = PROTONS - n;
    let s = "";
    spots.slice(0, 10).forEach(([x, y]) => { s += `<circle class="proton" cx="${x - 14}" cy="${y}" r="12"/><path class="proton-sign" d="M${x - 19} ${y}h10M${x - 14} ${y - 5}v10"/>`; });
    spots.slice(0, n).forEach(([x, y], i) => { const ex = i < 10 ? x + 13 : x; s += `<circle class="electron" cx="${ex}" cy="${y}" r="9"/><path class="electron-sign" d="M${ex - 4} ${y}h8"/>`; });
    const X = (k) => 210 + k * 28;
    let axis = `<path class="axis" d="M${X(-6)} 218H${X(6)}"/>`;
    for (let k = -6; k <= 6; k += 1) axis += `<path class="axis" d="M${X(k)} 214v8"/>${k % 2 ? "" : label(X(k), 234, k === 0 ? "0" : `${num(k)}$e$`, { cls: "tick" })}`;
    c.draw(`<rect class="solid" x="12" y="40" width="396" height="144" rx="22"/>`, `${label(210, 18, net === 0 ? "Neutral" : net > 0 ? `${many(net, "electron")} missing` : `${many(-net, "extra electron")}`, { cls: "strong" })}${s}${axis}<path class="marker tone-q" d="M${X(net)} 212l-7 -12h14z"/>`);
    f.live(`\\cq{q} = (N_p - N_e)\\,e = (${PROTONS} - ${n})(1.602\\times10^{-19}\\,\\mathrm{C}) = \\cq{${net === 0 ? "0" : `${net > 0 ? "+" : ""}${(net * E * 1e19).toFixed(3)}\\times10^{-19}`}\\,\\mathrm{C}}`);
    f.reach(net === -3);
  };
  slider(f.controls, { label: "Electrons, $N_e$", name: "Number of electrons", min: 4, max: 16, step: 1, value: n, tone: "q", on: (v) => { n = v; update(); } });
  update();
};

/* A gate across a wire that counts the charge. One dot is half a coulomb. */
const gate = (host) => {
  const f = frame(host, "wire count");
  const DOT = 0.5;
  const c = canvas(f.pane.wire, 400, 300, "Charge moving through a wire past a gate");
  const p = plot(f.pane.count, { title: "Charge that has passed the gate against time" });
  const flows = { plus: charge(c.flow, "M20 150H380", { space: 40, r: 11, cls: "tone-q", sign: "+" }), minus: charge(c.flow, "M20 150H380", { space: 40, r: 9, cls: "is-electron", sign: "-" }) };
  let [I, kind, t, q] = [1, "plus", 0, 0];
  let trace = [[0, 0]];
  const WINDOW = 10;
  const paint = () => {
    const pts = calm.matches ? [[0, 0], [WINDOW, I * WINDOW]] : [...trace, [t, q]];
    const end = calm.matches ? WINDOW : t;
    const now = calm.matches ? I * WINDOW : q;
    const lo = Math.max(0, end - WINDOW);
    const seen = pts.filter(([a]) => a >= lo - 1);
    const top = Math.max(5, ...seen.map((s) => s[1])) * 1.1;
    const low = Math.min(0, ...seen.map((s) => s[1])) * 1.1;
    p.draw({ x: { lo, hi: lo + WINDOW, name: "$t$ (s)", by: 2 }, y: { lo: low, hi: top, name: "$q$ (C)" }, marks: [{ line: pts, tone: "q" }, { point: [end, now], tone: "q" }] });
    c.draw(`<rect class="tube" x="20" y="126" width="360" height="48"/>`, `<path class="gate" d="M200 96V204"/>${label(200, 80, "Gate")}<rect class="meter" x="138" y="218" width="124" height="38" rx="8"/>${label(200, 238, `$q$ = ${num(Math.round(now * 10) / 10)} C`, { cls: "strong" })}
      ${I === 0 ? "" : `<path class="long-arrow tone-i" d="M${I > 0 ? 150 : 250} 40h${I > 0 ? 100 : -100}m${I > 0 ? "-9 -6l9 6l-9 6" : "9 -6l-9 6l9 6"}"/>`}${label(200, 20, `$i$ = ${num(I)} A`, { cls: "strong tone-i" })}`);
  };
  const live = () => {
    f.live(`\\ci{i} = \\frac{\\Delta \\cq{q}}{\\Delta t} = \\frac{${numTex(I)}\\,\\mathrm{C}}{1\\,\\mathrm{s}} = \\ci{${numTex(I)}\\,\\mathrm{A}}`);
    f.say(I === 0 ? "Nothing moves, so the graph is flat." : kind === "plus" ? "One dot is 0.5 C. The current points the way the positive charge moves." : `The electrons go ${I > 0 ? "left" : "right"}, the current still points ${I > 0 ? "right" : "left"}. The meter counts the same.`);
    flows.plus.show(kind === "plus");
    flows.minus.show(kind === "minus");
    flows.plus.speed = (I / DOT) * flows.plus.space;
    flows.minus.speed = -(I / DOT) * flows.minus.space;
    f.reach(I === 2, I < 0);
  };
  choose(f.controls, { name: "What moves", value: kind, options: [["plus", "Positive charge"], ["minus", "Electrons"]], on: (v) => { kind = v; live(); paint(); } });
  slider(f.controls, { label: "Current, $\\ci{i}$", name: "Current", min: -3, max: 3, step: 0.5, value: I, tone: "i", show: (v) => si(v, "A"), on: (v) => { trace.push([t, q]); I = v; live(); paint(); } });
  button(f.controls, "Start again", () => { t = 0; q = 0; trace = [[0, 0]]; paint(); });
  live();
  paint();
  animate(host, (dt) => {
    t += dt;
    q += I * dt;
    if (trace.length > 60) trace = trace.slice(-50);
    flows.plus.step(dt);
    flows.minus.step(dt);
    paint();
  });
};

/* The current is the slope of the charge */
const TAU = 2 * Math.PI;
export const SHAPES = {
  steady: { q: (t) => 3 * t, i: () => 3, y: [0, 7], yi: [0, 4], tex: ["3t", "3"] },
  settling: { q: (t) => 10 * (1 - Math.exp(-2 * t)), i: (t) => 20 * Math.exp(-2 * t), y: [0, 12], yi: [0, 22], tex: ["10\\left(1-e^{-2t}\\right)", "20e^{-2t}"] },
  alternating: { q: (t) => 2 * Math.sin(TAU * t), i: (t) => 2 * TAU * Math.cos(TAU * t), y: [-2.6, 2.6], yi: [-15, 15], tex: ["2\\sin 2\\pi t", "4\\pi\\cos 2\\pi t"] },
};
const slope = (host) => {
  const f = frame(host, "charge current");
  const a = plot(f.pane.charge, { title: "Charge against time, with its tangent" });
  const b = plot(f.pane.current, { title: "Current against time" });
  let [kind, t] = ["settling", 0.3];
  const update = () => {
    const s = SHAPES[kind];
    const [q, i] = [s.q(t), s.i(t)];
    const x = { lo: 0, hi: 2, name: "$t$ (s)", by: 0.5 };
    const reach = 0.28;
    a.draw({ x, y: { lo: s.y[0], hi: s.y[1], name: "$q$ (mC)" }, marks: [{ line: { fn: s.q }, tone: "q" }, { line: [[t - reach, q - i * reach], [t + reach, q + i * reach]], cls: "tangent tone-i" }, { point: [t, q], tone: "q", drag: true }] });
    b.draw({ x, y: { lo: s.yi[0], hi: s.yi[1], name: "$i$ (mA)" }, marks: [{ line: { fn: s.i }, tone: "i" }, { guide: [t, i], tone: "i" }, { point: [t, i], tone: "i" }] });
    f.live(`\\cq{q} = ${s.tex[0]}\\ \\mathrm{mC}`, `\\ci{i} = \\frac{d\\cq{q}}{dt} = ${s.tex[1]}\\ \\mathrm{mA}`, `\\text{at } t = ${t.toFixed(2)}\\,\\mathrm{s}:\\quad \\ci{i} = \\ci{${numTex(Math.abs(i) < 0.005 ? 0 : i)}\\,\\mathrm{mA}}`);
    f.say(kind === "alternating" ? "The current changes sign, so this is **alternating current (ac)**." : `The current never changes direction, so this is **direct current (dc)**${kind === "settling" ? ", even though its size changes" : ""}.`);
    f.reach(kind === "alternating" && Math.abs(i) < 0.4);
  };
  choose(f.controls, { name: "Shape of the charge", value: kind, options: [["steady", "Steady"], ["settling", "Settling"], ["alternating", "Alternating"]], on: (v) => { kind = v; update(); } });
  const time = slider(f.controls, { label: "Time, $t$", name: "Time", min: 0, max: 2, step: 0.01, value: t, show: (v) => `${v.toFixed(2)} s`, on: (v) => { t = v; update(); } });
  drag(a.svg, (px) => { t = Math.min(2, Math.max(0, Math.round(a.x(px) * 100) / 100)); time.set(t); update(); });
  update();
};

/* The charge is the area under the current */
export const PULSE = [[0, 0], [1, 4], [3, 4], [5, -2], [6, -2]];
const pulse = (t) => { const k = Math.max(1, PULSE.findIndex(([x]) => x >= t)); const [[x0, y0], [x1, y1]] = [PULSE[k - 1], PULSE[k]]; return y0 + ((y1 - y0) * (t - x0)) / (x1 - x0); };
export const area = (from, to) => {
  const xs = [from, ...PULSE.map(([x]) => x).filter((x) => x > from && x < to), to];
  return xs.slice(1).reduce((s, x, i) => s + ((pulse(xs[i]) + pulse(x)) / 2) * (x - xs[i]), 0);
};
const areaFig = (host) => {
  const f = frame(host, "current", "is-single");
  const p = plot(f.pane.current, { w: 480, h: 300, title: "Current against time with the area between two moments" });
  let [t1, t2] = [0.5, 2.5];
  const inside = () => [[t1, pulse(t1)], ...PULSE.filter(([x]) => x > t1 && x < t2), [t2, pulse(t2)]];
  const update = () => {
    const Q = area(t1, t2);
    p.draw({ x: { lo: 0, hi: 6, name: "$t$ (s)", by: 1 }, y: { lo: -3, hi: 5, name: "$i$ (mA)", by: 1 }, marks: [
      { area: inside(), tone: "q" }, { line: PULSE, tone: "i" }, { vline: t1, tone: "q" }, { vline: t2, tone: "q" },
      { point: [t1, pulse(t1)], tone: "q", drag: true }, { point: [t2, pulse(t2)], tone: "q", drag: true },
      { text: "$t_1$", at: [t1, 5], dy: -8 }, { text: "$t_2$", at: [t2, 5], dy: -8 }] });
    f.live(`\\cq{Q} = \\int_{t_1}^{t_2} \\ci{i}\\,dt = \\int_{${t1.toFixed(1)}}^{${t2.toFixed(1)}} \\ci{i}\\,dt = \\cq{${numTex(Math.abs(Q) < 0.005 ? 0 : Q)}\\,\\mathrm{mC}}`);
    f.say("Area above the axis is charge going in. Area below it is charge coming back.");
    f.reach(Math.abs(Q) < 0.06 && t2 - t1 >= 1);
  };
  const s1 = slider(f.controls, { label: "From $t_1$", name: "Start time", min: 0, max: 6, step: 0.1, value: t1, tone: "q", show: (v) => `${v.toFixed(1)} s`, on: (v) => { t1 = Math.min(v, t2); s1.set(t1); update(); } });
  const s2 = slider(f.controls, { label: "To $t_2$", name: "End time", min: 0, max: 6, step: 0.1, value: t2, tone: "q", show: (v) => `${v.toFixed(1)} s`, on: (v) => { t2 = Math.max(v, t1); s2.set(t2); update(); } });
  let held = 1;
  drag(p.svg, (px, _, first) => {
    const x = Math.min(6, Math.max(0, Math.round(p.x(px) * 10) / 10));
    if (first) held = Math.abs(x - t1) < Math.abs(x - t2) || (t1 === t2 && x < t1) ? 1 : 2;
    if (held === 1) { t1 = Math.min(x, t2); s1.set(t1); } else { t2 = Math.max(x, t1); s2.set(t2); }
    update();
  });
  update();
};

/* Worked problem: read the current off a charge graph */
export const GIVEN = [[0, 0], [2, 80], [4, 80], [7, 20]];
const problem = (host) => {
  const f = frame(host, "charge current");
  const a = plot(f.pane.charge, { title: "Charge against time: up to 80 microcoulombs, flat, then down to 20" });
  const b = plot(f.pane.current, { title: "The current worked out so far" });
  const slopes = GIVEN.slice(1).map(([x, y], k) => (y - GIVEN[k][1]) / (x - GIVEN[k][0]));
  const step = (n) => {
    const x = { lo: 0, hi: 8, name: "$t$ (ms)", by: 1 };
    const on = n >= 1 && n <= 3 ? n - 1 : -1;
    a.draw({ x, y: { lo: 0, hi: 100, name: "$q$ (µC)", by: 20 }, marks: [{ line: GIVEN, tone: "q" }, ...(on >= 0 ? [{ line: GIVEN.slice(on, on + 2), tone: "q", cls: "is-strong" }] : []), ...GIVEN.map((g) => ({ point: g, tone: "q" }))] });
    const known = slopes.slice(0, Math.min(3, n));
    b.draw({ x, y: { lo: -30, hi: 50, name: "$i$ (mA)", by: 10 }, marks: known.flatMap((s, k) => [
      ...(n >= 4 ? [{ rect: [GIVEN[k][0], 0, GIVEN[k + 1][0], s], tone: "q" }] : []),
      { line: [[GIVEN[k][0], s], [GIVEN[k + 1][0], s]], tone: "i", cls: k === on ? "is-strong" : "" },
      { text: si(s / 1000, "A"), at: [(GIVEN[k][0] + GIVEN[k + 1][0]) / 2, s], dy: s < 0 ? 14 : -13 }]) });
  };
  step(0);
  return { step };
};

if (typeof document !== "undefined") mount({ balance, gate, slope, area: areaFig, problem });
