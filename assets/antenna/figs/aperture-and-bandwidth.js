import { animate, choose, drag, frame, mount, slider } from "../../ee/lib/ui.js";
import { canvas, label } from "../../ee/lib/draw.js";
import { plot } from "../../ee/lib/plot.js";
import { num, numTex, si, siTex } from "../../ee/lib/format.js";
import { polar } from "../lib/polar.js";
import { board, hz, listSlider, metresTex } from "../lib/kit.js";
import { C, bandwidth, dB, directivityOf, rad, response } from "../lib/model.js";

/* Power through a net, or voltage along a height */
const caught = (host) => {
  const f = frame(host, "scene", "is-single");
  const c = canvas(f.pane.scene, 600, 280, "A wave that falls on the effective area of an antenna");
  let [kind, S, A, E, H, t] = ["power", 1, 1, 10, 1, 0];
  const paint = () => {
    const x = Array.from({ length: 9 }, (_, i) => ((t * 60 + i * 44) % 396) + 10);
    if (kind === "power") {
      const a = Math.sqrt(A) * 52;
      c.draw("", `${x.map((v) => `<path class="sheet" opacity="${(0.2 + S * 0.35).toFixed(2)}" d="M${v} 30l24 -14v220l-24 14z"/>`).join("")}<path class="net" d="M${410 - a * 0.22} ${132 - a / 2 + 8}l${a * 0.44} ${-a * 0.26}v${a}l${-a * 0.44} ${a * 0.26}z"/>
        <path class="long-arrow tone-p" d="M440 132H520M511 125l10 7-10 7"/>${label(536, 122, si(S * A * 1e-3, "W"), { at: "start", cls: "tone-p strong" })}${label(536, 144, "received", { at: "start" })}${label(180, 268, `Wave with $S$ = ${num(S)} mW/m²`)}${label(410, 268, `$A_e$ = ${num(A)} m²`, { cls: "strong" })}`);
    } else {
      const h = H * 66;
      const k = Math.cos(t * 2.4);
      c.draw("", `${x.map((v) => { const e = Math.cos((v / 396) * 4 * Math.PI - t * 2.4) * E * 3.4; return `<path class="long-arrow tone-v" opacity="0.75" d="M${v} ${132 + e}V${132 - e}"/><path class="head tone-v" d="M${v} ${132 - e - 7 * Math.sign(e)}l-5 ${9 * Math.sign(e)}h10z"/>`; }).join("")}
        <path class="rod-wire" d="M430 ${132 - h / 2}V128M430 136V${132 + h / 2}"/><path class="size is-tone tone-q" d="M458 ${132 - h / 2}V${132 + h / 2}M452 ${132 - h / 2}h12M452 ${132 + h / 2}h12"/>${label(472, 132, `$h$ = ${num(H)} m`, { at: "start", cls: "tone-q strong" })}${label(430, 268, `$V$ = ${num(E * H)} mV`, { cls: "tone-v strong" })}<circle class="glow" cx="430" cy="132" r="${8 + Math.abs(k) * E * H * 0.25}" opacity="0.5"/>${label(180, 268, `Wave with $E$ = ${num(E)} mV/m`)}`);
    }
  };
  const update = () => {
    const power = kind === "power";
    [ss, sa].forEach((s) => s.hide(!power)); [se, sh].forEach((s) => s.hide(power));
    f.live(power ? `\\cp{P_{rec}} = \\cp{S}\\,A_e = ${numTex(S)}\\,\\mathrm{mW/m^2}\\times${numTex(A)}\\,\\mathrm{m^2} = \\cp{${siTex(S * A * 1e-3, "W")}}` : `\\cv{V} = h\\,\\cv{E} = ${numTex(H)}\\,\\mathrm{m}\\times${numTex(E)}\\,\\mathrm{mV/m} = \\cv{${numTex(E * H)}\\,\\mathrm{mV}}`);
    f.reach(power && S === 0.5 && A === 2, !power && E === 10 && H === 2);
    paint();
  };
  choose(f.controls, { name: "What you look at", value: kind, options: [["power", "Power and area"], ["volts", "Voltage and height"]], on: (x) => { kind = x; update(); } });
  const ss = slider(f.controls, { label: "Power density, $\\cp{S}$", name: "Power density", min: 0.1, max: 2, step: 0.1, value: S, tone: "p", show: (x) => `${num(x)} mW/m²`, on: (x) => { S = x; update(); } });
  const sa = slider(f.controls, { label: "Effective area, $A_e$", name: "Effective area", min: 0.2, max: 4, step: 0.2, value: A, tone: "q", show: (x) => `${num(x)} m²`, on: (x) => { A = x; update(); } });
  const se = slider(f.controls, { label: "Electric field, $\\cv{E}$", name: "Electric field", min: 1, max: 20, step: 1, value: E, tone: "v", show: (x) => `${x} mV/m`, on: (x) => { E = x; update(); } });
  const sh = slider(f.controls, { label: "Effective height, $h$", name: "Effective height", min: 0.2, max: 3, step: 0.1, value: H, tone: "q", show: (x) => `${num(x)} m`, on: (x) => { H = x; update(); } });
  update();
  animate(host, (dt) => { t += dt; paint(); });
};

const GHZ = [1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30].map((x) => x * 1e9);
const dish = (host) => {
  const f = frame(host, "front beam");
  const c = canvas(f.pane.front, 400, 320, "A dish from the front, with the part it really uses");
  const p = polar(f.pane.beam, { title: "The beam of the dish", h: 320, cy: 252, R: 190 });
  let [d, e, fr] = [2, 60, 2e9];
  let best = null;
  const update = () => {
    const lam = C / fr;
    const Ap = (Math.PI * d * d) / 4;
    const Ae = (Ap * e) / 100;
    const D = directivityOf(Ae, lam);
    const R = 28 * d;
    c.draw("", `<circle class="dish" cx="200" cy="145" r="${R}"/><circle class="net" cx="200" cy="145" r="${R * Math.sqrt(e / 100)}"/><path class="size is-tone tone-q" d="M${200 - R} ${160 + R}H${200 + R}M${200 - R} ${154 + R}v12M${200 + R} ${154 + R}v12"/>${label(200, 178 + R, `${num(d)} m`, { cls: "tone-q strong" })}
      ${label(200, 138, `$A_e$ = ${num(Ae)} m²`, { cls: "strong halo" })}${label(200, 158, `of ${num(Ap)} m²`, { cls: "halo" })}`);
    const half = Math.sqrt(40000 / D) / 2;
    const w = Math.log(0.5) / Math.log(Math.cos(rad(Math.min(half, 60))));
    p.draw({ bare: true, rings: [1], marks: [{ fn: (t) => (Math.cos(t) > 0 ? Math.cos(t) ** w : 0), from: -90, to: 90, tone: "p" }, { text: `about ${num(2 * half, 2)}° wide`, deg: 0, r: 1.06, tone: "p", cls: "strong" }] });
    f.live(`D = \\frac{4\\pi A_e}{\\cq{\\lambda}^2} = \\frac{12.57\\times${numTex(Ae)}\\,\\mathrm{m^2}}{(\\cq{${metresTex(lam)}})^2} = ${numTex(D)},\\quad ${numTex(dB(D))}\\,\\mathrm{dB}`);
    if (D > 1e4 && !best) best = [D, d];
    f.reach(D > 1e4, best && d < best[1] && D >= best[0] * 0.98);
  };
  slider(f.controls, { label: "Diameter of the dish", name: "Diameter", min: 0.5, max: 4, step: 0.1, value: d, tone: "q", show: (x) => `${num(x)} m`, on: (x) => { d = x; update(); } });
  slider(f.controls, { label: "Aperture efficiency, $\\varepsilon_{ap}$", name: "Aperture efficiency", min: 30, max: 90, step: 5, value: e, show: (x) => `${x}%`, on: (x) => { e = x; update(); } });
  listSlider(f.controls, { label: "Frequency, $f$", name: "Frequency", values: GHZ, value: fr, show: hz, on: (x) => { fr = x; update(); } });
  update();
};

const pola = (host) => {
  const f = frame(host, "scene graph");
  const c = canvas(f.pane.scene, 400, 320, "A receiving wire turned against the direction of the electric field");
  const p = plot(f.pane.graph, { h: 320, title: "Received power against the angle" });
  let [a, t] = [30, 0];
  const paint = () => {
    const k = Math.cos(t * 3);
    const r = rad(a);
    const [s, o] = [Math.sin(r), Math.cos(r)];
    const e = 104 * k;
    const g = 104 * k * o;
    c.draw(`<circle class="p-back" cx="200" cy="160" r="128"/>`, `<path class="rod-wire" d="M${200 - 112 * s} ${160 + 112 * o}L${200 + 112 * s} ${160 - 112 * o}"/><path class="long-arrow tone-v" d="M200 ${160 + e}V${160 - e}"/><path class="head tone-v" d="M200 ${160 - e - 9 * Math.sign(k)}l-6 ${11 * Math.sign(k)}h12z"/>
      <path class="energy" d="M200 160L${200 + g * s} ${160 - g * o}"/><path class="guide" d="M200 ${160 - e}L${200 + g * s} ${160 - g * o}"/>${label(190, 44, "$E$", { at: "end", cls: "tone-v strong halo" })}${label(200, 306, "Green is the part of $E$ along the wire")}<circle class="grab" cx="${200 + 112 * s}" cy="${160 - 112 * o}" r="15"/>`);
  };
  const update = () => {
    const P = Math.cos(rad(a)) ** 2;
    p.draw({ x: { lo: 0, hi: 180, name: "$ψ$ (°)", by: 45 }, y: { lo: 0, hi: 1, name: "$P / P_{max}$", by: 0.25 }, marks: [{ line: { fn: (x) => Math.cos(rad(x)) ** 2 }, tone: "p" }, { guide: [a, P], tone: "p" }, { point: [a, P], tone: "p", drag: true }] });
    f.live(`\\frac{\\cp{P}}{\\cp{P_{max}}} = \\cos^2\\psi = \\cos^2(${a}^\\circ) = ${P < 1e-9 ? 0 : numTex(P)}`);
    f.reach(a === 90, a === 45 || a === 135);
    paint();
  };
  const s = slider(f.controls, { label: "Turn the receiver, $\\psi$", name: "Angle between the wire and the field", min: 0, max: 180, step: 1, value: a, tone: "p", show: (x) => `${x}°`, on: (x) => { a = x; update(); } });
  const to = (x) => { a = Math.max(0, Math.min(180, Math.round(x))); s.set(a); update(); };
  drag(c.svg, (x, y) => to(((Math.atan2(x - 200, 160 - y) * 180) / Math.PI + 180) % 180));
  drag(p.svg, (x) => to(p.x(x)));
  update();
  animate(host, (dt) => { t += dt; paint(); });
};

const band = (host) => {
  const f = frame(host, "graph", "is-single");
  const p = plot(f.pane.graph, { w: 560, h: 320, title: "Power taken by the antenna against frequency" });
  let [f0, Q] = [5, 25];
  const update = () => {
    const bw = bandwidth(f0, Q);
    const [lo, hi] = [f0 - bw / 2, f0 + bw / 2];
    const span = 0.5;
    p.draw({ x: { lo: f0 - span, hi: f0 + span, name: "$f$ (MHz)", by: 0.1 }, y: { lo: 0, hi: 1.05, name: "$P / P_{max}$", by: 0.25 }, marks: [
      { area: { fn: (x) => response(x, f0, Q), from: lo, to: hi, n: 80 }, tone: "p" }, { line: { fn: (x) => response(x, f0, Q), n: 800 }, tone: "p" }, { hline: 0.5 }, { line: [[lo, 0.5], [hi, 0.5]], tone: "v", cls: "is-strong" }, { text: si(bw * 1e6, "Hz"), at: [hi, 0.5], dx: 12, dy: -12, anchor: "start", tone: "v", cls: "strong halo" }] });
    f.live(`BW = \\frac{f_r}{Q} = \\frac{${numTex(f0)}\\,\\mathrm{MHz}}{${numTex(Q)}} = \\cv{${siTex(bw * 1e6, "Hz")}}`);
    f.reach(f0 === 5 && Q === 100, reached10(bw));
  };
  let low = Infinity;
  const reached10 = (bw) => { low = Math.min(low, bw); return bw >= low * 9.99; };
  slider(f.controls, { label: "Centre frequency, $f_r$", name: "Centre frequency", min: 2, max: 10, step: 0.5, value: f0, show: (x) => `${x} MHz`, on: (x) => { f0 = x; update(); } });
  slider(f.controls, { label: "$Q$", name: "Q", min: 10, max: 200, step: 5, value: Q, show: String, on: (x) => { Q = x; update(); } });
  update();
};

const dishArt = (n, big, inner, extra = "") => `<circle class="dish" cx="200" cy="140" r="${big}"/>${n ? `<circle class="net" cx="200" cy="140" r="${inner}"/>` : ""}${extra}`;
const problem = (host) => board(host, {
  title: "An antenna with a directivity of 900", h: 280,
  art: (n) => `<path class="lobe tone-p is-strong" d="M130 140C200 118 330 116 360 140C330 164 200 162 130 140Z"/><path class="dish" d="M112 70Q160 140 112 210"/>${label(250, 104, "$D$ = 900", { cls: "tone-p strong" })}${n >= 1 ? label(250, 186, "λ = 0.3 m", { cls: "tone-q strong" }) : ""}${n >= 3 ? label(100, 140, "6.45 m²", { at: "end", cls: "strong" }) : ""}`,
  rows: [["D", "900", 0], ["f", "1\\,\\mathrm{GHz}", 0], ["\\lambda", "0.3\\,\\mathrm{m}", 1], ["A_e", "D\\lambda^2 / 4\\pi", 2], ["A_e", "6.45\\,\\mathrm{m^2}", 3]],
});
const problem2 = (host) => board(host, {
  title: "A dish of 100 square metres that uses 60", h: 280,
  art: (n) => dishArt(1, 110, 110 * Math.sqrt(0.6), `${label(200, 132, "$A_e$ = 60 m²", { cls: "strong halo" })}${label(200, 268, `$A_p$ = 100 m²${n ? ", 60% used" : ""}`, { cls: "strong" })}`),
  rows: [["A_p", "100\\,\\mathrm{m^2}", 0], ["A_e", "60\\,\\mathrm{m^2}", 0], ["\\varepsilon_{ap}", "0.6", 1]],
});
const problem3 = (host) => board(host, {
  title: "A resonance curve at 5 megahertz", h: 280,
  art: (n) => { const y = (x) => 230 - 180 * response(5 + (x - 200) / 1200, 5, 100); const pts = Array.from({ length: 181 }, (_, i) => `${20 + i * 2} ${y(20 + i * 2).toFixed(1)}`); return `<path class="axis" d="M20 230H380"/><path class="trace tone-p" d="M${pts.join("L")}"/>${label(200, 252, "5 MHz", { cls: "strong" })}${n >= 1 ? `<path class="trace tone-v is-strong" d="M170 140H230"/>${label(242, 140, "50 kHz", { at: "start", cls: "tone-v strong" })}` : ""}${n >= 2 ? `<path class="guide" d="M170 140V230M230 140V230"/>${label(160, 212, "4.975", { at: "end" })}${label(240, 212, "5.025", { at: "start" })}` : ""}`; },
  rows: [["f_r", "5\\,\\mathrm{MHz}", 0], ["Q", "100", 0], ["BW", "50\\,\\mathrm{kHz}", 1], ["\\text{band}", "4.975\\text{ to }5.025\\,\\mathrm{MHz}", 2]],
});

if (typeof document !== "undefined") mount({ catch: caught, dish, polar: pola, band, problem, problem2, problem3 });
