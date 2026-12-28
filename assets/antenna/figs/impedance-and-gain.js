import { animate, choose, frame, mount, slider } from "../../ee/lib/ui.js";
import { canvas, charge, gap, label, resistor, wire } from "../../ee/lib/draw.js";
import { plot } from "../../ee/lib/plot.js";
import { num, numTex, si, siTex } from "../../ee/lib/format.js";
import { polar } from "../lib/polar.js";
import { board, tower } from "../lib/kit.js";
import { cosine, dB, deg, efficiency } from "../lib/model.js";

/* Voltage and current at the terminals, for an R and an X */
const zin = (host) => {
  const f = frame(host, "scene waves");
  const c = canvas(f.pane.scene, 400, 300, "Voltage and current at the terminals of an antenna");
  const p = plot(f.pane.waves, { title: "Voltage and current over one and a half periods" });
  let [R, X] = [73, 40];
  const V = 100;
  const update = () => {
    const Z = Math.hypot(R, X);
    const ang = Math.atan2(X, R);
    const I = V / Z;
    c.draw(`${wire("M70 110H270M70 190H270")}`, `<path class="rod-wire" d="M270 110V30M270 190V270"/><circle class="terminal" cx="70" cy="110" r="4"/><circle class="terminal" cx="70" cy="190" r="4"/>
      <path class="long-arrow tone-i" d="M120 92H168M160 86l9 6-9 6"/>${label(144, 72, "$I_{in}$", { cls: "tone-i strong" })}<path class="long-arrow tone-v" d="M70 176V126M64 134l6 -9 6 9"/>${label(56, 150, "$V_{in}$", { at: "end", cls: "tone-v strong" })}
      ${label(256, 140, `${num(R)} Ω`, { at: "end", cls: "strong" })}${label(256, 162, X ? `${X > 0 ? "+" : "−"} j${num(Math.abs(X))} Ω` : "no reactance", { at: "end", cls: "strong" })}${label(290, 60, "Antenna", { at: "start" })}`);
    const w = 2 * Math.PI;
    p.draw({ x: { lo: 0, hi: 1.5, name: "Time (periods)", by: 0.25 }, y: { lo: -1.2, hi: 1.2, name: "$V$ and $I$, to scale", by: 0.5 }, marks: [{ line: { fn: (t) => Math.sin(w * t) }, tone: "v" }, { line: { fn: (t) => 0.8 * Math.sin(w * t - ang) }, tone: "i" }] });
    f.live(`Z_{in} = \\frac{\\cv{V_{in}}}{\\ci{I_{in}}} = ${R} ${X < 0 ? "-" : "+"} j${Math.abs(X)}\\,\\Omega,\\qquad |Z_{in}| = ${numTex(Z)}\\,\\Omega,\\quad \\text{angle} = ${numTex(deg(ang))}^\\circ`);
    f.say(X === 0 ? "**In step.** The antenna is a pure resistor. This is called resonance, and it's what you aim for." : X > 0 ? `The current reaches its peak **after** the voltage. The antenna acts like a coil, and ${num(I)} A flows for 100 V.` : `The current reaches its peak **before** the voltage. The antenna acts like a capacitor, and ${num(I)} A flows for 100 V.`);
    f.reach(X === 0, Math.abs(deg(ang) - 45) < 2.5);
  };
  slider(f.controls, { label: "Resistance, $R_{in}$", name: "Input resistance", min: 10, max: 150, step: 1, value: R, show: (x) => `${x} Ω`, on: (x) => { R = x; update(); } });
  slider(f.controls, { label: "Reactance, $X_{in}$", name: "Input reactance", min: -150, max: 150, step: 5, value: X, show: (x) => `${num(x)} Ω`, on: (x) => { X = x; update(); } });
  update();
};

const rr = (host) => {
  const f = frame(host, "real same");
  const a = canvas(f.pane.real, 400, 290, "An antenna sending out waves");
  const b = canvas(f.pane.same, 400, 290, "A resistor that takes the same power");
  const qa = [charge(a.flow, "M20 125H150V30", { cls: "tone-i" }), charge(a.flow, "M150 250V155H20", { cls: "tone-i" })];
  const qb = charge(b.flow, "M40 110V60H290V220H40V160", { cls: "tone-i" });
  let [I, R, t] = [1, 73, 0];
  const waves = () => Array.from({ length: 5 }, (_, i) => { const r = ((t * 46 + i * 34) % 170) + 14; const y = r * 0.72; return `<path class="wavefront" opacity="${(Math.max(0, 1 - r / 184) * Math.min(1, 0.25 + I / 3)).toFixed(2)}" d="M${160 + r * 0.55} ${140 - y}Q${160 + r * 1.35} 140 ${160 + r * 0.55} ${140 + y}"/>`; }).join("");
  const paint = () => { a.draw(`<path class="rod-wire is-soft" d="M20 125H150V30M20 155H150V250"/>`, `${waves()}${label(70, 100, `$I$ = ${num(I)} A`, { cls: "tone-i strong" })}${label(200, 276, "The antenna radiates", { cls: "strong" })}`); };
  const update = () => {
    const P = I * I * R;
    b.draw(`${wire("M40 110V60H290V220H40V160")}${gap(290, 140, 90)}`, `<circle class="terminal" cx="40" cy="110" r="4"/><circle class="terminal" cx="40" cy="160" r="4"/>${resistor(290, 140, 90)}${label(272, 140, `$R_r$ = ${num(R)} Ω`, { at: "end", cls: "strong" })}${label(312, 140, si(P, "W"), { at: "start", cls: "tone-p strong" })}${label(150, 38, `$I$ = ${num(I)} A`, { cls: "tone-i strong" })}${label(200, 276, "This resistor takes the same power", { cls: "strong" })}`);
    f.live(`\\cp{P_r} = \\ci{I}^2R_r = (\\ci{${numTex(I)}\\,\\mathrm{A}})^2\\times${numTex(R)}\\,\\Omega = \\cp{${siTex(P, "W", 4)}}`);
    [...qa, qb].forEach((q) => { q.speed = 26 * I; });
    f.reach(R === 73 && Math.abs(P - 292) < 0.5);
    paint();
  };
  slider(f.controls, { label: "Current, $\\ci{I}$ (rms)", name: "Current", min: 0.5, max: 5, step: 0.1, value: I, tone: "i", show: (x) => `${num(x)} A`, on: (x) => { I = x; update(); } });
  slider(f.controls, { label: "Radiation resistance, $R_r$", name: "Radiation resistance", min: 1, max: 100, step: 1, value: R, show: (x) => `${x} Ω`, on: (x) => { R = x; update(); } });
  update();
  animate(host, (dt) => { t += dt; paint(); [...qa, qb].forEach((q) => q.step(dt)); });
};

/* The lecture's equivalent circuit, and the power that divides in it */
const split = (host) => {
  const f = frame(host, "circuit flow");
  const c = canvas(f.pane.circuit, 400, 320, "Equivalent circuit of an antenna with loss and radiation resistances");
  const g = canvas(f.pane.flow, 400, 320, "Input power splitting into radiated power and heat");
  const q = charge(c.flow, "M20 130H260V20M260 300V190H20", { cls: "tone-i" });
  let [r, d, I] = [40, 20, 1];
  let good = false;
  let from = null;
  const update = () => {
    const e = efficiency(r, d);
    c.draw(`${wire("M20 130H260V20M20 190H260V300")}${gap(130, 130, 0)}${gap(130, 190, 0)}${gap(260, 72, 90)}${gap(260, 248, 90)}`, `${resistor(130, 130)}${resistor(130, 190)}${resistor(260, 72, 90)}${resistor(260, 248, 90)}
      ${label(130, 104, `$R_d$ / 2 = ${num(d / 2)} Ω`, { cls: "tone-v strong" })}${label(130, 216, `$R_d$ / 2 = ${num(d / 2)} Ω`, { cls: "tone-v strong" })}${label(282, 72, `$R_r$ / 2 = ${num(r / 2)} Ω`, { at: "start", cls: "tone-p strong" })}${label(282, 248, `$R_r$ / 2 = ${num(r / 2)} Ω`, { at: "start", cls: "tone-p strong" })}${label(40, 160, `${num(I)} A`, { cls: "tone-i strong" })}`);
    const H = 170;
    const u = H * e;
    const v = H - u;
    g.draw("", `<path class="slab tone-soft" d="M20 70H120V${70 + H}H20Z"/><path class="slab" d="M120 70C200 70 200 50 290 50V${50 + u}C200 ${50 + u} 200 ${70 + u} 120 ${70 + u}Z"/><path class="slab tone-v" d="M120 ${70 + u}C200 ${70 + u} 200 ${100 + u} 290 ${100 + u}V${100 + H}C200 ${100 + H} 200 ${70 + H} 120 ${70 + H}Z"/>
      ${label(70, 146, "Input", { cls: "strong" })}${label(70, 168, si(I * I * (r + d), "W"), { cls: "strong" })}${label(302, 50 + u / 2 - 10, "Radiated", { at: "start", cls: "tone-p strong" })}${label(302, 50 + u / 2 + 11, si(I * I * r, "W"), { at: "start", cls: "tone-p" })}${label(302, 100 + u + v / 2 - 6, "Heat", { at: "start", cls: "tone-v strong" })}${label(302, 100 + u + v / 2 + 15, si(I * I * d, "W"), { at: "start", cls: "tone-v" })}`);
    f.live(`\\eta = \\frac{\\cp{R_r}}{\\cp{R_r} + \\cv{R_d}} = \\frac{\\cp{${numTex(r)}}}{\\cp{${numTex(r)}} + \\cv{${numTex(d)}}} = ${numTex(e)} = ${numTex(e * 100)}\\,\\%`);
    q.speed = I * 34;
    if (e > 0.95 && !good) { good = true; from = I; }
    f.reach(good, from !== null && I !== from);
  };
  slider(f.controls, { label: "Radiation resistance, $\\cp{R_r}$", name: "Radiation resistance", min: 1, max: 100, step: 1, value: r, tone: "p", show: (x) => `${x} Ω`, on: (x) => { r = x; update(); } });
  slider(f.controls, { label: "Dissipated resistance, $\\cv{R_d}$", name: "Dissipated resistance", min: 0, max: 40, step: 0.5, value: d, tone: "v", show: (x) => `${x} Ω`, on: (x) => { d = x; update(); } });
  slider(f.controls, { label: "Current, $\\ci{I}$", name: "Current", min: 0.5, max: 3, step: 0.1, value: I, tone: "i", show: (x) => `${num(x)} A`, on: (x) => { I = x; update(); } });
  update();
  animate(host, (dt) => q.step(dt));
};

const LOSS = {
  metal: ["Conductor", "**Antenna conductor loss.** The metal has a resistance, so the current warms it. Copper and gold lose less than steel.", "radiator", [[260, 150]]],
  dielectric: ["Dielectric", "**Dielectric loss.** The field shakes the molecules of the insulating material, and that makes heat.", "insulator", [[138, 84], [382, 84]]],
  ground: ["Antenna and ground", "**Antenna and ground loss.** The field reaches the soil under the antenna and drives currents in it.", "ground", [[200, 256], [320, 256]]],
  leak: ["Insulation leakage", "**Insulation leakage loss.** Wet or dirty insulators let a little current creep across to the tower.", "insulator", [[112, 78], [408, 78]]],
  earth: ["Earth connection", "**Earth connection loss.** The joint between the wire and the earth has a resistance of its own.", "", [[260, 250]]],
};
const losses = (host) => {
  const f = frame(host, "scene", "is-single");
  const c = canvas(f.pane.scene, 520, 280, "The five losses, shown on an antenna between two towers");
  const seen = new Set();
  let on = "metal";
  const update = () => {
    seen.add(on);
    const [name, say, part, spots] = LOSS[on];
    c.draw("", `${tower(part)}${spots.map(([x, y]) => `<circle class="heat" cx="${x}" cy="${y}" r="24"/><circle class="heat is-core" cx="${x}" cy="${y}" r="9"/>`).join("")}${label(260, 24, `${name} loss`, { cls: "tone-v strong" })}`);
    f.say(say);
    f.reach(seen.size === 5);
  };
  choose(f.controls, { name: "Loss", value: on, options: Object.entries(LOSS).map(([k, [name]]) => [k, name]), on: (x) => { on = x; update(); } });
  update();
};

const gain = (host) => {
  const f = frame(host, "round table");
  const p = polar(f.pane.round, { title: "Your antenna against an isotropic reference with the same input power" });
  const c = canvas(f.pane.table, 400, 340, "Directive gain and power gain as bars");
  let [n, e] = [4, 80];
  const update = () => {
    const D = 2 * (n + 1);
    const G = (e / 100) * D;
    const top = Math.max(D, 4);
    p.draw({ max: top, bare: true, rings: [1], marks: [{ fn: (t) => D * cosine(n)(t), cls: "is-dash" }, { fn: (t) => G * cosine(n)(t), tone: "p", cls: "is-strong" }, { fn: () => 1, cls: "is-ref" }, { text: "reference", deg: 180, r: 1 / top + 0.13 }] });
    const w = (v) => (300 * v) / 42;
    c.draw("", `${[["Reference antenna", 1, "tone-soft"], ["Directive gain, $G_D$", D, "tone-soft"], ["Power gain, $G_P$", G, ""]].map(([name, v, tone], i) => `${label(40, 50 + i * 92, name, { at: "start", cls: i === 2 ? "tone-p strong" : "strong" })}<rect class="slab ${tone}" x="40" y="${64 + i * 92}" width="${Math.max(2, w(v))}" height="22" rx="4"/>${label(48 + w(v), 75 + i * 92, num(v), { at: "start", cls: "strong halo" })}`).join("")}`);
    f.live(`G_P = \\eta\\,G_D = ${numTex(e / 100)}\\times${D} = \\cp{${numTex(G)}},\\qquad 10\\log(${numTex(G)}) = ${numTex(dB(G))}\\,\\mathrm{dB}`);
    f.reach(e === 50 && Math.abs(G - 10) < 0.01);
  };
  slider(f.controls, { label: "Directive gain, $G_D$", name: "Directive gain", min: 0, max: 19, step: 1, value: n, show: (x) => String(2 * (x + 1)), on: (x) => { n = x; update(); } });
  slider(f.controls, { label: "Efficiency, $\\eta$", name: "Efficiency", min: 5, max: 100, step: 5, value: e, tone: "p", show: (x) => `${x}%`, on: (x) => { e = x; update(); } });
  update();
};

const problem = (host) => board(host, {
  title: "Radiation resistance and dissipated resistance in series",
  art: (n) => `${wire("M40 90H330V210H40")}${gap(130, 90, 0)}${gap(330, 150, 90)}${resistor(130, 90, 0, n === 1 ? "is-on" : "")}${resistor(330, 150, 90, n === 1 ? "is-on" : "")}<circle class="terminal" cx="40" cy="90" r="4"/><circle class="terminal" cx="40" cy="210" r="4"/>
    ${label(130, 62, "$R_d$ = 2 Ω", { cls: "tone-v strong" })}${label(310, 150, "$R_r$ = 73 Ω", { at: "end", cls: "tone-p strong" })}${n >= 1 ? label(56, 150, "75 Ω", { at: "start", cls: "strong" }) : ""}${n >= 2 ? label(200, 252, `97.3% radiated${n >= 3 ? ", so the gain is 9.73" : ""}`, { cls: "strong" }) : ""}`,
  rows: [["R_r", "73\\,\\Omega", 0], ["R_d", "2\\,\\Omega", 0], ["D", "10", 0], ["R_{in}", "75\\,\\Omega", 1], ["\\eta", "0.973", 2], ["G_P", "9.73", 3]],
});

if (typeof document !== "undefined") mount({ zin, rr, split, losses, gain, problem });
