// Circuits and waveforms, drawn as SVG with the maths laid over them as real text.
// Colours mean the same everywhere: orange is transistor or Mode 1, blue is diode or Mode 2, green is the total current.
// diagram(kind, state) gives { root, set(state) }. Moving over a waveform picks the mode at that moment.

import { INVERTER, inverter, onOff, phase } from "./values.js";
import { inline, num, text } from "./maths.js";

const W = 400;
const DEG = 180 / Math.PI;
const lb = (x, y, tex, cls = "") => ({ x, y, tex, cls });
const paint = (host, h, svg, labels) => {
  host.style.aspectRatio = `${W} / ${h}`;
  host.innerHTML = `<svg viewBox="0 0 ${W} ${h}" aria-hidden="true">${svg}</svg>${labels.map((l) => `<span class="lb ${l.cls}" style="left:${(100 * l.x) / W}%;top:${(100 * l.y) / h}%">${inline(l.tex)}</span>`).join("")}`;
};

/* ------------------------------------------------------------- symbols */

const tone = (on) => (on ? ` on-${on}` : "");
const gap = (x, y, w, h) => `<rect class="gap" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const turn = (x, y, deg, inner) => `<g transform="translate(${x} ${y}) rotate(${deg})">${inner}</g>`;
/** Each symbol is drawn along the x axis around 0,0 and then turned */
const S = {
  switch: (x, y, deg, on) => turn(x, y, deg, `${gap(-16, -4, 32, 8)}<path class="sym${tone(on)}" d="${on ? "M-16 0H16" : "M-16 0 13 -13"}"/><circle class="dot${tone(on)}" cx="-16" r="3"/><circle class="dot${tone(on)}" cx="16" r="3"/>`),
  diode: (x, y, deg, on) => turn(x, y, deg, `<path class="sym fill${tone(on)}" d="M-8 -8 8 0-8 8Z"/><path class="sym${tone(on)}" d="M8 -9V9"/>`),
  thyristor: (x, y, deg, on) => turn(x, y, deg, `<path class="sym fill${tone(on)}" d="M-8 -8 8 0-8 8Z"/><path class="sym${tone(on)}" d="M8 -9V9M8 0 16 9"/>`),
  resistor: (x, y, deg) => turn(x, y, deg, `<rect class="sym body" x="-20" y="-8" width="40" height="16" rx="2"/>`),
  inductor: (x, y, deg) => turn(x, y, deg, `${gap(-24, -4, 48, 8)}<path class="sym" d="M-24 0${"a6 7 0 0 1 12 0".repeat(4)}"/>`),
  capacitor: (x, y, deg) => turn(x, y, deg, `${gap(-4, -4, 8, 8)}<path class="sym" d="M-4 -12V12M4 -12V12"/>`),
  dc: (x, y) => `<circle class="sym body" cx="${x}" cy="${y}" r="17"/><path class="sym thin" d="M${x - 4} ${y - 8}h8M${x} ${y - 12}v8M${x - 4} ${y + 8}h8"/>`,
  ac: (x, y) => `<circle class="sym body" cx="${x}" cy="${y}" r="17"/><path class="sym thin" d="M${x - 9} ${y}q4.500-12 9 0t9 0"/>`,
};

/** wires: [path in the direction of the current, tone or ""]. The grey net is drawn first, the live path over it. */
const circuit = (net, live, parts) => `<path class="wire" d="${net}"/>${live.filter(([d]) => d).map(([d, t]) => `<path class="flow on-${t}" d="${d}"/><path class="dash" d="${d}"/>`).join("")}${parts.join("")}`;

/* ----------------------------------------------------------- waveforms */

const [LEFT, RIGHT] = [54, 390];
/**
 * rows: { tex, h, lo, hi, lines: [{ pts, tone, dash }], marks: [{ v, tex }] }  shade: [{ from, to, tone, tex, on }]
 * All rows share one time axis from 0 to `end`. Returns the height, so the frame can follow.
 */
const waves = (host, { rows, end, ticks, shade = [] }) => {
  const X = (t) => LEFT + ((RIGHT - LEFT) * t) / end;
  const top = shade.some((s) => s.tex) ? 24 : 6;
  const bottom = top + rows.reduce((s, row) => s + row.h, 0);
  const labels = [];
  let svg = "";
  for (const s of shade) {
    svg += `<rect class="shade on-${s.tone}${s.on ? " is-now" : ""}" x="${X(s.from)}" y="${top - 2}" width="${X(s.to) - X(s.from)}" height="${bottom - top + 2}"/>`;
    if (s.tex) labels.push(lb((X(s.from) + X(s.to)) / 2, 11, s.tex, `mid cap on-${s.tone}${s.on ? " is-now" : ""}`));
  }
  for (const t of ticks) svg += `<path class="tick" d="M${X(t.t)} ${top}V${bottom}"/>`;
  let y0 = top;
  for (const row of rows) {
    const pad = 9;
    const Y = (v) => y0 + pad + ((row.hi - v) / (row.hi - row.lo)) * (row.h - 2 * pad);
    if (row.lo <= 0 && row.hi >= 0) svg += `<path class="axis" d="M${LEFT} ${Y(0)}H${RIGHT}"/>`;
    for (const m of row.marks || []) {
      svg += `<path class="mark" d="M${LEFT} ${Y(m.v)}H${RIGHT}"/>`;
      if (m.tex) labels.push(lb(LEFT - 5, Y(m.v), m.tex, "end small"));
    }
    for (const l of row.lines) svg += `<path class="trace on-${l.tone || "ink"}${l.dash ? " is-dash" : ""}" d="M${l.pts.map(([t, v]) => `${X(t).toFixed(2)} ${Y(v).toFixed(2)}`).join("L")}"/>`;
    labels.push(lb(4, y0 + (row.marks?.some((m) => m.tex) ? 8 : row.h / 2), row.tex, "start"));
    y0 += row.h;
  }
  for (const t of ticks) labels.push(lb(X(t.t), bottom + 11, t.tex, "mid small"));
  paint(host, bottom + 22, svg, labels);
};
const steps = (list) => list.flatMap(([a, b, v]) => [[a, v], [b, v]]);
const curve = (from, to, f, n = 160) => Array.from({ length: n + 1 }, (_, i) => { const t = from + ((to - from) * i) / n; return [t, f(t)]; });

/* ------------------------------------------------------------ controls */

const make = (tag, cls, html = "") => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const choose = (name, options, on) => {
  const root = make("div", "choose");
  root.setAttribute("role", "group");
  root.setAttribute("aria-label", name);
  for (const [value, label, t] of options) {
    const b = make("button", `chip${t ? ` on-${t}` : ""}`, text(label));
    b.type = "button";
    b.dataset.value = value;
    b.addEventListener("click", () => on(value));
    root.append(b);
  }
  return { root, set: (v) => { for (const b of root.children) b.setAttribute("aria-pressed", String(b.dataset.value === String(v))); } };
};
const slide = (name, tex, min, max, step, show, on) => {
  const root = make("label", "slide");
  const out = make("output");
  const input = Object.assign(document.createElement("input"), { type: "range", min, max, step });
  input.setAttribute("aria-label", name);
  input.addEventListener("input", () => on(Number(input.value)));
  root.append(make("span", "", inline(tex)), input, out);
  return { root, set: (v) => { input.value = v; out.innerHTML = inline(show(v)); input.style.setProperty("--fill", `${(100 * (v - min)) / (max - min)}%`); } };
};

/* ------------------------------------------------------------ drawings */

const PAIRS = {
  Q1Q2: { tone: "q", tex: "Q_1 Q_2", name: "$Q_1$, $Q_2$" }, D1D2: { tone: "d", tex: "D_1 D_2", name: "$D_1$, $D_2$" },
  Q3Q4: { tone: "q", tex: "Q_3 Q_4", name: "$Q_3$, $Q_4$" }, D3D4: { tone: "d", tex: "D_3 D_4", name: "$D_3$, $D_4$" },
};
export const pairName = (p) => PAIRS[p].name;

const chopperCircuit = (host, one, two, half, at) => {
  const net = "M50 100V30H300V120M300 120V170H50V100M130 30V66H210V30";
  const live = at === 1 ? [["M50 83V30H300V170H50V117", "q"]] : at === 2 ? [["M50 117V170H300V30H210V66H130V30H50V83", half ? "d" : "q"]] : [];
  paint(host, 190, circuit(net, live, [S.ac(50, 100), S.thyristor(170, 30, 0, at === 1 && "q"), (half ? S.diode : S.thyristor)(170, 66, 180, at === 2 && (half ? "d" : "q")), S.resistor(300, 100, 90)]),
    [lb(74, 100, "v_s", "start"), lb(170, 11, one, "mid"), lb(170, 88, two, "mid"), lb(314, 100, "R", "start"), lb(332, 100, "v_o", "start")]);
};

const bridgeCircuit = (host, at, rlc) => {
  const D = rlc ? "M100 30V120H140M100 120V210M300 120H340V30M340 120V210M300 30H340M300 210H340" : "";
  const net = `M30 120V30H300V210H30V120M140 30V210M140 120H300${D}`;
  const live = {
    Q1Q2: "M30 103V30H140V120H300V210H30V137", Q3Q4: "M30 103V30H300V120H140V210H30V137",
    D1D2: "M30 137V210H340V120H300H140H100V30H30V103", D3D4: "M30 137V210H100V120H140H300H340V30H30V103",
  }[at];
  const on = (n) => at?.includes(`Q${n}`) && "q";
  const od = (n) => at?.includes(`D${n}`) && "d";
  const parts = [S.dc(30, 120), S.switch(140, 75, 90, on(1)), S.switch(140, 165, 90, on(4)), S.switch(300, 75, 90, on(3)), S.switch(300, 165, 90, on(2))];
  const labels = [lb(52, 120, "V_s", "start small"), lb(152, 60, "Q_1", "start"), lb(152, 150, "Q_4", "start"), lb(288, 60, "Q_3", "end"), lb(288, 150, "Q_2", "end")];
  if (rlc) {
    parts.push(S.diode(100, 75, -90, od(1)), S.diode(100, 165, -90, od(4)), S.diode(340, 75, -90, od(3)), S.diode(340, 165, -90, od(2)), S.resistor(172, 120, 0), S.inductor(222, 120, 0), S.capacitor(266, 120, 0));
    labels.push(lb(88, 75, "D_1", "end"), lb(88, 165, "D_4", "end"), lb(353, 75, "D_3", "start"), lb(353, 165, "D_2", "start"), lb(172, 101, "R", "mid"), lb(222, 101, "L", "mid"), lb(266, 97, "C", "mid"));
  } else {
    parts.push(S.resistor(220, 120, 0));
    labels.push(lb(220, 100, "R", "mid"));
  }
  const way = { Q1Q2: "\\xrightarrow{\\;i_o\\;}", D3D4: "\\xrightarrow{\\;i_o\\;}", Q3Q4: "\\xleftarrow{\\;i_o\\;}", D1D2: "\\xleftarrow{\\;i_o\\;}" }[at];
  if (way) labels.push(lb(220, 143, way, "mid"));
  paint(host, 240, circuit(net, live ? [[live, at[0] === "Q" ? "q" : "d"]] : [], parts), labels);
};

const buckCircuit = (host, mode) => {
  const live = mode === 1 ? [["M40 88V35H340V175H40V122", "q"]] : [["M165 175V35H340V175H165", "d"]];
  paint(host, 200, circuit("M40 105V35H340V175H40V105M165 35V175M285 35V175", live, [S.dc(40, 105), S.switch(105, 35, 0, mode === 1 && "q"), S.diode(165, 105, -90, mode === 2 && "d"), S.inductor(225, 35, 0), S.capacitor(285, 105, 90), S.resistor(340, 105, 90)]),
    [lb(64, 105, "V_s", "start"), lb(105, 54, "Q_1", "mid"), lb(149, 105, "D_m", "end"), lb(225, 16, "L", "mid"), lb(269, 105, "C", "end"), lb(355, 105, "V_a", "start"), lb(340, 20, "+", "mid small"), lb(340, 190, "-", "mid small")]);
};
const boostCircuit = (host, mode) => {
  const live = mode === 1 ? [["M40 88V35H165V175H40V122", "q"], ["M285 105V175H340V35H285V105", "g"]] : [["M165 35V175H340V35H165", "d"]];
  paint(host, 200, circuit("M40 105V35H340V175H40V105M165 35V175M285 35V175", live, [S.dc(40, 105), S.switch(105, 35, 0, mode === 1 && "q"), S.diode(225, 35, 180, mode === 2 && "d"), S.inductor(165, 105, 90), S.capacitor(285, 105, 90), S.resistor(340, 105, 90)]),
    [lb(64, 105, "V_s", "start"), lb(105, 54, "Q_1", "mid"), lb(225, 16, "D_m", "mid"), lb(180, 105, "L", "start"), lb(269, 105, "C", "end"), lb(355, 105, "V_a", "start"), lb(340, 20, "-", "mid small"), lb(340, 190, "+", "mid small")]);
};

/** Two periods of a regulator. i(t) is the capacitor current; its running sum is the ripple of v_C. */
const ripple = (k, i) => {
  const N = 400;
  const one = curve(0, 1, i, N);
  let sum = 0;
  const v = one.map(([t, c]) => { sum += c / N; return [t, sum]; });
  const mean = v.reduce((s, [, x]) => s + x, 0) / v.length;
  const size = Math.max(...v.map(([, x]) => Math.abs(x - mean)));
  const centred = v.map(([t, x]) => [t, (x - mean) / size]);
  return [...centred, ...centred.map(([t, x]) => [t + 1, x])];
};
const twice = (pts) => [...pts, ...pts.map(([t, v]) => [t + 1, v])];
const regulatorFrame = (k, mode) => ({
  end: 2, ticks: [{ t: 0, tex: "0" }, { t: k, tex: "kT" }, { t: 1, tex: "T" }, { t: 1 + k, tex: "T+kT" }, { t: 2, tex: "2T" }],
  shade: [0, 1].flatMap((p) => [{ from: p, to: p + k, tone: "q", on: mode === 1, tex: p ? "" : "\\text{Mode 1}" }, { from: p + k, to: p + 1, tone: "d", on: mode === 2, tex: p ? "" : "\\text{Mode 2}" }]),
});

const KINDS = {
  onoff: {
    start: { n: 3, m: 2, at: "on" },
    controls: (s, go) => [slide("Cycles on, n", "n", 1, 5, 1, String, (n) => go({ n })), slide("Cycles off, m", "m", 1, 5, 1, String, (m) => go({ m }))],
    sync: (s, [n, m]) => { n.set(s.n); m.set(s.m); },
    pick: (s, t) => ({ at: t % (s.n + s.m) < s.n ? "on" : "off" }), end: () => 10,
    draw: (s, top, low) => {
      chopperCircuit(top, "T_1", "T_2", false, s.at === "on" ? 1 : 0);
      const on = (t) => t % (s.n + s.m) < s.n;
      const sine = (t) => Math.sin(2 * Math.PI * t);
      const cycles = Array.from({ length: 10 }, (_, i) => i);
      waves(low, { end: 10, ticks: [{ t: 0, tex: "0" }, { t: s.n, tex: "n" }, { t: s.n + s.m, tex: "n+m" }],
        shade: cycles.filter(on).map((c) => ({ from: c, to: c + 1, tone: "q", on: s.at === "on" })),
        rows: [{ tex: "v_s", h: 58, lo: -1, hi: 1, lines: [{ pts: curve(0, 10, sine, 600) }] },
          { tex: "g", h: 36, lo: 0, hi: 1, lines: [{ tone: "q", pts: steps(cycles.map((c) => [c, c + 1, on(c) ? 1 : 0])) }] },
          { tex: "v_o", h: 58, lo: -1, hi: 1, lines: [{ tone: "q", pts: curve(0, 10, (t) => (on(Math.min(t, 9.999)) ? sine(t) : 0), 600) }] }] });
      const v = onOff(s.n, s.m);
      return [`k = \\frac{${s.n}}{${s.n + s.m}} = ${num(v.k)}, \\quad \\frac{V_o}{V_s} = \\sqrt{k} = ${num(v.vo)}, \\quad \\mathrm{PF} = ${num(v.pf)}`, s.at === "on" ? "On: whole cycles pass. $T_1$ carries the positive half, $T_2$ the negative one." : "Off: no gate signal, so the load is disconnected."];
    },
  },
  phase: {
    start: { alpha: 60, half: false, t: 100 },
    controls: (s, go) => [slide("Delay angle alpha", "\\alpha", 0, 180, 5, (a) => `${a}^\\circ`, (alpha) => go({ alpha })), choose("Circuit", [["false", "Full-wave, $T_1$ and $T_2$"], ["true", "Half-wave, $T_1$ and $D_1$"]], (v) => go({ half: v === "true" }))],
    sync: (s, [a, h]) => { a.set(s.alpha); h.set(s.half); },
    pick: (s, t) => ({ t }), end: () => 720,
    draw: (s, top, low) => {
      const passes = (t) => { const a = t % 360; return a < 180 ? (a >= s.alpha ? 1 : 0) : s.half || a - 180 >= s.alpha ? 2 : 0; };
      const at = passes(s.t);
      chopperCircuit(top, "T_1", s.half ? "D_1" : "T_2", s.half, at);
      const sine = (t) => Math.sin(t / DEG);
      const shade = [0, 360].flatMap((p) => [{ from: p + s.alpha, to: p + 180, tone: "q", on: at === 1 }, { from: p + 180 + (s.half ? 0 : s.alpha), to: p + 360, tone: s.half ? "d" : "q", on: at === 2 }]);
      const pulses = [0, 360].flatMap((p) => [p + s.alpha, ...(s.half ? [] : [p + 180 + s.alpha])]);
      const near = (t) => s.alpha > 0 && Math.abs(s.alpha - t) < 28;
      waves(low, { end: 720, shade, ticks: [...(near(0) || near(180) ? [] : [{ t: s.alpha, tex: "\\alpha" }]), { t: 0, tex: "0" }, { t: 180, tex: "\\pi" }, { t: 360, tex: "2\\pi" }, { t: 540, tex: "3\\pi" }, { t: 720, tex: "4\\pi" }],
        rows: [{ tex: "v_s", h: 58, lo: -1, hi: 1, lines: [{ pts: curve(0, 720, sine, 300) }] },
          { tex: "g", h: 36, lo: 0, hi: 1, lines: [{ tone: "q", pts: [[0, 0], ...pulses.filter((p) => p < 720).flatMap((p) => [[p, 0], [p, 1], [Math.min(p + 14, 720), 1], [Math.min(p + 14, 720), 0]]), [720, 0]] }] },
          { tex: "v_o", h: 58, lo: -1, hi: 1, lines: [{ pts: curve(0, 720, sine, 300), tone: "ghost", dash: true }, { tone: "q", pts: curve(0, 720, (t) => (passes(t) ? sine(t) : 0), 1440) }] }] });
      const v = phase(s.alpha, s.half);
      const does = at === 0 ? "Before $\\alpha$ both devices block, so $v_o = 0$." : at === 1 ? "$T_1$ conducts from $\\alpha$ to $\\pi$." : s.half ? "$D_1$ conducts for the whole negative half-cycle." : "$T_2$ conducts from $\\pi + \\alpha$ to $2\\pi$.";
      return [`\\alpha = ${s.alpha}^\\circ, \\quad \\frac{V_o}{V_s} = ${num(v.vo)}${s.half ? `, \\quad \\frac{V_{dc}}{V_s} = ${num(v.dc)}` : `, \\quad \\mathrm{PF} = ${num(v.pf)}`}`, does];
    },
  },
  bridge: {
    start: { at: "Q1Q2" },
    controls: (s, go) => [choose("Which pair is on", [["Q1Q2", "$Q_1$, $Q_2$ on", "q"], ["Q3Q4", "$Q_3$, $Q_4$ on", "q"]], (at) => go({ at }))],
    sync: (s, [a]) => a.set(s.at),
    pick: (s, t) => ({ at: t % 2 < 1 ? "Q1Q2" : "Q3Q4" }), end: () => 4,
    draw: (s, top, low) => {
      bridgeCircuit(top, s.at, false);
      const square = steps([[0, 1, 1], [1, 2, -1], [2, 3, 1], [3, 4, -1]]);
      const gate = (first) => steps([0, 1, 2, 3].map((i) => [i, i + 1, (i % 2 === 0) === first ? 1 : 0]));
      waves(low, { end: 4, ticks: [{ t: 0, tex: "0" }, { t: 1, tex: "T_0/2" }, { t: 2, tex: "T_0" }, { t: 3, tex: "3T_0/2" }, { t: 4, tex: "2T_0" }],
        shade: [0, 1, 2, 3].map((i) => ({ from: i, to: i + 1, tone: i % 2 ? "ink" : "q", tex: i % 2 ? "Q_3 Q_4" : "Q_1 Q_2", on: (i % 2 === 0) === (s.at === "Q1Q2") })),
        rows: [{ tex: "g_{1,2}", h: 34, lo: 0, hi: 1, lines: [{ pts: gate(true) }] }, { tex: "g_{3,4}", h: 34, lo: 0, hi: 1, lines: [{ pts: gate(false) }] },
          { tex: "v_o", h: 62, lo: -1, hi: 1, marks: [{ v: 1, tex: "V_s" }, { v: -1, tex: "-V_s" }], lines: [{ tone: "q", pts: square }] },
          { tex: "i_o", h: 50, lo: -1, hi: 1, lines: [{ tone: "g", pts: square }] }] });
      return [s.at === "Q1Q2" ? "v_o = +V_s, \\quad i_o = +V_s / R" : "v_o = -V_s, \\quad i_o = -V_s / R", s.at === "Q1Q2" ? "Current goes through the load from left to right." : "Current goes through the load from right to left."];
    },
  },
  buck: {
    start: { mode: 1, k: 0.42 },
    controls: (s, go) => [choose("Mode", [[1, "Mode 1, $Q_1$ on", "q"], [2, "Mode 2, $Q_1$ off", "d"]], (mode) => go({ mode }))],
    sync: (s, [a]) => a.set(s.mode),
    pick: (s, t) => ({ mode: t % 1 < s.k ? 1 : 2 }), end: () => 2,
    draw: (s, top, low) => {
      const { k, mode } = s;
      buckCircuit(top, mode);
      const tri = [[0, -1], [k, 1], [1, -1]];
      const iC = (t) => (t <= k ? -1 + (2 * t) / k : 1 - (2 * (t - k)) / (1 - k));
      waves(low, { ...regulatorFrame(k, mode), rows: [
        { tex: "v_D", h: 46, lo: 0, hi: 1, marks: [{ v: 1, tex: "V_s" }], lines: [{ pts: steps([[0, k, 1], [k, 1, 0], [1, 1 + k, 1], [1 + k, 2, 0]]) }] },
        { tex: "i_L", h: 60, lo: 1, hi: 3, marks: [{ v: 3, tex: "I_2" }, { v: 2, tex: "I_a" }, { v: 1, tex: "I_1" }], lines: [{ tone: "g", pts: twice(tri.map(([t, v]) => [t, v + 2])) }] },
        { tex: "i_C", h: 52, lo: -1, hi: 1, lines: [{ tone: "g", pts: twice(tri) }] },
        { tex: "v_C", h: 46, lo: -1, hi: 1, marks: [{ v: 0, tex: "V_a" }], lines: [{ pts: ripple(k, iC) }] }] });
      return [mode === 1 ? "v_L = V_s - V_a > 0" : "v_L = -V_a < 0", mode === 1 ? "Mode 1: $D_m$ blocks and $i_L$ climbs from $I_1$ to $I_2$." : "Mode 2: $D_m$ freewheels and $i_L$ falls from $I_2$ to $I_1$."];
    },
  },
  boost: {
    start: { mode: 1, k: 0.25 },
    controls: (s, go) => [choose("Mode", [[1, "Mode 1, $Q_1$ on", "q"], [2, "Mode 2, $Q_1$ off", "d"]], (mode) => go({ mode }))],
    sync: (s, [a]) => a.set(s.mode),
    pick: (s, t) => ({ mode: t % 1 < s.k ? 1 : 2 }), end: () => 2,
    draw: (s, top, low) => {
      const { k, mode } = s;
      boostCircuit(top, mode);
      // The sheet's own numbers: average 1.667 A, ripple 0.8 A, load 1.25 A
      const [lo, hi, Ia] = [1.267, 2.067, 1.25];
      const iC = (t) => (t <= k ? -Ia : hi - ((hi - lo) * (t - k)) / (1 - k) - Ia);
      waves(low, { ...regulatorFrame(k, mode), rows: [
        { tex: "v_L", h: 50, lo: -4, hi: 12, marks: [{ v: 12, tex: "V_s" }, { v: -4, tex: "V_a" }], lines: [{ pts: steps([[0, k, 12], [k, 1, -4], [1, 1 + k, 12], [1 + k, 2, -4]]) }] },
        { tex: "i_L", h: 56, lo: 0, hi, marks: [{ v: hi, tex: "I_2" }, { v: lo, tex: "I_1" }], lines: [{ tone: "g", pts: twice([[0, lo], [k, hi], [1, lo]]) }] },
        { tex: "i_{Q}", h: 50, lo: 0, hi, marks: [{ v: hi, tex: "I_p" }], lines: [{ tone: "q", pts: twice([[0, lo], [k, hi], [k, 0], [1, 0]]) }] },
        { tex: "i_C", h: 50, lo: -Ia, hi: hi - Ia, marks: [{ v: -Ia, tex: "-I_a" }], lines: [{ tone: "g", pts: twice([[0, -Ia], [k, -Ia], [k, hi - Ia], [1, lo - Ia]]) }] },
        { tex: "|v_C|", h: 40, lo: -1, hi: 1, lines: [{ pts: ripple(k, iC) }] }] });
      return [mode === 1 ? "v_L = V_s, \\quad i_C = -I_a" : "v_L = V_a < 0, \\quad i_C = i_L - I_a", mode === 1 ? "Mode 1: the supply charges $L$. The capacitor (green) feeds the load alone." : "Mode 2: $L$ sends its current down, up through the load, and back through $D_m$."];
    },
  },
  rlc: {
    start: { at: "Q1Q2", total: false, R: 20 },
    controls: (s, go) => [choose("Who conducts", Object.entries(PAIRS).map(([v, p]) => [v, p.name, p.tone]), (at) => go({ at })), choose("Current shown", [["false", "Fundamental"], ["true", "Total, to the 9th"]], (v) => go({ total: v === "true" }))],
    sync: (s, [a, b]) => { a.root.hidden = s.at === "quiz"; b.root.hidden = s.at === "quiz"; a.set(s.at); b.set(s.total); },
    pick: (s, t) => { if (s.at === "quiz") return {}; const a = t % 360; const on = inverter(s.R).onDeg; return { at: a < on ? "Q1Q2" : a < 180 ? "D1D2" : a < 180 + on ? "Q3Q4" : "D3D4" }; }, end: () => 360,
    draw: (s, top, low) => {
      const x = inverter(s.R, INVERTER);
      const quiz = s.at === "quiz";
      bridgeCircuit(top, quiz ? null : s.at, true);
      const first = (d) => x.I1 * Math.sin((d + x.lead) / DEG);
      const size = Math.max(x.truePeak, x.I1) * 1.02;
      const cuts = [0, x.onDeg, 180, 180 + x.onDeg, 360];
      waves(low, { end: 360, ticks: [{ t: 0, tex: "0" }, { t: x.onDeg, tex: quiz ? "\\omega t_1" : `${num(x.onDeg, 4)}^\\circ` }, { t: 180, tex: s.R === 20 ? "" : "180^\\circ" }, { t: 180 + x.onDeg, tex: quiz ? "" : `${num(180 + x.onDeg, 4)}^\\circ` }, { t: 360, tex: s.R === 20 && !quiz ? "" : "360^\\circ" }],
        shade: Object.entries(PAIRS).map(([v, p], i) => ({ from: cuts[i], to: cuts[i + 1], tone: quiz ? "ink" : p.tone, on: s.at === v, tex: quiz ? String(i + 1) : p.tex })),
        rows: [{ tex: "v_o", h: 60, lo: -1, hi: 1, marks: [{ v: 1, tex: "V_s" }, { v: -1, tex: "-V_s" }], lines: [{ pts: steps([[0, 180, 1], [180, 360, -1]]) }] },
          { tex: s.total ? "i_o" : "i_{o1}", h: 104, lo: -size, hi: size, lines: s.total ? [{ tone: "ghost", dash: true, pts: curve(0, 360, first) }, { tone: "g", pts: curve(0, 360, x.at, 300) }] : [{ tone: "g", pts: curve(0, 360, first) }] }] });
      if (quiz) return ["", "Compare the signs of $v_o$ and $i_{o1}$ in each interval."];
      const forward = s.at === "Q1Q2" || s.at === "D3D4";
      return [`v_o ${s.at.includes("1") ? "> 0" : "< 0"}, \\quad i_{o1} ${forward ? "> 0" : "< 0"}`, s.at[0] === "Q" ? "Same signs: the transistors carry the current and the supply gives energy." : "Opposite signs: the diodes carry the current back and the supply takes energy in."];
    },
  },
};

export const diagram = (kind, given = {}) => {
  const def = KINDS[kind];
  const state = { ...def.start, ...given };
  const root = make("figure", `fig fig-${kind}`);
  const top = make("div", "fig-circuit");
  const low = make("div", "fig-waves");
  const read = make("div", "fig-read");
  const say = make("figcaption", "fig-say");
  const go = (next) => { if (Object.entries(next).some(([k, v]) => String(state[k]) !== String(v))) { Object.assign(state, next); draw(); } };
  const controls = def.controls(state, go);
  const bar = make("div", "fig-controls");
  bar.append(...controls.map((c) => c.root));
  const draw = () => {
    if ("mode" in state) state.mode = Number(state.mode);
    def.sync(state, controls);
    const [tex, words] = def.draw(state, top, low);
    read.innerHTML = tex ? inline(tex) : "";
    read.hidden = !tex;
    say.innerHTML = text(words);
  };
  const move = (e) => {
    const box = low.getBoundingClientRect();
    const share = (((e.clientX - box.left) / box.width) * W - LEFT) / (RIGHT - LEFT);
    if (share >= 0 && share < 1) go(def.pick(state, share * def.end(state)));
  };
  low.addEventListener("pointermove", move);
  low.addEventListener("pointerdown", move);
  root.append(bar, top, low, read, say);
  draw();
  return { root, kind, set: (next) => { Object.assign(state, def.start, next); draw(); } };
};
