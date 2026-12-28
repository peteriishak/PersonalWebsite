import { drag, frame, mount, slider } from "../../ee/lib/ui.js";
import { canvas, label } from "../../ee/lib/draw.js";
import { plot } from "../../ee/lib/plot.js";
import { num, numTex } from "../../ee/lib/format.js";
import { ball, circle, solid } from "../lib/solid.js";
import { board, hz, metres, metresTex } from "../lib/kit.js";
import { C, cone, isotropic, rad, regions } from "../lib/model.js";

/* The same power over a larger and larger sphere */
const sphere = (host) => {
  const f = frame(host, "ball graph");
  const s = solid(f.pane.ball, { title: "A sphere around an isotropic antenna, with one patch marked", zoom: 26 });
  const p = plot(f.pane.graph, { title: "Power density against distance" });
  let [W, r] = [100, 2];
  const visited = new Set();
  const update = () => {
    const P = isotropic(W, r);
    const [t0, t1, p0, p1] = [rad(62), rad(84), rad(-58), rad(-36)];
    const face = { r: () => r, theta: [t0, t1], phi: [p0, p1], nt: 3, np: 3, tone: "p", alpha: 0.95 };
    s.draw({
      faces: [{ r: () => r, tone: "p", alpha: 0.13, nt: 14, np: 24 }, face],
      lines: [[t0, p0], [t1, p0], [t0, p1], [t1, p1]].map(([t, q]) => ({ pts: [[0, 0, 0], ball(r, t, q)], tone: "p", width: 1.2, alpha: 0.7 })),
      dots: [{ at: [0, 0, 0], tone: "ink", size: 5 }],
      texts: [{ at: [0, 0, -r], text: `r = ${num(r)} m`, dy: 20, strong: true }],
    });
    const top = W / (4 * Math.PI);
    p.draw({ x: { lo: 0, hi: 5, name: "$r$ (m)", by: 1 }, y: { lo: 0, hi: top * 1.05, name: "$P_r$ (W/m²)" }, marks: [{ line: { fn: (x) => isotropic(W, x), from: 1 }, tone: "p" }, { guide: [r, P], tone: "p" }, { point: [r, P], tone: "p", drag: true }] });
    f.live(`\\cp{P_r} = \\frac{\\cp{W_t}}{4\\pi r^2} = \\frac{\\cp{${num(W)}\\,\\mathrm{W}}}{4\\pi\\,(${numTex(r)}\\,\\mathrm{m})^2} = \\cp{${numTex(P)}\\,\\mathrm{W/m^2}}`);
    if (r === 2 || r === 4) visited.add(`${W}-${r}`);
    f.reach(visited.has(`${W}-2`) && visited.has(`${W}-4`), W === 100 && P < 0.4);
  };
  const rs = slider(f.controls, { label: "Distance, $r$", name: "Distance", min: 1, max: 5, step: 0.5, value: r, show: (x) => `${x} m`, on: (x) => { r = x; update(); } });
  slider(f.controls, { label: "Power, $\\cp{W_t}$", name: "Radiated power", min: 10, max: 100, step: 10, value: W, tone: "p", show: (x) => `${x} W`, on: (x) => { W = x; visited.clear(); update(); } });
  drag(p.svg, (x) => { r = Math.min(5, Math.max(1, Math.round(p.x(x) * 2) / 2)); rs.set(r); update(); });
  update();
};

/* The three regions on a log scale, so that all of them fit */
const zones = (host) => {
  const f = frame(host, "map", "is-single");
  const c = canvas(f.pane.map, 520, 330, "Three regions around an antenna");
  let [D, ghz, lg] = [1, 3, 0.7];
  let was = false;
  let kept = 0;
  const px = (m) => 10 + (150 * Math.log10(Math.max(m, 0.1) / 0.1)) / 4;
  const [cx, cy] = [175, 165];
  const update = () => {
    const lam = C / (ghz * 1e9);
    const { r1, r2 } = regions(D, lam);
    const r = 10 ** lg;
    const at = r <= r1 ? 0 : r <= r2 ? 1 : 2;
    const names = ["Reactive field", "Radiating near field", "Far field"];
    const [x, y] = [cx + px(r) * Math.cos(-0.5), cy + px(r) * Math.sin(-0.5)];
    c.draw("", `<circle class="zone z2 ${at === 2 ? "is-lit" : ""}" cx="${cx}" cy="${cy}" r="160"/><circle class="zone z1 ${at === 1 ? "is-lit" : ""}" cx="${cx}" cy="${cy}" r="${px(r2)}"/><circle class="zone z0 ${at === 0 ? "is-lit" : ""}" cx="${cx}" cy="${cy}" r="${px(r1)}"/>
      <path class="rod-wire" d="M${cx} ${cy - 9}V${cy + 9}"/><path class="guide" d="M${cx} ${cy}L${x} ${y}"/><circle class="grab" cx="${x}" cy="${y}" r="14"/><circle class="point" cx="${x}" cy="${y}" r="7"/>
      <path class="guide" d="M${cx} ${cy + px(r1)}H372M${cx} ${cy + px(r2)}H372" /><g>${label(380, Math.min(cy + px(r1), cy + px(r2) - 22), `$R_1$ = ${metres(r1)}`, { at: "start", cls: "strong" })}${label(380, cy + px(r2), `$R_2$ = ${metres(r2)}`, { at: "start", cls: "strong" })}</g>
      ${label(380, 34, "Receiver at", { at: "start" })}${label(380, 56, metres(r), { at: "start", cls: "strong accent" })}${label(380, 86, names[at], { at: "start", cls: "strong" })}`);
    f.live(`R_1 = 0.62\\sqrt{\\frac{D^3}{\\cq{\\lambda}}} = ${metresTex(r1)},\\qquad R_2 = \\frac{2D^2}{\\cq{\\lambda}} = ${metresTex(r2)}`);
    f.say(["Very close, energy swings back and forth between the field and the antenna. Measuring a pattern here makes no sense.", "The wave is leaving, but the shape of the pattern still changes with distance.", "The pattern has its final shape. Patterns are measured and compared out here."][at]);
    if (at === 2) { was = true; kept = lg; }
    f.reach(was, was && at === 1 && lg === kept);
  };
  const s = slider(f.controls, { label: "Distance to the receiver", name: "Distance", min: -1, max: 3, step: 0.05, value: lg, show: (x) => metres(10 ** x), on: (x) => { lg = x; update(); } });
  slider(f.controls, { label: "Antenna size, $\\cq{D}$", name: "Antenna size", min: 0.3, max: 3, step: 0.1, value: D, tone: "q", show: (x) => `${x} m`, on: (x) => { D = x; update(); } });
  slider(f.controls, { label: "Frequency, $f$", name: "Frequency", min: 1, max: 10, step: 0.5, value: ghz, show: (x) => hz(x * 1e9), on: (x) => { ghz = x; update(); } });
  drag(c.svg, (x, y) => { const d = Math.hypot(x - cx, y - cy); lg = Math.min(3, Math.max(-1, Math.round((((d - 10) * 4) / 150 - 1) * 20) / 20)); s.set(lg); update(); });
  update();
};

/* A flat angle beside a solid one */
const angle = (host) => {
  const f = frame(host, "flat space");
  const c = canvas(f.pane.flat, 400, 330, "A flat angle and its arc");
  const s = solid(f.pane.space, { h: 330, title: "A cone cutting a cap out of a sphere", zoom: 118 });
  let d = 60;
  const update = () => {
    const [a, R] = [rad(d), 118];
    const om = cone(a);
    const [x, y] = [200 + R * Math.sin(2 * a), 165 - R * Math.cos(2 * a)];
    c.draw("", `<circle class="grid is-dark" cx="200" cy="165" r="${R}"/>${d < 180 ? `<path class="lobe tone-q" d="M200 165V${165 - R}A${R} ${R} 0 ${2 * d > 180 ? 1 : 0} 1 ${x} ${y}Z"/><path class="arc tone-q" d="M200 ${165 - R}A${R} ${R} 0 ${2 * d > 180 ? 1 : 0} 1 ${x} ${y}"/>` : `<circle class="lobe tone-q" cx="200" cy="165" r="${R}"/>`}
      <path class="ray" d="M200 165V${165 - R}M200 165L${x} ${y}"/>${label(192, 108, "$r$", { at: "end" })}${label(200, 312, `Arc = ${num(2 * a)} × $r$, so ${num(2 * a)} rad`, { cls: "tone-q strong" })}`);
    s.draw({
      faces: [{ r: () => 1, tone: "soft", alpha: 0.1, nt: 14, np: 24 }, { r: () => 1.004, theta: [0, a], tone: "q", alpha: 0.85, nt: Math.max(2, Math.round(d / 7)), np: 32 }],
      lines: [...Array.from({ length: 10 }, (_, i) => ({ pts: [[0, 0, 0], ball(1, a, (i * Math.PI) / 5)], tone: "q", width: 1, alpha: 0.6 })), { pts: circle(Math.sin(a), Math.cos(a)), tone: "q", width: 2 }],
      texts: [{ at: [0, 0, -1], text: `Area = ${num(om)} × r², so ${num(om)} sr`, dy: 26, tone: "q", strong: true }],
    });
    f.live(`\\Omega = \\frac{\\text{area}}{r^2} = ${numTex(om)}\\,\\mathrm{sr},\\qquad \\frac{\\Omega}{4\\pi} = ${numTex((100 * om) / (4 * Math.PI))}\\,\\%\\text{ of all directions}`);
    f.reach(Math.abs(om - 1) < 0.03, d === 90);
  };
  slider(f.controls, { label: "Open the angle, from the axis to the edge", name: "Half-angle of the cone", min: 5, max: 180, step: 1, value: d, tone: "q", show: (x) => `${x}°`, on: (x) => { d = x; update(); } });
  update();
};

const problem = (host) => board(host, {
  title: "Density at 10 kilometres and the regions of a 1 metre antenna",
  art: (n) => (n < 3
    ? `<circle class="lobe tone-p" cx="200" cy="140" r="112" opacity="${n ? 1 : 0.4}"/><circle class="ink" cx="200" cy="140" r="5"/><path class="ray" d="M200 140L294 79"/>${label(238, 126, "10 km", { at: "start", cls: "halo" })}${label(200, 164, "1 kW", { cls: "tone-p strong" })}${n >= 1 ? label(200, 274, "Area 4π$r$²", { cls: "strong" }) : ""}${n >= 2 ? `<rect class="marker tone-p" x="288" y="70" width="14" height="14" rx="2"/>${label(316, 60, "1 m²", { at: "start", cls: "tone-p strong" })}` : ""}`
    : `<circle class="zone z1" cx="200" cy="140" r="120"/><circle class="zone z0" cx="200" cy="140" r="${n >= 4 ? 42 : 60}"/><path class="rod-wire" d="M200 128V152"/>${n >= 4 ? `${label(200, 80, "1.96 m", { cls: "strong halo" })}${label(200, 274, "Far field from 20 m on", { cls: "strong" })}` : label(200, 274, "λ = 0.1 m", { cls: "tone-q strong" })}`),
  rows: [["W_t", "1000\\,\\mathrm{W}", 0], ["r", "10^4\\,\\mathrm{m}", 0], ["4\\pi r^2", "1.257\\times10^9\\,\\mathrm{m^2}", 1], ["P_r", "7.96\\times10^{-7}\\,\\mathrm{W/m^2}", 2], ["\\lambda", "0.1\\,\\mathrm{m}", 3], ["R_1", "1.96\\,\\mathrm{m}", 4], ["R_2", "20\\,\\mathrm{m}", 4]],
});

if (typeof document !== "undefined") mount({ sphere, regions: zones, angle, problem });
