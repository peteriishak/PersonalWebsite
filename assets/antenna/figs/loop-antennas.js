import { button, drag, frame, mount, slider } from "../../ee/lib/ui.js";
import { canvas, label } from "../../ee/lib/draw.js";
import { num, numTex } from "../../ee/lib/format.js";
import { polar } from "../lib/polar.js";
import { circle, solid } from "../lib/solid.js";
import { board, hz, listSlider } from "../lib/kit.js";
import { C, PI, largeLoop, loopArea, loopRr, smallLoop } from "../lib/model.js";

const size = (host) => {
  const f = frame(host, "ball round");
  const s = solid(f.pane.ball, { title: "A loop with its radiation pattern", zoom: 118, pitch: 0.36 });
  const p = polar(f.pane.round, { title: "The pattern from the side. The axis of the loop points up." });
  let c = 0.2;
  const update = () => {
    const w = Math.min(1, Math.max(0, (c - 0.35) / 0.45));
    const pat = (t, q) => (1 - w) * smallLoop(t) + w * largeLoop(t, q);
    let top = 0;
    for (let i = 0; i <= 40; i += 1) top = Math.max(top, pat((i * PI) / 40, PI / 2), pat((i * PI) / 40, 0));
    s.draw({ faces: [{ r: (t, q) => pat(t, q) / top, tone: "p", alpha: 0.8, nt: 36, np: 44 }], lines: [{ pts: circle(0.12 + 0.5 * c), tone: "i", width: 4, lift: 3 }, { pts: [[0, 0, -1.15], [0, 0, 1.2]], width: 1, alpha: 0.5 }], texts: [{ at: [0, 0, 1.2], text: "axis", dy: -10 }] });
    p.draw({ rings: [1, 0.5], bare: true, marks: [{ fn: (t) => pat(Math.abs(t), PI / 2) / top, tone: "p" }], over: `<path class="ring-wire" d="M${200 - 14 - 34 * c} 170H${200 + 14 + 34 * c}"/>${label(200, 24, "along the axis")}${label(368, 170, "sideways", { at: "middle" })}` });
    f.live(`\\pi D = ${numTex(c)}\\,\\cq{\\lambda},\\qquad D = ${numTex(c / PI)}\\,\\cq{\\lambda}`);
    f.say(w === 0 ? "**Small loop.** It radiates sideways, in the plane of the ring, and nothing goes along the axis." : w === 1 ? "**Large loop.** The current has different directions on opposite sides, and now the waves add up **along the axis**." : "In between, the pattern changes over from one kind to the other.");
    f.reach(w === 1);
  };
  slider(f.controls, { label: "Once around the loop, $\\cq{\\pi D}$", name: "Circumference in wavelengths", min: 0.05, max: 1, step: 0.05, value: c, tone: "q", show: (x) => `${num(x)} λ`, on: (x) => { c = x; update(); } });
  update();
};

const coil = (N, r, cx, cy) => Array.from({ length: Math.min(N, 20) }, (_, i) => `<ellipse class="ring-wire" cx="${cx + (i - (Math.min(N, 20) - 1) / 2) * 7}" cy="${cy}" rx="${r * 0.34}" ry="${r}"/>`).join("");
const rr = (host) => {
  const f = frame(host, "scene bars");
  const c = canvas(f.pane.scene, 400, 300, "A loop antenna with several turns");
  const b = canvas(f.pane.bars, 400, 300, "Radiation resistance of one turn and of all turns");
  let [D, N, fr] = [0.2, 3, 1e8];
  const seen = new Set();
  const update = () => {
    const lam = C / fr;
    const A = loopArea(D);
    const [one, all] = [loopRr(A, lam), loopRr(A, lam, N)];
    const r = 30 + D * 200;
    c.draw("", `${coil(N, r, 200, 135)}<path class="size is-tone tone-q" d="M330 ${135 - r}V${135 + r}M324 ${135 - r}h12M324 ${135 + r}h12"/>${label(344, 135, `${num(D)} m`, { at: "start", cls: "tone-q strong" })}${label(200, 286, `${N} ${N === 1 ? "turn" : "turns"}`, { cls: "strong" })}`);
    const w = (v) => Math.max(2, 300 * Math.min(1, v / 500) ** 0.5);
    b.draw("", `${label(40, 70, "One turn", { at: "start", cls: "strong" })}<rect class="slab tone-soft" x="40" y="86" width="${w(one)}" height="26" rx="4"/>${label(40, 130, `${num(one)} Ω`, { at: "start" })}${label(40, 180, `${N} ${N === 1 ? "turn" : "turns"}`, { at: "start", cls: "tone-p strong" })}<rect class="slab" x="40" y="196" width="${w(all)}" height="26" rx="4"/>${label(40, 240, `${num(all)} Ω`, { at: "start", cls: "tone-p strong" })}`);
    f.live(`R_r = 31200\\left(\\frac{${numTex(A)}}{${numTex(lam)}^2}\\right)^2 = ${numTex(one)}\\,\\Omega`, `R_N = N^2R_r = ${N}^2\\times${numTex(one)} = \\cp{${numTex(all, 4)}\\,\\Omega}`);
    const key = `${D}-${fr}`;
    seen.add(`${key}-${N}`);
    f.reach(N === 5 && D === 0.25 && fr === 1.5e8, N % 2 === 0 && seen.has(`${key}-${N / 2}`));
  };
  slider(f.controls, { label: "Number of turns, $N$", name: "Number of turns", min: 1, max: 12, step: 1, value: N, show: String, on: (x) => { N = x; update(); } });
  slider(f.controls, { label: "Diameter, $\\cq{D}$", name: "Diameter", min: 0.05, max: 0.4, step: 0.05, value: D, tone: "q", show: (x) => `${num(x)} m`, on: (x) => { D = Number(x.toFixed(2)); update(); } });
  listSlider(f.controls, { label: "Frequency, $f$", name: "Frequency", values: [3e7, 5e7, 7.5e7, 1e8, 1.5e8, 2e8], value: fr, show: hz, on: (x) => { fr = x; update(); } });
  update();
};

/* Turn the loop until the signal goes. Seen from above, the ring is a line and its axis is at right angles to it. */
const seek = (host) => {
  const f = frame(host, "map", "is-single");
  const c = canvas(f.pane.map, 520, 330, "A loop seen from above, and a signal meter");
  const [x0, y0] = [180, 165];
  let [a, tx, found] = [0, 0, false];
  const hide = () => { found = false; do tx = Math.round(Math.random() * 179); while (Math.abs(((tx - a + 270) % 180) - 90) < 25); if (Math.random() < 0.5) tx += 180; };
  const update = () => {
    const off = ((tx - a) * PI) / 180; // between the axis and the transmitter
    const S = Math.sin(off) ** 2;
    if (S < 0.0025) found = true;
    const [s, o] = [Math.sin((a * PI) / 180), Math.cos((a * PI) / 180)];
    const [u, v] = [x0 + 138 * Math.sin((tx * PI) / 180), y0 - 138 * Math.cos((tx * PI) / 180)];
    c.draw(`<circle class="p-back" cx="${x0}" cy="${y0}" r="138"/>`, `<path class="guide" d="M${x0 - 130 * s} ${y0 + 130 * o}L${x0 + 130 * s} ${y0 - 130 * o}"/><path class="ring-wire is-thick" d="M${x0 - 46 * o} ${y0 - 46 * s}L${x0 + 46 * o} ${y0 + 46 * s}"/><circle class="grab" cx="${x0 + 112 * s}" cy="${y0 - 112 * o}" r="15"/><circle class="point" cx="${x0 + 112 * s}" cy="${y0 - 112 * o}" r="6"/>
      ${found ? `<circle class="body-dot tone-p" cx="${u}" cy="${v}" r="14"/>${label(u, v, "Tx", { cls: "on-dark" })}<path class="guide tone-p" d="M${x0} ${y0}L${u} ${v}"/>` : ""}
      ${label(400, 60, "Signal", { cls: "strong" })}<rect class="meter-back" x="380" y="78" width="40" height="190" rx="8"/><rect class="slab" x="380" y="${268 - 190 * Math.max(0.004, S)}" width="40" height="${190 * Math.max(0.004, S)}" rx="${Math.min(8, 95 * S)}"/>${label(400, 290, `${num(S * 100, 2)}%`, { cls: "tone-p strong" })}`);
    f.say(found ? "**Found.** The transmitter lies on the axis, straight through the ring. The loop alone can't tell front from back, so a second bearing from another place settles that." : S > 0.9 ? "Strong signal: the transmitter is in the plane of the ring. But the maximum is broad, so you can't aim with it." : "Keep turning until the signal is gone.");
    f.reach(found);
  };
  hide();
  const s = slider(f.controls, { label: "Turn the loop", name: "Direction of the axis of the loop", min: 0, max: 180, step: 1, value: a, tone: "i", show: (x) => `${x}°`, on: (x) => { a = x; update(); } });
  button(f.controls, "Hide it somewhere else", () => { hide(); update(); });
  drag(c.svg, (x, y) => { a = ((Math.round((Math.atan2(x - x0, y0 - y) * 180) / PI) % 180) + 180) % 180; s.set(a); update(); });
  update();
};

const problem = (host) => board(host, {
  title: "A loop antenna with five turns", h: 280,
  art: (n) => `${coil(5, 84, 200, 130)}<path class="size is-tone tone-q" d="M300 46V214M294 46h12M294 214h12"/>${label(314, 130, "0.25 m", { at: "start", cls: "tone-q strong" })}${label(96, 130, "$N$ = 5", { cls: "strong" })}${n >= 3 ? label(200, 252, n >= 4 ? "5² × 4.68 = 117 Ω" : "One turn: 4.68 Ω", { cls: "tone-p strong" }) : ""}`,
  rows: [["N", "5", 0], ["D", "0.25\\,\\mathrm{m}", 0], ["f", "150\\,\\mathrm{MHz}", 0], ["A", "0.049\\,\\mathrm{m^2}", 1], ["\\lambda", "2\\,\\mathrm{m}", 2], ["R_r", "4.68\\,\\Omega", 3], ["R_N", "117\\,\\Omega", 4]],
});

if (typeof document !== "undefined") mount({ size, rr, seek, problem });
