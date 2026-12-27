import { animate, button, choose, drag, frame, mount, slider } from "../lib/ui.js";
import { arrow, canvas, cell, charge, dot, gap, label, lamp, minus, place, plus, resistor, vsource, wire } from "../lib/draw.js";
import { plot } from "../lib/plot.js";
import { num, numTex, si, siTex } from "../lib/format.js";
import { solve } from "../lib/solve.js";

const GREY = (s) => `\\textcolor{#a8937f}{${s}}`;

/* A walk around one loop. Potential rises in the source and falls in each resistor. */
export const loopVolts = (V, r) => { const i = V / r.reduce((a, b) => a + b, 0); return { i, v: r.map((x) => x * i) }; };
/** Potential after walking s of the 4 sides, clockwise from the bottom left corner */
export const potentialAt = (s, V, v) => {
  const steps = [V, -v[0], -v[1], -v[2]];
  let p = 0;
  for (let k = 0; k < 4; k += 1) p += steps[k] * Math.min(1, Math.max(0, (s - k - 0.36) / 0.28));
  return p;
};
const walk = (host) => {
  const f = frame(host, "circuit climb");
  const c = canvas(f.pane.circuit, 400, 300, "A loop with one source and three resistors, and a point walking around it");
  const g = plot(f.pane.climb, { title: "Potential along the walk" });
  const corners = [[90, 250], [90, 50], [320, 50], [320, 250], [90, 250]];
  const q = charge(c.flow, "M90 250V50H320V250Z", { cls: "tone-i" });
  let [V, r, cw, s, going] = [12, [1, 2, 3], true, 1.9, false];
  const update = () => {
    const { i, v } = loopVolts(V, r);
    const at = cw ? s : 4 - s;
    const k = Math.min(3, Math.floor(at));
    const [px, py] = [0, 1].map((d) => corners[k][d] + (corners[k + 1][d] - corners[k][d]) * (at - k));
    const here = potentialAt(at, V, v);
    const near = [0, 1, 2, 3].find((n) => Math.abs(at - n - 0.5) <= 0.16);
    c.draw(`${wire("M90 250V50H320V250Z")}${gap(205, 50, 0)}${gap(320, 150, 90)}${gap(205, 250, 0)}<circle class="gap-fill" cx="90" cy="150" r="18"/>`, `${vsource(90, 150, -90, near === 0 ? "is-on" : "")}${label(60, 150, si(V, "V"), { at: "end", cls: "tone-v strong" })}
      ${resistor(205, 50, 0, near === 1 ? "is-on" : "")}${label(205, 76, `$v_1$ = ${si(v[0], "V")}`, { cls: "tone-v strong" })}${plus(166, 34)}${minus(244, 34)}
      ${resistor(320, 150, 90, near === 2 ? "is-on" : "")}${label(302, 150, `$v_2$ = ${si(v[1], "V")}`, { at: "end", cls: "tone-v strong" })}${plus(340, 112)}${minus(340, 188)}
      ${resistor(205, 250, 0, near === 3 ? "is-on" : "")}${label(205, 224, `$v_3$ = ${si(v[2], "V")}`, { cls: "tone-v strong" })}${plus(244, 268)}${minus(166, 268)}
      ${label(205, 22, `${num(r[0])} Ω`)}${label(344, 150, `${num(r[1])} Ω`, { at: "start" })}${label(205, 280, `${num(r[2])} Ω`)}
      <path class="turn" d="${cw ? "M186 164a22 22 0 1 1 32 8m-3 -9l3 9l9 -3" : "M224 164a22 22 0 1 0 -32 8m3 -9l-3 9l-9 -3"}"/><circle class="walker" cx="${px}" cy="${py}" r="9"/>`);
    const line = Array.from({ length: 201 }, (_, n) => { const x = n / 50; return [x, potentialAt(cw ? x : 4 - x, V, v)]; });
    const names = cw ? ["Source", "$R_1$", "$R_2$", "$R_3$"] : ["$R_3$", "$R_2$", "$R_1$", "Source"];
    g.draw({ x: { lo: 0, hi: 4, name: "", by: 9 }, y: { lo: 0, hi: 25, name: "Potential (V)", by: 5 }, marks: [
      { line, tone: "v" }, { hline: here }, { point: [s, here], tone: "v", drag: true }, ...names.map((n, j) => ({ text: n, at: [j + 0.5, 0], dy: 16 })), { text: si(here, "V"), at: [s, here], dx: s > 3.3 ? -14 : 14, dy: -14, anchor: s > 3.3 ? "end" : "start", cls: "strong halo" }] });
    // like the book: each voltage gets the sign that the walk meets first
    const terms = cw ? [`-\\cv{${numTex(V)}}`, ...v.map((x) => `+\\cv{${numTex(x)}}`)] : [`-\\cv{${numTex(v[2])}}`, `-\\cv{${numTex(v[1])}}`, `-\\cv{${numTex(v[0])}}`, `+\\cv{${numTex(V)}}`];
    f.live(`${terms.map((t, j) => (s >= j + 0.64 ? t : GREY(t.replace(/\\cv\{([^}]*)\}/, "$1")))).join("\\;")}\\;${s > 3.99 ? "= 0" : GREY("= 0")}`);
    f.say(s > 3.99 || s < 0.01 ? "Back where you started, at the same potential. The rises and the drops cancel." : "Each voltage gets the sign you meet first on the way round.");
    q.speed = i * 16;
    f.reach(Math.abs(v[1] - V / 2) < 1e-9, Math.abs(here - 8) < 0.35 && !going);
  };
  const pos = slider(f.controls, { label: "Walk", name: "Position on the loop", min: 0, max: 4, step: 0.02, value: s, show: (x) => `${Math.round(x * 25)}%`, on: (x) => { s = x; going = false; update(); } });
  choose(f.controls, { name: "Direction", value: true, options: [[true, "Clockwise"], [false, "Counterclockwise"]], on: (x) => { cw = x; update(); } });
  button(f.controls, "Walk the whole loop", () => { s = 0; going = true; });
  slider(f.controls, { label: "Source, $\\cv{V_s}$", name: "Source voltage", min: 1, max: 24, step: 1, value: V, tone: "v", show: (x) => si(x, "V"), on: (x) => { V = x; update(); } });
  [0, 1, 2].forEach((k) => slider(f.controls, { label: `$R_${k + 1}$`, name: `Resistance ${k + 1}`, min: 1, max: 6, step: 1, value: r[k], show: (x) => si(x, "Ω"), on: (x) => { r[k] = x; update(); } }));
  drag(g.svg, (x) => { s = Math.min(4, Math.max(0, Math.round(g.x(x) * 50) / 50)); going = false; pos.set(s); update(); });
  update();
  animate(host, (dt) => {
    q.step(dt);
    if (going) { s = Math.min(4, s + dt * 0.8); if (s >= 4) going = false; pos.set(s); update(); }
  }, { always: true });
};

/* Three loops in one circuit */
export const twoLoops = (V1, V2) => solve([
  { id: "V1", type: "V", from: "a", to: "o", value: V1 }, { id: "R1", type: "R", from: "a", to: "b", value: 2 }, { id: "R3", type: "R", from: "b", to: "o", value: 4 },
  { id: "R2", type: "R", from: "b", to: "d", value: 4 }, { id: "V2", type: "V", from: "d", to: "o", value: V2 }], "o");
const loops = (host) => {
  const f = frame(host, "circuit", "is-single");
  const c = canvas(f.pane.circuit, 460, 300, "Two sources and three resistors that form three loops");
  let [V1, V2, pick] = [12, 4, "left"];
  const LOOP = { left: "M70 250V60H230V250Z", right: "M230 250V60H390V250Z", outer: "M70 250V60H390V250Z" };
  const flow = [["M230 250H70V60H230", (s) => s.R1.i], ["M230 60V250", (s) => s.R3.i], ["M230 60H390V250H230", (s) => s.R2.i]].map(([d, of]) => ({ q: charge(c.flow, d, { cls: "tone-i" }), of }));
  const update = () => {
    const s = twoLoops(V1, V2).part;
    const [v1, v2, v3] = [s.R1.v, s.R2.v, s.R3.v].map((x) => (Math.abs(x) < 1e-9 ? 0 : x));
    c.draw(`<path class="loop-glow" d="${LOOP[pick]}"/>${wire("M70 60H390V250H70ZM230 60V250")}${gap(150, 60, 0)}${gap(310, 60, 0)}${gap(230, 155, 90)}<circle class="gap-fill" cx="70" cy="155" r="18"/><circle class="gap-fill" cx="390" cy="155" r="18"/>`, `${vsource(70, 155)}${label(42, 155, si(V1, "V"), { at: "end", cls: "tone-v strong" })}${vsource(390, 155)}${label(418, 155, si(V2, "V"), { at: "start", cls: "tone-v strong" })}
      ${resistor(150, 60)}${label(150, 84, "2 Ω")}${plus(114, 42)}${minus(186, 42)}${label(150, 30, `$v_1$ = ${si(v1, "V")}`, { cls: "tone-v strong" })}
      ${resistor(310, 60)}${label(310, 84, "4 Ω")}${plus(274, 42)}${minus(346, 42)}${label(310, 30, `$v_2$ = ${si(v2, "V")}`, { cls: "tone-v strong" })}
      ${resistor(230, 155, 90)}${label(214, 155, "4 Ω", { at: "end" })}${plus(248, 118)}${minus(248, 192)}${label(246, 155, `$v_3$ = ${si(v3, "V")}`, { at: "start", cls: "tone-v strong" })}${dot(230, 60)}${dot(230, 250)}`);
    const n = (x) => (x < 0 ? `(${numTex(x)})` : numTex(x));
    const T = { left: ["-V_1 + v_1 + v_3", `-${n(V1)} + ${n(v1)} + ${n(v3)}`], right: ["-v_3 + v_2 + V_2", `-${n(v3)} + ${n(v2)} + ${n(V2)}`], outer: ["-V_1 + v_1 + v_2 + V_2", `-${n(V1)} + ${n(v1)} + ${n(v2)} + ${n(V2)}`] }[pick];
    f.live(`\\cv{${T[0]}} = 0`, `${T[1]} = 0\\ \\mathrm{V}`);
    f.say(pick === "outer" ? "$v_3$ is missing. Add the left and the right equations and it cancels, so this loop tells you nothing new." : v2 < 0 && pick === "right" ? "$v_2$ is negative, so the current really flows from the right source to the middle. The equation still works." : "Follow the band clockwise from the bottom and write each voltage with the sign you meet first.");
    flow.forEach(({ q, of }) => { q.speed = of(s) * 18; });
    f.reach(pick === "outer", v2 === 0);
  };
  choose(f.controls, { name: "Loop", value: pick, options: [["left", "Left loop"], ["right", "Right loop"], ["outer", "Outer loop"]], on: (x) => { pick = x; update(); } });
  slider(f.controls, { label: "Left source, $\\cv{V_1}$", name: "Left source", min: 0, max: 24, step: 1, value: V1, tone: "v", show: (x) => si(x, "V"), on: (x) => { V1 = x; update(); } });
  slider(f.controls, { label: "Right source, $\\cv{V_2}$", name: "Right source", min: 0, max: 24, step: 1, value: V2, tone: "v", show: (x) => si(x, "V"), on: (x) => { V2 = x; update(); } });
  update();
  animate(host, (dt) => flow.forEach(({ q }) => q.step(dt)));
};

/* Three cells in a torch, each one can be turned around */
const cells = (host) => {
  const f = frame(host, "torch stairs");
  const c = canvas(f.pane.torch, 400, 300, "Three cells in series with a lamp");
  const g = plot(f.pane.stairs, { title: "Potential after each cell" });
  const q = charge(c.flow, "M60 220V70H340V220Z", { cls: "tone-i" });
  const way = [1, 1, 1];
  const buttons = [];
  const update = () => {
    const total = 1.5 * way.reduce((a, b) => a + b, 0);
    c.draw(`${wire("M60 220V70H340V220Z")}${[120, 200, 280].map((x) => `<rect class="gap-solid" x="${x - 5}" y="214" width="10" height="12"/>`).join("")}`, `${lamp(200, 70, (total / 4.5) ** 2)}
      ${[120, 200, 280].map((x, k) => cell(x, 220, way[k] > 0 ? 0 : 180) + plus(x + 20 * way[k], 200) + minus(x - 20 * way[k], 200) + label(x, 250, "1.5 V", { cls: "tone-v" })).join("")}${label(200, 134, total ? `${si(Math.abs(total), "V")} across the lamp` : "The lamp is off", { cls: "strong" })}
      ${total ? arrow(270, 70, total > 0 ? 180 : 0) : ""}${label(46, 236, "$a$")}${label(354, 236, "$b$")}`);
    let p = 0;
    const steps = [[0, 0], [0.5, 0]];
    way.forEach((w, k) => { p += 1.5 * w; steps.push([k + 0.5, p], [Math.min(k + 1.5, 3.4), p]); });
    g.draw({ x: { lo: 0, hi: 3.5, name: "", by: 9 }, y: { lo: -5, hi: 5, name: "Potential from $a$ to $b$ (V)", by: 1.5 }, marks: [{ line: steps, tone: "v", cls: "is-strong" }, { point: [3.4, p], tone: "v" }, ...[1, 2, 3].map((k) => ({ text: `Cell ${k}`, at: [k - 0.5, -5], dy: 14 }))] });
    f.live(`\\cv{v_{ba}} = ${way.map((w, k) => `${w > 0 ? (k ? "+" : "") : "-"}1.5`).join(" ")} = \\cv{${numTex(total)}\\,\\mathrm{V}}`);
    f.say(total === 4.5 ? "All three push the same way, so their voltages add." : `A cell that faces the other way takes its voltage off.${total < 0 ? " Two against one win, and the current turns around." : ""}`);
    q.speed = -total * 16;
    buttons.forEach((b, k) => b.setAttribute("aria-pressed", String(way[k] < 0)));
    f.reach(total === 1.5, total < 0);
  };
  [0, 1, 2].forEach((k) => buttons.push(button(f.controls, `Turn cell ${k + 1} around`, () => { way[k] *= -1; update(); })));
  update();
  animate(host, (dt) => q.step(dt));
};

/* Worked problem: two sources against each other */
const problem = (host) => {
  const f = frame(host, "circuit", "is-single");
  const c = canvas(f.pane.circuit, 440, 300, "A 24 volt and a 6 volt source in one loop with two resistors");
  const loop = "M90 250V60H340V250Z";
  const q = charge(c.flow, loop, { cls: "tone-i" });
  q.speed = 34;
  const step = (n) => {
    q.show(n >= 3);
    c.draw(`${n === 1 ? `<path class="loop-glow" d="${loop}"/>` : ""}${wire(loop)}${gap(215, 60, 0)}${gap(215, 250, 0)}<circle class="gap-fill" cx="90" cy="155" r="18"/><circle class="gap-fill" cx="340" cy="155" r="18"/>`, `${vsource(90, 155)}${label(62, 155, "24 V", { at: "end", cls: "tone-v strong" })}${vsource(340, 155)}${label(368, 155, "6 V", { at: "start", cls: "tone-v strong" })}
      ${resistor(215, 60)}${label(215, 84, "4 Ω")}${plus(174, 42)}${minus(256, 42)}${label(215, 32, n >= 4 ? "$v_1$ = 8 V" : "$v_1$", { cls: "tone-v strong" })}
      ${resistor(215, 250)}${label(215, 226, "5 Ω")}${plus(256, 268)}${minus(174, 268)}${label(215, 280, n >= 4 ? "$v_2$ = 10 V" : "$v_2$", { cls: "tone-v strong" })}
      ${arrow(120, 60, 0)}${label(120, 36, n >= 3 ? "$i$ = 2 A" : "$i$", { cls: "tone-i strong" })}
      ${n >= 5 ? label(116, 190, "\u221248 W", { at: "start", cls: "tone-p strong" }) + label(314, 190, "+12 W", { at: "end", cls: "tone-p strong" }) + label(215, 106, "+16 W", { cls: "tone-p strong" }) + label(215, 204, "+20 W", { cls: "tone-p strong" }) : ""}`);
  };
  step(0);
  animate(host, (dt) => q.step(dt));
  return { step };
};

if (typeof document !== "undefined") mount({ walk, loops, cells, problem });
