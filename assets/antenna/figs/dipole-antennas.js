import { animate, button, calm, drag, frame, mount, slider } from "../../ee/lib/ui.js";
import { canvas, label } from "../../ee/lib/draw.js";
import { plot } from "../../ee/lib/plot.js";
import { num, numTex } from "../../ee/lib/format.js";
import { polar } from "../lib/polar.js";
import { board } from "../lib/kit.js";
import { PI, deg, dipole, directivity, efficiency, halfPower, shortRr } from "../lib/model.js";

/* Electric field lines between the two ends, traced from the field of two opposite charges */
const [CX, CY, ARM] = [250, 160, 62];
const traced = (() => {
  const E = (x, y) => { const a = [x - CX, y - (CY - ARM)]; const b = [x - CX, y - (CY + ARM)]; const [ra, rb] = [Math.hypot(...a) ** 3, Math.hypot(...b) ** 3]; const v = [a[0] / ra - b[0] / rb, a[1] / ra - b[1] / rb]; const l = Math.hypot(...v); return [v[0] / l, v[1] / l]; };
  return [25, 50, 75, 100, 125, 150].map((g) => {
    let [x, y] = [CX + 7 * Math.sin((g * PI) / 180), CY - ARM + 7 * Math.cos((g * PI) / 180)];
    const pts = [[x, y]];
    for (let i = 0; i < 2500; i += 1) { const [u, v] = E(x, y); x += u * 1.5; y += v * 1.5; if (i % 5 === 0) pts.push([x, y]); if (Math.hypot(x - CX, y - CY - ARM) < 7) break; if (y < -160 || x > 640) break; }
    return pts;
  });
})();
const fields = (host) => {
  const f = frame(host, "scene", "is-single");
  const c = canvas(f.pane.scene, 500, 320, "The electric and the magnetic field around a short dipole");
  let [at, run] = [0, !calm.matches];
  const update = () => {
    const [q, i] = [Math.cos((at * 2 * PI) / 100), Math.sin((at * 2 * PI) / 100)];
    const line = (pts, side) => { const p = pts.map(([x, y]) => [CX + side * (x - CX), y]); const m = Math.floor(p.length / 2); const [a, b] = [p[m - 1], p[m]]; const g = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI + (q < 0 ? 180 : 0); return `<path d="M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}"/><path class="tip" transform="translate(${b[0].toFixed(1)} ${b[1].toFixed(1)}) rotate(${g.toFixed(1)})" d="M6 0L-5 -5V5Z"/>`; };
    const ring = (y, rx) => { const ry = rx * 0.3; const s = i > 0 ? 1 : -1; return `<path d="M${CX - rx} ${y}A${rx} ${ry} 0 0 0 ${CX + rx} ${y}A${rx} ${ry} 0 0 0 ${CX - rx} ${y}"/><path class="tip" transform="translate(${CX} ${y + ry}) rotate(${s > 0 ? 0 : 180})" d="M7 0L-5 -5V5Z"/>`; };
    const sign = Math.abs(q) < 0.04 ? "" : q > 0 ? "+" : "−";
    const other = { "+": "−", "−": "+", "": "" }[sign];
    c.draw(`<g class="e-lines" opacity="${Math.abs(q).toFixed(2)}">${traced.map((p) => line(p, 1) + line(p, -1)).join("")}</g>`, `<g class="h-lines" opacity="${Math.abs(i).toFixed(2)}">${[[CY - 34, 52], [CY, 78], [CY + 34, 52], [CY, 130]].map(([y, r]) => ring(y, r)).join("")}</g>
      <path class="rod-wire is-thick" d="M${CX} ${CY - ARM}V${CY - 4}M${CX} ${CY + 4}V${CY + ARM}"/>${[[CY - ARM, sign], [CY + ARM, other]].map(([y, s]) => `<circle class="end-charge" cx="${CX}" cy="${y}" r="13" style="--k:${Math.abs(q).toFixed(2)}"/>${label(CX, y, s, { cls: "on-dark strong" })}`).join("")}
      ${Math.abs(i) > 0.05 ? `<path class="long-arrow tone-i" stroke-width="4" d="M${CX + 16} ${CY + 26 * i}V${CY - 26 * i}"/><path class="head tone-i" d="M${CX + 16} ${CY - 26 * i - 9 * Math.sign(i)}l-6 ${10 * Math.sign(i)}h12z"/>` : ""}`);
    f.say(Math.abs(i) < 0.05 ? "**All the charge is at the ends.** Largest electric field, no current, no magnetic field." : Math.abs(q) < 0.05 ? "**The charge is on its way.** Largest current and magnetic field, no charge at the ends, no electric field here." : "The charge moves from one end to the other, and the two fields take turns.");
    f.reach(!run && Math.abs(i) < 0.05, !run && Math.abs(q) < 0.05);
  };
  const s = slider(f.controls, { label: "Moment in the cycle", name: "Moment in the cycle", min: 0, max: 100, step: 1, value: at, show: (x) => `${x}% of a period`, on: (x) => { at = x; run = false; b.textContent = "Play"; update(); } });
  const b = button(f.controls, run ? "Stop" : "Play", () => { run = !run; b.textContent = run ? "Stop" : "Play"; update(); });
  update();
  animate(host, (dt) => { if (!run) return; at = (at + dt * 26) % 100; s.set(Math.round(at)); update(); });
};

const length = (host) => {
  const f = frame(host, "scene round");
  const c = canvas(f.pane.scene, 400, 340, "The dipole and the current along it");
  const p = polar(f.pane.round, { title: "The pattern in the plane of the wire" });
  let l = 0.1;
  const update = () => {
    const pat = dipole(l);
    const D = directivity(pat);
    const hp = 180 - 2 * deg(halfPower(pat, PI / 2, -1));
    const k = 210; // drawing units per wavelength
    const half = (l * k) / 2;
    const cur = Array.from({ length: 81 }, (_, i) => { const z = (i / 40 - 1) * (l / 2); return [Math.sin(2 * PI * (l / 2 - Math.abs(z))), z]; });
    const top = Math.max(...cur.map(([v]) => Math.abs(v)));
    c.draw(`<path class="size is-tone tone-q" d="M70 ${170 - k / 2}V${170 + k / 2}M64 ${170 - k / 2}h12M64 ${170 + k / 2}h12"/>${label(56, 170, "λ", { cls: "tone-q strong" })}`, `<path class="area tone-i" d="M190 ${170 - half}L${cur.map(([v, z]) => `${(190 + (80 * v) / top).toFixed(1)} ${(170 + z * k).toFixed(1)}`).join("L")}L190 ${170 + half}Z"/><path class="trace tone-i" d="M${cur.map(([v, z]) => `${(190 + (80 * v) / top).toFixed(1)} ${(170 + z * k).toFixed(1)}`).join("L")}"/>
      <path class="rod-wire is-thick" d="M190 ${170 - half}V167M190 173V${170 + half}"/>${label(290, 170, "current", { at: "start", cls: "tone-i strong" })}${label(190, 326, `${num(l)} λ long`, { cls: "strong" })}`);
    p.draw({ max: D, bare: true, rings: [1], marks: [{ fn: () => 1, cls: "is-dash" }, { fn: (t) => D * pat(Math.abs(t)), tone: "p" }, { ray: 90 - hp / 2, tone: "v" }, { ray: 90 + hp / 2, tone: "v" }, { arc: [90 - hp / 2, 90 + hp / 2], at: 1.02, tone: "v" }, { text: `${num(hp)}°`, deg: 90, r: 1.2, tone: "v", cls: "strong" }], over: `<path class="rod-wire" d="M200 150V190"/>${label(200, 326, "Dashed: isotropic")}` });
    f.live(`D = ${numTex(D)},\\qquad \\theta_{HP} = ${numTex(hp)}^\\circ`);
    f.say(l <= 0.1 ? "**Short dipole.** No longer than λ/10. The current is almost a triangle." : Math.abs(l - 0.5) < 0.001 ? "**Half-wave dipole.** One full hump of current, and easy to feed." : l > 1 ? "Longer than one wavelength, parts of the current run backwards. They steal power for **side lobes**." : "Longer wire, narrower beam, higher directivity.");
    f.reach(l === 0.5, l > 1.05);
  };
  slider(f.controls, { label: "Length of the dipole, $\\cq{\\ell}$", name: "Length in wavelengths", min: 0.05, max: 1.25, step: 0.05, value: l, tone: "q", show: (x) => `${num(x)} λ`, on: (x) => { l = x; update(); } });
  update();
};

const rr = (host) => {
  const f = frame(host, "graph bars");
  const p = plot(f.pane.graph, { title: "Radiation resistance against length" });
  const c = canvas(f.pane.bars, 400, 300, "Radiated power and heat");
  let [n, loss] = [12, 1];
  const update = () => {
    const x = 1 / n;
    const R = shortRr(x);
    const e = efficiency(R, loss);
    p.draw({ x: { lo: 0, hi: 0.1, name: "$ℓ$ / λ", by: 0.02 }, y: { lo: 0, hi: 8, name: "$R_r$ (Ω)", by: 2 }, marks: [{ line: { fn: shortRr }, tone: "p" }, { hline: loss, tone: "v" }, { text: "loss resistance", at: [0.002, loss], dx: 4, dy: -11, anchor: "start", tone: "v" }, { guide: [x, R], tone: "p" }, { point: [x, R], tone: "p", drag: true }] });
    const w = 320;
    c.draw("", `${label(40, 60, "Where the power goes", { at: "start", cls: "strong" })}<rect class="slab" x="40" y="80" width="${w * e}" height="54" rx="6"/><rect class="slab tone-v" x="${42 + w * e}" y="80" width="${Math.max(0, w * (1 - e) - 2)}" height="54" rx="6"/>${label(40, 166, `Radiated ${num(e * 100)}%`, { at: "start", cls: "tone-p strong" })}${label(360, 166, `Heat ${num(100 - e * 100)}%`, { at: "end", cls: "tone-v strong" })}
      <path class="size is-tone tone-q" d="M40 226H360M40 220v12M360 220v12"/>${label(200, 206, "λ", { cls: "tone-q strong" })}<path class="rod-wire is-thick" d="M${200 - 160 * x} 256H${200 + 160 * x}"/>${label(200, 280, `antenna, λ/${n}`)}`);
    f.live(`R_r = 80\\pi^2\\left(\\frac{1}{${n}}\\right)^2 = \\cp{${numTex(R)}\\,\\Omega},\\qquad \\eta = \\frac{\\cp{${numTex(R)}}}{\\cp{${numTex(R)}} + \\cv{${numTex(loss)}}} = ${numTex(e * 100, 3)}\\,\\%`);
    f.reach(n === 15 && loss === 1.5, e <= 0.5);
  };
  const s = slider(f.controls, { label: "Length, $\\cq{\\ell}$", name: "Length as a fraction of the wavelength", min: -50, max: -10, step: 1, value: -n, tone: "q", show: (x) => `λ/${-x}`, on: (x) => { n = -x; update(); } });
  slider(f.controls, { label: "Loss resistance", name: "Loss resistance", min: 0.1, max: 4, step: 0.1, value: loss, tone: "v", show: (x) => `${num(x)} Ω`, on: (x) => { loss = x; update(); } });
  drag(p.svg, (x) => { n = Math.max(10, Math.min(50, Math.round(1 / Math.max(0.02, p.x(x))))); s.set(-n); update(); });
  update();
};

const problem = (host) => board(host, {
  title: "A short dipole one fifteenth of a wavelength long", h: 280,
  art: (n) => `<path class="size is-tone tone-q" d="M70 40V240M64 40h12M64 240h12"/>${label(54, 140, "λ", { cls: "tone-q strong" })}<path class="rod-wire is-thick" d="M200 ${140 - 6.7}V139M200 141V${140 + 6.7}"/>${label(218, 140, "λ/15", { at: "start", cls: "tone-q strong" })}${n >= 2 ? `<path class="wavefront" d="M270 90Q300 140 270 190M292 74Q330 140 292 206M314 58Q360 140 314 222"/>${label(200, 80, "3.5 Ω", { cls: "tone-p strong" })}` : ""}${n >= 3 ? label(200, 262, "70% radiated, 30% heat", { cls: "strong" }) : ""}`,
  rows: [["\\ell", "\\lambda/15", 0], ["R_l", "1.5\\,\\Omega", 0], ["\\ell/\\lambda < 1/10", "\\text{yes, it is short}", 1], ["R_r", "3.5\\,\\Omega", 2], ["\\eta", "0.7 = 70\\,\\%", 3]],
});
const problem2 = (host) => board(host, {
  title: "A half-wave dipole for 5 megahertz", h: 280,
  art: (n) => `<path class="trace tone-v" d="M${Array.from({ length: 73 }, (_, i) => `${20 + i * 5} ${(80 - 38 * Math.sin((i * PI) / 36)).toFixed(1)}`).join("L")}"/>${n >= 1 ? `<path class="size is-tone tone-q" d="M20 136H380M20 130v12M380 130v12"/>${label(200, 152, "λ = 60 m", { cls: "tone-q strong" })}` : ""}<path class="rod-wire is-thick" d="M110 200H196V232M290 200H204V232"/>${n >= 2 ? `<path class="size" d="M110 182H290M110 176v12M290 176v12"/>${label(200, 170, "30 m", { cls: "strong halo" })}` : ""}`,
  rows: [["f", "5\\,\\mathrm{MHz}", 0], ["c", "3\\times10^8\\,\\mathrm{m/s}", 0], ["\\lambda", "60\\,\\mathrm{m}", 1], ["L_{dipole}", "30\\,\\mathrm{m}", 2]],
});

if (typeof document !== "undefined") mount({ fields, length, rr, problem, problem2 });
