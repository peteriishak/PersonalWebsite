import { animate, choose, drag, frame, mount, slider } from "../lib/ui.js";
import { arrow, canvas, charge, gap, label, minus, plus, resistor, vsource, wire } from "../lib/draw.js";
import { plot } from "../lib/plot.js";
import { num, numTex, si, siTex } from "../lib/format.js";

/* Ohm's law: a source, a resistor and the line that describes it */
export const ohm = (host) => {
  const f = frame(host, "circuit line");
  const c = canvas(f.pane.circuit, 400, 300, "A voltage source across a resistor");
  const p = plot(f.pane.line, { title: "Current against voltage, a straight line through the origin" });
  const loop = "M90 150V50H310V250H90Z";
  const q = charge(c.flow, loop, { cls: "tone-i" });
  let [v, k] = [12, 4];
  const update = () => {
    const i = v / k;
    c.draw(`${wire(loop)}${gap(310, 150, 90)}<circle class="gap-fill" cx="90" cy="150" r="18"/>`, `${vsource(90, 150)}${label(60, 150, si(v, "V"), { at: "end", cls: "tone-v strong" })}
      ${resistor(310, 150, 90)}${label(292, 150, `$R$ = ${num(k)} kΩ`, { at: "end", cls: "strong" })}${plus(338, 112)}${minus(338, 188)}${label(338, 150, "$v$", { cls: "tone-v" })}
      ${v ? arrow(204, 50, 0) : ""}${label(200, 26, `$i$ = ${si(i / 1000, "A")}`, { cls: "tone-i strong" })}`);
    p.draw({ x: { lo: 0, hi: 24, name: "$v$ (V)", by: 4 }, y: { lo: 0, hi: 12, name: "$i$ (mA)", by: 2 }, marks: [
      ...[2, 4, 8].map((r) => ({ line: [[0, 0], [24, 24 / r]], cls: "is-faint" })), ...[[2, 21.5], [4, 22.4], [8, 22.4]].map(([r, x]) => ({ text: `${r} kΩ`, at: [x, x / r], dy: r === 2 ? 26 : 13, cls: "faint" })),
      { line: [[0, 0], [24, 24 / k]], tone: "i" }, { guide: [v, i], tone: "i" }, { point: [v, i], tone: "i", drag: true }] });
    f.live(`\\ci{i} = \\frac{\\cv{v}}{R} = \\frac{\\cv{${numTex(v)}\\,\\mathrm{V}}}{${numTex(k)}\\,\\mathrm{k}\\Omega} = \\ci{${siTex(i / 1000, "A")}}`);
    q.speed = i * 22;
    f.reach(v === 18 && Math.abs(i - 3) < 1e-9, Math.abs(i - 6) < 1e-9 && k > 3);
  };
  const sv = slider(f.controls, { label: "Voltage, $\\cv{v}$", name: "Voltage", min: 0, max: 24, step: 0.5, value: v, tone: "v", show: (x) => si(x, "V"), on: (x) => { v = x; update(); } });
  slider(f.controls, { label: "Resistance, $R$", name: "Resistance", min: 2, max: 12, step: 0.5, value: k, show: (x) => `${num(x)} kΩ`, on: (x) => { k = x; update(); } });
  drag(p.svg, (x) => { v = Math.min(24, Math.max(0, Math.round(p.x(x) * 2) / 2)); sv.set(v); update(); });
  update();
  animate(host, (dt) => q.step(dt));
};

/* R = rho l / A. Resistivities from table 2.1 of Alexander & Sadiku. */
export const RHO = { silver: 1.64e-8, copper: 1.72e-8, gold: 2.45e-8, aluminium: 2.8e-8, carbon: 4e-5 };
const shape = (host) => {
  const f = frame(host, "wire", "is-single");
  const c = canvas(f.pane.wire, 460, 220, "A round wire with its length and cross-section");
  let [m, l, a] = ["copper", 20, 1.5];
  const update = () => {
    const R = (RHO[m] * l) / (a * 1e-6);
    const [r, w] = [9 + 13 * Math.sqrt(a), 60 + 2.9 * l];
    const [x0, x1, y] = [230 - w / 2, 230 + w / 2, 96];
    const rx = r * 0.36;
    c.draw("", `<path class="rod is-${m}" d="M${x0} ${y - r}H${x1}A${rx} ${r} 0 0 1 ${x1} ${y + r}H${x0}A${rx} ${r} 0 0 1 ${x0} ${y - r}Z"/><ellipse class="rod-end is-${m}" cx="${x0}" cy="${y}" rx="${rx}" ry="${r}"/>${label(x0 - rx - 8, y, "$A$", { at: "end" })}
      <path class="size" d="M${x0} 176H${x1}M${x0} 170v12M${x1} 170v12"/>${label(230, 196, `$ℓ$ = ${num(l)} m`)}`);
    f.live(`R = \\rho\\,\\frac{\\ell}{A} = \\frac{(${(RHO[m] * 10 ** (m === "carbon" ? 5 : 8)).toFixed(2)}\\times10^{${m === "carbon" ? -5 : -8}}\\,\\Omega\\,\\mathrm{m})(${numTex(l)}\\,\\mathrm{m})}{${numTex(a)}\\times10^{-6}\\,\\mathrm{m}^2} = ${siTex(R, "Ω")}`);
    f.reach(m === "copper" && l === 50 && R < 0.2);
  };
  choose(f.controls, { name: "Material", value: m, options: [["silver", "Silver"], ["copper", "Copper"], ["gold", "Gold"], ["aluminium", "Aluminium"], ["carbon", "Carbon"]], on: (x) => { m = x; update(); } });
  slider(f.controls, { label: "Length, $\\ell$", name: "Length", min: 1, max: 100, step: 1, value: l, show: (x) => si(x, "m"), on: (x) => { l = x; update(); } });
  slider(f.controls, { label: "Area, $A$", name: "Cross-section area", min: 0.5, max: 10, step: 0.5, value: a, show: (x) => `${num(x)} mm²`, on: (x) => { a = x; update(); } });
  update();
};

/* Different things, different curves. s runs from -1 to 1 along the curve and gives [volts, milliamps]. */
const VT = 0.0259;
const IS = 1e-11; // mA
export const CURVES = {
  resistor: (s) => [6 * s, 50 * s],
  short: (s) => [0, 50 * s],
  open: (s) => [6 * s, 0],
  lamp: (s) => [6 * s, Math.sign(s) * 50 * Math.abs(s) ** 0.55],
  diode: (s) => (s <= 0 ? [6 * s, IS * (Math.exp(Math.max(-50, (6 * s) / VT)) - 1)] : [VT * Math.log((50 * s) / IS + 1), 50 * s]),
};
const SAYS = {
  resistor: "A straight line through zero. The ratio $v/i$ is the same everywhere, and that ratio is $R$.",
  short: "A **short circuit** is $R = 0$. The voltage is zero whatever the current is. A piece of ideal wire.",
  open: "An **open circuit** is $R \\to \\infty$. The current is zero whatever the voltage is. A cut wire.",
  lamp: "The filament heats up and resists more, so the curve bends. The ratio $v/i$ depends on where you are. (A typical curve, not one exact lamp.)",
  diode: "Almost nothing until about 0.7 V, then a lot. One way only. It has no single $R$ at all. (Ideal silicon diode model.)",
};
const curves = (host) => {
  const f = frame(host, "curve", "is-single");
  const p = plot(f.pane.curve, { w: 460, h: 310, title: "Current against voltage for the chosen element" });
  let [kind, s] = ["resistor", 0.6];
  const update = () => {
    const [v, i] = CURVES[kind](s);
    const line = Array.from({ length: 201 }, (_, k) => CURVES[kind](k / 100 - 1));
    p.draw({ x: { lo: -6.5, hi: 6.5, name: "$v$ (V)", by: 2 }, y: { lo: -55, hi: 55, name: "$i$ (mA)", by: 10 }, marks: [
      ...(["resistor", "lamp"].includes(kind) && s ? [{ line: [[0, 0], [v, i]], cls: "is-dash" }] : []), { line, tone: "i" }, { guide: [v, i], tone: "i" }, { point: [v, i], tone: "i", drag: true }] });
    const off = Math.abs(i) < 1e-6;
    const ratio = kind === "short" ? "0" : off ? "\\infty" : numTex((v / i) * 1000);
    f.live(s === 0 ? "\\cv{v} = 0,\\quad \\ci{i} = 0" : `\\cv{v} = ${numTex(v)}\\,\\mathrm{V},\\quad \\ci{i} = ${off ? "0" : siTex(i / 1000, "A")},\\quad \\frac{\\cv{v}}{\\ci{i}} = ${ratio}${ratio === "\\infty" ? "" : "\\,\\Omega"}`);
    f.say(SAYS[kind]);
    f.reach(kind === "lamp" && s > 0 && v / i > 0.11);
  };
  choose(f.controls, { name: "Element", value: kind, options: [["resistor", "Resistor"], ["short", "Short circuit"], ["open", "Open circuit"], ["lamp", "Lamp"], ["diode", "Diode"]], on: (x) => { kind = x; update(); } });
  const along = slider(f.controls, { label: "Move along the curve", name: "Position on the curve", min: -1, max: 1, step: 0.02, value: s, tone: "i", show: (x) => { const [v] = CURVES[kind](x); return `${num(v, 2)} V`; }, on: (x) => { s = x; update(); } });
  drag(p.svg, (x, y) => {
    const byCurrent = kind === "short" || (kind === "diode" && p.x(x) > 0);
    s = Math.min(1, Math.max(-1, Math.round((byCurrent ? p.y(y) / 50 : p.x(x) / 6) * 50) / 50));
    along.set(s); update();
  });
  update();
};

/* Power in a resistor, and what a quarter-watt part can take */
const heat = (host) => {
  const f = frame(host, "part parabola");
  const c = canvas(f.pane.part, 400, 300, "A quarter-watt resistor warming up");
  const p = plot(f.pane.parabola, { title: "Power against voltage, a parabola" });
  const q = charge(c.flow, "M20 150H380", { cls: "tone-i" });
  let [v, R] = [6, 400];
  const update = () => {
    const w = (v * v) / R;
    const hot = w > 0.2501;
    c.draw(wire("M20 150H380"), `<g style="--heat:${Math.min(1, w / 0.6).toFixed(2)}" class="${hot ? "is-hot" : ""}"><path class="resistor-body is-warm" d="M112 150c0-30 14-38 30-38s18 8 34 8h48c16 0 18-8 34-8s30 8 30 38-14 38-30 38-18-8-34-8h-48c-16 0-18 8-34 8s-30-8-30-38z"/></g>
      ${label(200, 150, `${num(R)} Ω`, { cls: "strong" })}${plus(92, 118)}${minus(308, 118)}${label(200, 90, `$v$ = ${si(v, "V")}`, { cls: "tone-v" })}${v ? arrow(60, 150, 0) : ""}${label(60, 176, `$i$ = ${si(v / R, "A")}`, { cls: "tone-i" })}
      ${label(200, 226, hot ? "Too hot for a ¼ W part" : "Within ¼ W", { cls: hot ? "strong is-bad" : "" })}`);
    p.draw({ x: { lo: 0, hi: 20, name: "$v$ (V)", by: 4 }, y: { lo: 0, hi: 0.6, name: "$p$ (W)", by: 0.1 }, marks: [
      { hline: 0.25 }, { text: "¼ W limit", at: [2.6, 0.25], dy: -12 }, { line: { fn: (x) => (x * x) / R }, tone: "p" }, { guide: [v, w], tone: "p" }, { point: [v, Math.min(w, 0.6)], tone: "p", drag: true }] });
    f.live(`\\cp{p} = \\cv{v}\\,\\ci{i} = \\ci{i}^2R = \\frac{\\cv{v}^2}{R} = \\frac{(${numTex(v)}\\,\\mathrm{V})^2}{${numTex(R)}\\,\\Omega} = \\cp{${siTex(w, "W")}}`);
    f.reach(R === 400 && w <= 0.2501 && w > 0.24);
    q.speed = (v / R) * 1800;
  };
  const sv = slider(f.controls, { label: "Voltage, $\\cv{v}$", name: "Voltage", min: 0, max: 20, step: 0.5, value: v, tone: "v", show: (x) => si(x, "V"), on: (x) => { v = x; update(); } });
  slider(f.controls, { label: "Resistance, $R$", name: "Resistance", min: 100, max: 1000, step: 50, value: R, show: (x) => `${num(x, 4)} Ω`, on: (x) => { R = x; update(); } });
  drag(p.svg, (x) => { v = Math.min(20, Math.max(0, Math.round(p.x(x) * 2) / 2)); sv.set(v); update(); });
  update();
  animate(host, (dt) => q.step(dt));
};

/* Worked problem: 10 V and 4 mA */
const problem = (host) => {
  const f = frame(host, "circuit line");
  const c = canvas(f.pane.circuit, 400, 300, "A 10 volt source with 4 milliamps through a resistor");
  const p = plot(f.pane.line, { title: "The line of the resistor with the working point" });
  const loop = "M90 150V50H310V250H90Z";
  const step = (n) => {
    const twice = n >= 4;
    const [v, i, w] = twice ? [20, 8, 160] : [10, 4, 40];
    c.draw(`${wire(loop)}${gap(310, 150, 90)}<circle class="gap-fill" cx="90" cy="150" r="18"/>`, `${vsource(90, 150)}${label(60, 150, si(v, "V"), { at: "end", cls: "tone-v strong" })}${resistor(310, 150, 90, n === 1 || n === 2 ? "is-on" : "")}
      ${label(290, n >= 2 ? 138 : 150, n >= 1 ? "$R$ = 2.5 kΩ" : "$R$ = ?", { at: "end", cls: "strong" })}${n >= 2 ? label(290, 162, "$G$ = 0.4 mS", { at: "end", cls: "strong" }) : ""}
      ${arrow(204, 50, 0)}${label(200, 26, `$i$ = ${i} mA`, { cls: "tone-i strong" })}${n >= 3 ? label(200, 276, `$p$ = ${w} mW`, { cls: "tone-p strong" }) : ""}`);
    p.draw({ x: { lo: 0, hi: 24, name: "$v$ (V)", by: 4 }, y: { lo: 0, hi: 10, name: "$i$ (mA)", by: 2 }, marks: [
      ...(n >= 1 ? [{ line: [[0, 0], [24, 9.6]], tone: "i" }] : []), ...(n >= 3 ? [{ rect: [0, 0, v, i], tone: "p" }, ...(twice ? [{ rect: [0, 0, 10, 4], tone: "p" }] : [])] : []),
      { guide: [v, i], tone: "i" }, ...(twice ? [{ point: [10, 4], tone: "i" }] : []), { point: [v, i], tone: "i" }] });
  };
  step(0);
  return { step };
};

if (typeof document !== "undefined") mount({ ohm, shape, curves, heat, problem });
