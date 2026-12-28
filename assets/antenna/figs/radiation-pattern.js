import { button, calm, choose, drag, frame, mount, slider } from "../../ee/lib/ui.js";
import { canvas, label } from "../../ee/lib/draw.js";
import { plot } from "../../ee/lib/plot.js";
import { num, numTex } from "../../ee/lib/format.js";
import { polar } from "../lib/polar.js";
import { solid } from "../lib/solid.js";
import { board } from "../lib/kit.js";
import { beam, dB, deg, firstNull, halfPower, rad, short } from "../lib/model.js";

const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
const level = (p) => Math.max(-30, dB(Math.max(p, 1e-9)));

/* Walk around an antenna that points somewhere you don't know */
const HIDDEN = 50;
const unknown = (d) => beam(1.6)(rad(wrap(d - HIDDEN)));
const measure = (host) => {
  const f = frame(host, "round flat");
  const p = polar(f.pane.round, { title: "The measured pattern, drawn round the antenna" });
  const g = plot(f.pane.flat, { h: 340, title: "The same measurements against angle" });
  const got = new Set();
  let at = -120;
  const mark = (to) => { const step = Math.sign(wrap(to - at)) * 5; for (let k = at, n = 0; n < 72; n += 1) { got.add(wrap(k)); if (wrap(k) === wrap(to)) break; k += step; } at = wrap(to); };
  const update = () => {
    const list = [...got].sort((a, b) => a - b);
    const dots = list.map((d) => { const [x, y] = p.at(d, unknown(d) * 132); return `<circle class="sample" cx="${x}" cy="${y}" r="3"/>`; }).join("");
    const [x, y] = p.at(at, 150);
    p.draw({ rings: [1, 0.5], bare: true, marks: [...(got.size === 72 ? [{ fn: (t) => unknown(deg(t)), tone: "p" }] : []), { ray: at, tone: "p" }], over: `${dots}<circle class="body-dot" cx="200" cy="170" r="13"/>${label(200, 170, "Tx", { cls: "on-dark" })}<circle class="grab" cx="${x}" cy="${y}" r="17"/><circle class="walker is-ink" cx="${x}" cy="${y}" r="12"/>${label(x, y, "Rx", { cls: "on-dark" })}` });
    const full = got.size === 72;
    g.draw({ x: { lo: -180, hi: 180, name: "Angle (°)", by: 90 }, y: { lo: 0, hi: 1, name: "$P / P_{max}$", by: 0.25 }, marks: [...(full ? [{ line: [...list, 180].map((d) => [d, unknown(d)]), tone: "p" }] : []), ...list.map((d) => ({ line: [[d, unknown(d)], [d, unknown(d)]], tone: "p", cls: "is-dot" })), { guide: [at, unknown(at)], tone: "p" }, { point: [at, unknown(at)], tone: "p", drag: true }] });
    f.live(`\\theta = ${at}^\\circ,\\qquad \\cp{P} = ${numTex(unknown(at), 2)}\\,\\cp{P_{max}}`);
    f.reach(Math.abs(at - HIDDEN) < 3, full);
  };
  mark(at);
  const s = slider(f.controls, { label: "Move the receiver", name: "Angle of the receiver", min: -180, max: 180, step: 5, value: at, tone: "p", show: (x) => `${x}°`, on: (x) => { mark(x); update(); } });
  const to = (d) => { mark(Math.round(d / 5) * 5); s.set(at); update(); };
  drag(p.svg, (x, y) => to(p.angle(x, y)));
  drag(g.svg, (x) => to(Math.max(-180, Math.min(180, g.x(x)))));
  button(f.controls, "Walk all the way round", () => {
    if (calm.matches) { for (let d = -180; d < 180; d += 5) got.add(d); update(); return; }
    let n = 0;
    const go = () => { to(at + 5); n += 1; if (n < 72) setTimeout(go, 28); };
    go();
  });
  button(f.controls, "Clear", () => { got.clear(); mark(at); update(); });
  update();
};

/* Names of the parts. The model antenna is 2.5 wavelengths wide. */
const A = 2.5;
const PAT = beam(A);
const N1 = deg(firstNull(A));
const N2 = deg(Math.asin(2 / A));
const NULLS = [N1, N2, 180 - N2, 180 - N1];
export const partAt = (d) => { const a = Math.abs(wrap(d)); if (NULLS.some((n) => Math.abs(a - n) <= 1.6)) return "null"; return a < N1 ? "main" : a > 180 - N1 ? "back" : "side"; };
const SAY = {
  main: "**Main lobe.** It contains the maximum radiated power. This is where the antenna points.",
  side: "**Side lobe.** A minor lobe beside the main one. Its power goes where nobody wants it.",
  back: "**Back lobe.** The minor lobe on the opposite side. In the lecture's picture it's weaker than the side lobes.",
  null: "**Null.** Almost no power in this direction. It separates two lobes.",
};
const lobes = (host) => {
  const f = frame(host, "round flat");
  const p = polar(f.pane.round, { title: "A directive pattern with its lobes" });
  const g = plot(f.pane.flat, { h: 340, title: "The same pattern against angle" });
  let [at, db] = [0, false];
  const zone = { main: [[-N1, N1]], back: [[180 - N1, 180 + N1]], side: [[N1, N2], [N2, 180 - N2], [180 - N2, 180 - N1], [-N2, -N1], [-180 + N2, -N2], [-180 + N1, -180 + N2]] };
  const update = () => {
    const k = partAt(at);
    const P = PAT(rad(at));
    const lit = k === "null" ? [] : k === "side" ? zone.side.filter(([a, b]) => at >= a && at <= b) : zone[k];
    const y = (v) => (db ? level(v) : v);
    p.draw({ db, turn: 100, marks: [{ fn: PAT, tone: "p" }, ...lit.map(([from, to]) => ({ fn: PAT, from, to, tone: "p", cls: "is-strong" })), { ray: at, cls: "is-thin" }, { dot: at, p: P, tone: "p", drag: true }] });
    g.draw({ x: { lo: -180, hi: 180, name: "Angle (°)", by: 90 }, y: db ? { lo: -30, hi: 0, name: "Power (dB)", by: 10 } : { lo: 0, hi: 1, name: "$P / P_{max}$", by: 0.25 }, marks: [
      ...lit.map(([a, b]) => (b > 180 ? [[a, 180], [-180, b - 360]] : [[a, b]])).flat().map(([from, to]) => (db ? { line: { fn: (d) => y(PAT(rad(d))), from, to }, tone: "p", cls: "is-strong" } : { area: { fn: (d) => PAT(rad(d)), from, to }, tone: "p" })),
      { line: { fn: (d) => y(PAT(rad(d))), n: 720 }, tone: "p" }, { vline: at }, { point: [at, y(P)], tone: "p", drag: true }] });
    f.live(`\\theta = ${at}^\\circ,\\quad \\cp{P} = ${numTex(P, 2)}\\,\\cp{P_{max}},\\quad 10\\log(${numTex(P, 2)}) = ${P < 1e-3 ? "\\text{below }{-30}" : numTex(dB(P))}\\,\\mathrm{dB}`);
    f.say(SAY[k]);
    f.reach(k === "null", db && Math.abs(Math.abs(at) - 35) <= 2);
  };
  choose(f.controls, { name: "Scale", value: db, options: [[false, "Watts"], [true, "Decibels"]], on: (x) => { db = x; update(); } });
  const s = slider(f.controls, { label: "Direction, $\\theta$", name: "Direction", min: -180, max: 180, step: 1, value: at, tone: "p", show: (x) => `${x}°`, on: (x) => { at = x; update(); } });
  const to = (d) => { at = Math.max(-180, Math.min(180, Math.round(d))); s.set(at); update(); };
  drag(p.svg, (x, y) => to(p.angle(x, y)));
  drag(g.svg, (x) => to(g.x(x)));
  update();
};

const width = (host) => {
  const f = frame(host, "round flat");
  const p = polar(f.pane.round, { title: "The main lobe with its half-power points" });
  const g = plot(f.pane.flat, { h: 340, title: "The main lobe against angle, with the half-power line" });
  let [a, db] = [2, false];
  const update = () => {
    const pat = beam(a);
    const [h, n] = [deg(halfPower(pat)), deg(firstNull(a))];
    const y = (v) => (db ? level(v) : v);
    const half = db ? -3.01 : 0.5;
    p.draw({ db, turn: 120, marks: [{ fn: pat, tone: "p" }, { ray: -n, cls: "is-thin" }, { ray: n, cls: "is-thin" }, { ray: -h, tone: "v" }, { ray: h, tone: "v" }, { arc: [-h, h], at: 1.02, tone: "v" }, { dot: -h, p: 0.5, tone: "v" }, { dot: h, p: 0.5, tone: "v" }] });
    g.draw({ x: { lo: -90, hi: 90, name: "Angle (°)", by: 30 }, y: db ? { lo: -30, hi: 0, name: "Power (dB)", by: 10 } : { lo: 0, hi: 1, name: "$P / P_{max}$", by: 0.25 }, marks: [
      { line: { fn: (d) => y(pat(rad(d))), n: 500 }, tone: "p" }, { hline: half, tone: "v" }, { line: [[-h, half], [h, half]], tone: "v", cls: "is-strong" }, { point: [-h, half], tone: "v" }, { point: [h, half], tone: "v" },
      { text: `HPBW ${num(2 * h)}°`, at: [h, half], dx: 12, dy: -12, anchor: "start", tone: "v", cls: "strong halo" }, { line: [[-n, y(1e-3)], [n, y(1e-3)]], cls: "is-strong" }, { text: `BWFN ${num(2 * n)}°`, at: [n, db ? -27 : 0.12], dx: 12, anchor: "start", cls: "strong halo" }] });
    f.live(`\\text{HPBW} = 2\\times${numTex(h)}^\\circ = ${numTex(2 * h)}^\\circ,\\qquad \\text{BWFN} = 2\\times${numTex(n)}^\\circ = ${numTex(2 * n)}^\\circ`);
    f.reach(2 * h <= 10, db);
  };
  choose(f.controls, { name: "Scale", value: db, options: [[false, "Watts"], [true, "Decibels"]], on: (x) => { db = x; update(); } });
  slider(f.controls, { label: "Width of the antenna", name: "Width of the antenna in wavelengths", min: 1.2, max: 8, step: 0.1, value: a, tone: "q", show: (x) => `${num(x)} λ`, on: (x) => { a = x; update(); } });
  update();
};

/* A solid pattern and the two flat cuts through it. The electric field is vertical, along z. */
const THINGS = {
  wire: { r: (t) => short(t), E: (t) => short(t), H: () => 1, axis: "z" },
  dish: { r: (t, q) => beam(1.4)(Math.acos(Math.max(-1, Math.min(1, Math.sin(t) * Math.cos(q))))), E: (t) => beam(1.4)(t - Math.PI / 2), H: (t) => beam(1.4)(t - Math.PI / 2) },
};
const planes = (host) => {
  const f = frame(host, "ball cut");
  const s = solid(f.pane.ball, { title: "A pattern in space with a cutting plane", zoom: 128, yaw: -0.6, pitch: 0.4 });
  const p = polar(f.pane.cut, { title: "The pattern in the chosen plane" });
  let [kind, plane] = ["wire", "E"];
  const faces = Object.fromEntries(Object.entries(THINGS).map(([k, m]) => [k, { r: m.r, tone: "p", alpha: 0.92, nt: k === "wire" ? 32 : 56, np: k === "wire" ? 40 : 72 }]));
  const update = () => {
    const m = THINGS[kind];
    const tone = plane === "E" ? "v" : "i";
    const z = plane === "H" ? [[-1.15, -1.15, 0], [1.15, -1.15, 0], [1.15, 1.15, 0], [-1.15, 1.15, 0]] : [[-1.15, 0, -1.15], [1.15, 0, -1.15], [1.15, 0, 1.15], [-1.15, 0, 1.15]];
    const rim = Array.from({ length: 181 }, (_, i) => { const a = (i * Math.PI) / 90; const r = (plane === "H" ? m.r(Math.PI / 2, a) : m.r(Math.abs(Math.atan2(Math.cos(a), Math.sin(a))), Math.cos(a) >= 0 ? 0 : Math.PI)) * 1.01; return plane === "H" ? [r * Math.cos(a), r * Math.sin(a), 0] : [r * Math.cos(a), 0, r * Math.sin(a)]; });
    s.draw({
      faces: [faces[kind], { quads: Array.from({ length: 64 }, (_, i) => { const [u, v] = [i % 8, Math.floor(i / 8)]; const q = (a, b) => z[0].map((c, k) => c + ((z[1][k] - c) * a) / 8 + ((z[3][k] - c) * b) / 8); return [q(u, v), q(u + 1, v), q(u + 1, v + 1), q(u, v + 1)]; }), tone, alpha: 0.2 }],
      lines: [{ pts: rim, tone, width: 3, lift: 0.2 }, { pts: [[0, 0, -0.45], [0, 0, 0.45]], width: 5, lift: 0.1 }],
      texts: [{ at: plane === "H" ? [1.15, 1.15, 0] : [1.15, 0, 1.15], text: `${plane}-plane`, tone, strong: true, dy: -10 }],
    });
    p.draw({ marks: [{ fn: (t) => m[plane](t), tone }], over: plane === "E" ? `<path class="rod-wire" d="M200 148V192"/>` : `<circle class="ink" cx="200" cy="170" r="5"/>` });
    f.say(kind === "wire" ? (plane === "E" ? "The E-plane contains the wire. The cut is a **figure of eight**, with nothing off the ends of the wire." : "The H-plane is flat across the wire. The cut is a **circle**: the wire is **omnidirectional** in this plane.") : (plane === "E" ? "The E-plane of the directive antenna: one main lobe to the side, and small lobes." : "In the H-plane it's directive too. There is no plane in which it draws a circle through its beam."));
    f.reach(kind === "wire" && plane === "H", kind === "dish" && plane === "H");
  };
  choose(f.controls, { name: "Antenna", value: kind, options: [["wire", "Upright wire"], ["dish", "Directive antenna"]], on: (x) => { kind = x; update(); } });
  choose(f.controls, { name: "Plane", value: plane, options: [["E", "E-plane"], ["H", "H-plane"]], on: (x) => { plane = x; update(); } });
  update();
};

const drops = (front, back, x = 260, y = 118, k = 1) => {
  const drop = (len, side) => { const w = len * 0.42; return `M${x} ${y}C${x + side * len * 0.35} ${y - w} ${x + side * len} ${y - w * 0.95} ${x + side * len} ${y}C${x + side * len} ${y + w * 0.95} ${x + side * len * 0.35} ${y + w} ${x} ${y}Z`; };
  return `<path class="lobe tone-p is-strong" d="${drop(front * k, 1)}"/><path class="lobe tone-v" d="${drop(back * k, -1)}"/><path class="rod-wire" d="M${x} ${y - 26}V${y - 3}M${x} ${y + 3}V${y + 26}"/>`;
};
const fbr = (host) => {
  const f = frame(host, "scene", "is-single");
  const c = canvas(f.pane.scene, 520, 270, "A large lobe to the front and a small one to the back");
  let [m, b] = [2000, 500];
  const update = () => {
    const [x, k] = [130, 280 / 4000];
    c.draw("", `${drops(m * k, b * k, x, 122)}${label(x + 14 + m * k, 122, `${num(m / 1000)} kW`, { at: "start", cls: "tone-p strong" })}${label(x - 14 - b * k, 122, `${b} W`, { at: "end", cls: "tone-v strong" })}${label(x + 140, 256, "Front")}${label(x - 40, 256, "Back")}`);
    f.live(`FBR = 10\\log\\frac{\\cp{P_{main}}}{\\cv{P_{back}}} = 10\\log\\frac{\\cp{${m}}}{\\cv{${b}}} = 10\\log(${numTex(m / b)}) = ${numTex(dB(m / b))}\\,\\mathrm{dB}`);
    f.reach(Math.abs(dB(m / b) - 20) < 0.05);
  };
  slider(f.controls, { label: "Main lobe, $\\cp{P_{main}}$", name: "Power of the main lobe", min: 500, max: 4000, step: 250, value: m, tone: "p", show: (x) => `${x / 1000} kW`, on: (x) => { m = x; update(); } });
  slider(f.controls, { label: "Back lobe, $\\cv{P_{back}}$", name: "Power of the back lobe", min: 10, max: 500, step: 5, value: b, tone: "v", show: (x) => `${x} W`, on: (x) => { b = x; update(); } });
  update();
};

const problem = (host) => board(host, {
  title: "An antenna with 3 kilowatts to the front and 500 watts to the back",
  art: (n) => `${drops(210, 35, 110, 140)}${label(230, 140, n >= 1 ? "3000 W" : "3 kW", { cls: "tone-p strong halo" })}${label(66, 140, "500 W", { at: "end", cls: "tone-v strong" })}${n >= 2 ? label(200, 262, `6 times as much to the front${n >= 3 ? ", or 7.78 dB" : ""}`, { cls: "strong" }) : ""}`,
  rows: [["P_m", "3\\,\\mathrm{kW} = 3000\\,\\mathrm{W}", 0], ["P_b", "500\\,\\mathrm{W}", 0], ["P_m / P_b", "6", 2], ["FBR", "7.78\\,\\mathrm{dB}", 3]],
});

if (typeof document !== "undefined") mount({ measure, lobes, width, planes, fbr, problem });
