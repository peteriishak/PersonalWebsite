import { frame, mount, slider } from "../../ee/lib/ui.js";
import { canvas, label } from "../../ee/lib/draw.js";
import { plot } from "../../ee/lib/plot.js";
import { num, numTex } from "../../ee/lib/format.js";
import { polar } from "../lib/polar.js";
import { circle, curve, solid } from "../lib/solid.js";
import { board, spring } from "../lib/kit.js";
import { PI, dB, helixBeam, helixGain, helixMode, helixWidth, rad, short } from "../lib/model.js";

const shape = (host) => {
  const f = frame(host, "ball", "is-single");
  const s = solid(f.pane.ball, { w: 560, h: 380, title: "A helical antenna on its ground plate", zoom: 40, pitch: 0.28, cy: 350 });
  let [D, S, N] = [1.5, 0.5, 5];
  const update = () => {
    const L = N * S;
    const k = Math.min(300 / (L + D * 0.4), 170 / D) / 40;
    const [r, p] = [(D / 2) * k, S * k];
    const top = 2.5 * p <= L * k ? 2 : 1;
    s.draw({
      faces: [{ quads: Array.from({ length: 32 }, (_, i) => { const a = [i, i + 1].map((j) => (j * PI) / 16); return [[0, 0, 0], [1.35 * r * Math.cos(a[0]), 1.35 * r * Math.sin(a[0]), 0], [1.35 * r * Math.cos(a[1]), 1.35 * r * Math.sin(a[1]), 0], [0, 0, 0]]; }), tone: "soft", alpha: 0.35 }],
      lines: [{ pts: circle(1.35 * r), tone: "soft", width: 1.5 }, { pts: curve((t) => [r * Math.cos(2 * PI * N * t), r * Math.sin(2 * PI * N * t), L * k * t], N * 40), tone: "i", width: 4 },
        { pts: [[-r, 0, L * k * 1.05], [r, 0, L * k * 1.05]], tone: "q", width: 2 }, ...(N > 1 ? [{ pts: [[r * 1.5, 0, (top - 1) * p], [r * 1.5, 0, top * p]], tone: "q", width: 2 }] : [])],
      texts: [{ at: [0, 0, L * k * 1.05], text: `D = ${num(D)} m`, tone: "q", strong: true, dy: -16 }, { at: [r * 1.5, 0, (top - 0.5) * p], text: `S = ${num(S)} m`, tone: "q", strong: true, dx: 10, align: "left" }],
    });
    f.live(`C = \\pi D = ${numTex(PI * D)}\\,\\mathrm{m},\\qquad \\text{length} = N\\,S = ${N}\\times${numTex(S)} = ${numTex(L)}\\,\\mathrm{m}`);
    f.reach(D === 1 && S === 0.75 && N === 10);
  };
  slider(f.controls, { label: "Diameter, $\\cq{D}$", name: "Diameter", min: 0.25, max: 2, step: 0.25, value: D, tone: "q", show: (x) => `${x} m`, on: (x) => { D = x; update(); } });
  slider(f.controls, { label: "Pitch, $\\cq{S}$", name: "Pitch", min: 0.25, max: 1.5, step: 0.25, value: S, tone: "q", show: (x) => `${x} m`, on: (x) => { S = x; update(); } });
  slider(f.controls, { label: "Number of turns, $N$", name: "Number of turns", min: 1, max: 15, step: 1, value: N, tone: "i", show: String, on: (x) => { N = x; update(); } });
  update();
};

const modes = (host) => {
  const f = frame(host, "scene round");
  const c = canvas(f.pane.scene, 400, 340, "A helix next to one wavelength");
  const p = polar(f.pane.round, { title: "The pattern, with the axis of the helix pointing up" });
  const N = 6;
  let mhz = 180;
  const update = () => {
    const x = mhz / 300; // the helix is 1 m around
    const mode = helixMode(x);
    const beamy = helixBeam(N, 0.25 * x);
    const w = mode === "normal" ? 0 : mode === "axial" ? 1 : Math.min(1, Math.max(0, (x - 0.4) / 0.35));
    const lam = 300 / mhz;
    const k = 100;
    const len = Math.min(300, lam * k);
    c.draw("", `${spring(240, 290, 32, 25 * 1.4, N)}<path class="size is-tone tone-q" d="M70 ${320 - len}V320M64 320h12${lam * k <= 300 ? `M64 ${320 - len}h12` : ""}"/>${lam * k > 300 ? `<path class="ink" d="M70 8l-6 12h12z"/>` : ""}${label(88, 320 - len / 2, `λ = ${num(lam)} m`, { at: "start", cls: "tone-q strong" })}${label(300, 180, "1 m around", { at: "start" })}`);
    p.draw({ rings: [1, 0.5], bare: true, marks: [{ fn: (t) => (1 - w) * short(t) + w * beamy(Math.abs(t)), tone: "p", cls: mode === "between" ? "is-dash" : "" }], over: `${label(200, 24, "along the axis")}` });
    f.live(`\\frac{C}{\\cq{\\lambda}} = \\frac{1\\,\\mathrm{m}}{${numTex(lam)}\\,\\mathrm{m}} = ${numTex(x)}`);
    f.say({ normal: "**Normal mode.** Much smaller than the wavelength. It radiates to the sides, like a short dipole.", between: x < 1 ? "Neither one nor the other. The helix is too large for normal mode and too small for axial mode." : "Too large now. The clean beam falls apart, so this isn't used.", axial: "**Axial mode.** Once around is about one wavelength. All turns add up along the axis." }[mode]);
    f.reach(mode === "normal", mode === "axial");
  };
  slider(f.controls, { label: "Frequency, $f$", name: "Frequency", min: 20, max: 440, step: 10, value: mhz, show: (x) => `${x} MHz`, on: (x) => { mhz = x; update(); } });
  update();
};

const design = (host) => {
  const f = frame(host, "round graph");
  const p = polar(f.pane.round, { title: "The beam of the helix", h: 320, cy: 252, R: 190 });
  const g = plot(f.pane.graph, { h: 320, title: "Gain against the number of turns" });
  let [N, c, S] = [5, 1, 0.25];
  const update = () => {
    const q = { C: c, S, N, lam: 1 };
    const [G, W] = [helixGain(q), helixWidth(q)];
    const e = Math.log(0.5) / Math.log(Math.cos(rad(W / 2)));
    p.draw({ bare: true, rings: [1], marks: [{ fn: (t) => (Math.cos(t) > 0 ? Math.cos(t) ** e : 0), from: -90, to: 90, tone: "p" }, { ray: -W / 2, tone: "v" }, { ray: W / 2, tone: "v" }, { arc: [-W / 2, W / 2], at: 0.62, tone: "v", text: `${num(W)}°`, where: 0 }], over: `${label(200, 40, `${num(dB(G))} dB`, { cls: "tone-p strong halo" })}` });
    g.draw({ x: { lo: 0, hi: 20, name: "Turns, $N$", by: 5 }, y: { lo: 0, hi: 100, name: "$G_P$", by: 20 }, marks: [{ line: { fn: (n) => helixGain({ ...q, N: n }) }, tone: "p" }, { guide: [N, G], tone: "p" }, { point: [N, G], tone: "p" }] });
    f.live(`G_P = \\frac{15NC^2S}{\\cq{\\lambda}^3} = 15\\times${N}\\times${numTex(c)}^2\\times${numTex(S)} = \\cp{${numTex(G)}} = ${numTex(dB(G))}\\,\\mathrm{dB}`);
    f.reach(dB(G) >= 16, W < 25);
  };
  slider(f.controls, { label: "Number of turns, $N$", name: "Number of turns", min: 3, max: 20, step: 1, value: N, tone: "i", show: String, on: (x) => { N = x; update(); } });
  slider(f.controls, { label: "Circumference, $\\cq{C}$", name: "Circumference in wavelengths", min: 0.8, max: 1.3, step: 0.05, value: c, tone: "q", show: (x) => `${num(x)} λ`, on: (x) => { c = x; update(); } });
  slider(f.controls, { label: "Pitch, $\\cq{S}$", name: "Pitch in wavelengths", min: 0.15, max: 0.25, step: 0.01, value: S, tone: "q", show: (x) => `${num(x)} λ`, on: (x) => { S = x; update(); } });
  update();
};

const problem = (host) => board(host, {
  title: "A helical antenna with ten turns", h: 300,
  art: (n) => `${spring(170, 254, 34, 19, 10)}${label(226, 160, "10 turns", { at: "start", cls: "strong" })}${label(170, 292, n >= 1 ? "$C$ = π m, $S$ = 0.75 m" : "$D$ = 1 m", { cls: "tone-q strong" })}${n >= 3 ? label(290, 60, "16 dB", { cls: "tone-p strong" }) : ""}${n >= 4 ? `<path class="lobe tone-p" d="M170 54L142 6Q170 -8 198 6Z"/>${label(290, 34, "31.4° wide", { cls: "strong" })}` : ""}`,
  rows: [["D", "1\\,\\mathrm{m}", 0], ["N", "10", 0], ["\\lambda", "3\\,\\mathrm{m}", 1], ["C", "\\pi\\,\\mathrm{m}", 1], ["S", "0.75\\,\\mathrm{m}", 1], ["G_P", "41.1", 2], ["G_P", "16\\,\\mathrm{dB}", 3], ["BW", "31.4^\\circ", 4]],
});

if (typeof document !== "undefined") mount({ shape, modes, design, problem });
