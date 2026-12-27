// The circuits of the exam sheets, drawn the way they are printed, and the waveforms that go with them.
// Colours: orange is transistor or Mode 1, blue is diode or Mode 2, green is current.
// diagram(kind, state, { show, plain }) gives { root, set(state) }. Moving over a waveform picks that moment.
//   show: "both", "circuit" or "waves"     plain: just the figure, with nothing switched on

import { inverter } from "./values.js";
import { inline, num, text } from "./maths.js";

const DEG = 180 / Math.PI;
const CW = 500; // width of a circuit
const WW = 400; // width of a set of waveforms
const lb = (x, y, tex, cls = "mid") => ({ x, y, tex, cls });
const paint = (host, w, h, svg, labels) => {
  host.style.aspectRatio = `${w} / ${h}`;
  host.innerHTML = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${svg}</svg>${labels.map((l) => `<span class="lb ${l.cls}" style="left:${(100 * l.x) / w}%;top:${(100 * l.y) / h}%">${inline(l.tex)}</span>`).join("")}`;
};

/* ------------------------------------------------------------- symbols */

const on = (t) => (t ? ` on-${t}` : "");
const turn = (x, y, deg, inner) => `<g transform="translate(${x} ${y}) rotate(${deg})">${inner}</g>`;
const dots = (...list) => list.map(([x, y]) => `<circle class="node" cx="${x}" cy="${y}" r="3"/>`).join("");
const ends = (...list) => list.map(([x, y]) => `<circle class="end" cx="${x}" cy="${y}" r="3.2"/>`).join("");
/** The small arrow heads that show a current: angle 0 points right, 90 down */
const arrow = (x, y, deg, t) => turn(x, y, deg, `<path class="head${on(t)}" d="M5 0-4 -3.600V3.600Z"/>`);
const diode = (x, y, deg, t) => turn(x, y, deg, `<path class="sym fill${on(t)}" d="M-7 -7.500 7 0-7 7.500Z"/><path class="sym${on(t)}" d="M7 -8.500V8.500"/>`);
const inductor = (x, y, deg) => turn(x, y, deg, `<rect class="gap" x="-24" y="-4" width="48" height="8"/><path class="sym" d="M-24 0${"a6 7 0 0 1 12 0".repeat(4)}"/>`);
const capacitor = (x, y) => `<rect class="gap" x="${x - 4}" y="${y - 3.5}" width="8" height="7"/><path class="sym" d="M${x - 13} ${y - 3.5}h26M${x - 13} ${y + 3.5}h26"/>`;
const box = (x, y, w, h) => `<rect class="sym body" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}"/>`;
const word = (x, y, s, cls = "") => lb(x, y, `\\text{${s}}`, `mid ${cls}`);
/** Net first, the live path over it, symbols on top */
const circuit = (net, live, parts) => `<path class="wire" d="${net}"/>${live.map(([d, t]) => `<path class="flow on-${t}" d="${d}"/><path class="dash" d="${d}"/>`).join("")}${parts.join("")}`;

/* ------------------------------------------------- figures of the sheets */

const buckCircuit = (host, mode) => {
  const [q, d] = [mode === 1 && "q", mode === 2 && "d"];
  const Q = "L101 54H123L134 40";
  const live = mode === 1 ? [[`M18 40H90${Q}H425V170H18`, "q"]] : mode === 2 ? [["M200 170V40H425V170H200", "d"]] : [];
  paint(host, CW, 190, circuit("M18 40H90M134 40H425V170H18M200 40V170M352 40V170M112 104V54M302 40V117H207A7 7 0 0 0 193 117H146", live, [
    `<path class="sym${on(q)}" d="M90 40L101 54M94 54H130M123 54L134 40"/>`, turn(130, 45, -52, `<path class="head${on(q)}" d="M5 0-4 -3.600V3.600Z"/>`),
    box(112, 117, 68, 26), arrow(112, 82, -90), arrow(170, 117, 180), diode(200, 82, -90, d), inductor(264, 40, 0), capacitor(352, 108), box(425, 108, 50, 24),
    arrow(52, 40, 0, q), arrow(222, 40, 0, q || d), arrow(328, 40, 0, q || d), arrow(352, 70, 90), arrow(425, 70, 90, q || d),
    dots([200, 40], [200, 170], [302, 40], [352, 40], [352, 170]), ends([18, 40], [18, 170])]),
  [lb(18, 55, "+"), lb(18, 156, "-"), lb(18, 105, "V_s"), lb(52, 24, "i_s, I_s"), lb(112, 25, "Q_1"), word(112, 117, "Control"), lb(214, 84, "D_m", "start"), lb(209, 57, "i_L, I_L", "start"),
    lb(264, 25, "L"), lb(264, 8, "+\\;\\; v_L \\;\\;-"), lb(328, 24, "i_1"), lb(360, 70, "i_c, I_c", "start"), lb(371, 108, "C", "start"), lb(336, 108, "v_c", "end"), lb(338, 57, "+"), lb(338, 156, "-"),
    lb(433, 70, "i_o, I_a", "start"), word(425, 108, "Load"), lb(455, 108, "v_o, V_a", "start"), lb(478, 48, "+"), lb(478, 160, "-")]);
};

const boostCircuit = (host, mode) => {
  const [q, d] = [mode === 1 && "q", mode === 2 && "d"];
  const live = mode === 1 ? [["M18 40H90L101 54H123L134 40H205V170H18", "q"], ["M352 100V170H425V40H352V100", "g"]] : mode === 2 ? [["M205 40V170H425V40H205", "d"]] : [];
  paint(host, CW, 198, circuit("M18 40H90M134 40H425V170H18M205 40V170M352 40V170", live, [
    `<path class="sym${on(q)}" d="M90 40L101 54M94 54H130M123 54L134 40"/><path class="sym" d="M94 60H130V88"/>`, turn(130, 45, -52, `<path class="head${on(q)}" d="M5 0-4 -3.600V3.600Z"/>`),
    inductor(205, 98, 90), diode(270, 40, 180, d), capacitor(352, 104), box(425, 104, 50, 24),
    arrow(52, 40, 0, q), arrow(205, 146, 90, q || d), arrow(312, 40, 180, d), arrow(352, 146, -90), arrow(392, 170, 0, mode === 1 ? "g" : d),
    dots([205, 40], [205, 170], [352, 40], [352, 170]), ends([18, 40], [18, 170], [130, 91])]),
  [lb(18, 55, "+"), lb(18, 156, "-"), lb(18, 105, "V_s"), lb(52, 24, "i_s"), lb(112, 25, "Q_1"), lb(130, 106, "G"), lb(205, 23, "v_D"), lb(190, 98, "L", "end"), lb(214, 146, "i_L, I_L", "start"),
    lb(270, 20, "D_m"), lb(312, 57, "i_1"), lb(370, 104, "C", "start"), lb(388, 56, "-"), lb(388, 75, "v_c = -v_o", "mid small"), lb(343, 146, "i_c", "end"), lb(388, 154, "+"), lb(392, 187, "i_o, I_a"),
    word(425, 104, "Load"), lb(455, 104, "v_o, V_a", "start"), lb(478, 48, "+"), lb(478, 160, "-")]);
};

const bridgeCircuit = (host, at, load) => {
  const live = {
    Q1Q2: "M30 113V16H217V34L193 45V71L217 82V115H385V143L409 154V180L385 191V222H30V119", D1D2: "M30 119V222H362V115H237V16H30V113",
    Q3Q4: "M30 113V16H385V34L409 45V71L385 82V115H217V143L193 154V180L217 191V222H30V119", D3D4: "M30 119V222H237V115H362V16H30V113",
  }[at];
  const Q = (n) => (at?.includes(`Q${n}`) ? "q" : "");
  const D = (n) => (at?.includes(`D${n}`) ? "d" : "");
  // side 1 is the left leg, side -1 its mirror image on the right
  const igbt = (x, y, side, t) => `<g transform="translate(${x} ${y}) scale(${side} 1)"><path class="sym${on(t)}" d="M0 -24-24 -13M-24 -20V20M-24 13 0 24"/><path class="sym" d="M-38 -20V20H-69"/></g>${turn(x - side * 6, y + 21, side === 1 ? 25 : 155, `<path class="head${on(t)}" d="M5 0-4 -3.600V3.600Z"/>`)}`;
  paint(host, CW, 236, circuit("M30 113V16H385V34M30 119V222H385V191M110 16V222M217 16V34M217 82V143M217 191V222M237 16V222M362 16V222M385 82V143M217 115H385", live ? [[live, at[0] === "Q" ? "q" : "d"]] : [], [
    `<rect class="gap" x="26" y="113" width="8" height="6"/><path class="sym" d="M12 113H48M20 119H40"/>`, capacitor(110, 58), capacitor(110, 172),
    igbt(217, 58, 1, Q(1)), igbt(217, 167, 1, Q(4)), igbt(385, 58, -1, Q(3)), igbt(385, 167, -1, Q(2)),
    diode(237, 60, -90, D(1)), diode(237, 169, -90, D(4)), diode(362, 60, -90, D(3)), diode(362, 169, -90, D(2)),
    box(296, 115, 62, 30), arrow(342, 115, 0),
    dots([110, 16], [110, 115], [110, 222], [217, 16], [237, 16], [362, 16], [217, 115], [237, 115], [362, 115], [385, 115], [217, 222], [237, 222], [362, 222]),
    ends([145, 78], [145, 187], [457, 78], [457, 187])]),
  [lb(46, 101, "+"), lb(46, 131, "-"), lb(66, 117, "V_s"), lb(68, 58, "\\dfrac{V_s}{2}"), lb(68, 172, "\\dfrac{V_s}{2}"), lb(94, 43, "+"), lb(94, 75, "-"), lb(94, 157, "+"), lb(94, 189, "-"),
    lb(128, 50, "C_1", "start"), lb(128, 164, "C_2", "start"), lb(121, 115, "0", "start"), lb(166, 34, "Q_1"), lb(166, 143, "Q_4"), lb(438, 34, "Q_3"), lb(438, 143, "Q_2"),
    lb(250, 60, "D_1", "start"), lb(250, 169, "D_4", "start"), lb(349, 60, "D_3", "end"), lb(349, 169, "D_2", "end"), lb(248, 127, "a"), lb(352, 102, "b"), lb(342, 130, "i_o"),
    load === "R" ? lb(296, 115, "R") : word(296, 115, "Load")]);
};

/* ----------------------------------------------------------- waveforms */

const [LEFT, RIGHT] = [62, 372];
/**
 * rows: { tex, h, lo, hi, lines: [{ pts, tone, dash }], marks: [{ v, tex }], size: { from, to, tex } }
 * shade: [{ from, to, tone, tex, on }]. All rows share one time axis from 0 to `end`.
 */
const waves = (host, { rows, end, ticks, shade = [] }) => {
  const X = (t) => LEFT + ((RIGHT - LEFT) * t) / end;
  const top = shade.some((s) => s.tex) ? 22 : 6;
  const bottom = top + rows.reduce((s, row) => s + row.h, 0);
  const labels = [];
  let svg = "";
  for (const s of shade) {
    svg += `<rect class="shade on-${s.tone}${s.on ? " is-now" : ""}" x="${X(s.from)}" y="${top - 2}" width="${X(s.to) - X(s.from)}" height="${bottom - top + 2}"/>`;
    if (s.tex) labels.push(lb((X(s.from) + X(s.to)) / 2, 10, s.tex, `mid cap${s.on ? " is-now" : ""}`));
  }
  for (const t of ticks) svg += `<path class="tick" d="M${X(t.t)} ${top}V${bottom}"/>`;
  let y0 = top;
  for (const row of rows) {
    const pad = 9;
    const Y = (v) => y0 + pad + ((row.hi - v) / (row.hi - row.lo)) * (row.h - 2 * pad);
    if (row.lo <= 0 && row.hi >= 0) svg += `<path class="axis" d="M${LEFT} ${Y(0)}H${RIGHT}"/>`;
    for (const m of row.marks || []) {
      svg += `<path class="mark" d="M${LEFT} ${Y(m.v)}H${RIGHT}"/>`;
      labels.push(lb(LEFT - 5, Y(m.v), m.tex, "end small"));
    }
    for (const l of row.lines) svg += `<path class="trace on-${l.tone || "ink"}${l.dash ? " is-dash" : ""}" d="M${l.pts.map(([t, v]) => `${X(t).toFixed(2)} ${Y(v).toFixed(2)}`).join("L")}"/>`;
    if (row.size) {
      const [a, b] = [Y(row.size.to), Y(row.size.from)];
      svg += `<path class="size" d="M${RIGHT + 2} ${a}h6M${RIGHT + 2} ${b}h6M${RIGHT + 5} ${a}V${b}"/>`;
      labels.push(lb(RIGHT + 10, (a + b) / 2, row.size.tex, "start small"));
    }
    labels.push(lb(2, y0 + row.h / 2, row.tex, "start"));
    y0 += row.h;
  }
  for (const t of ticks) labels.push(lb(X(t.t), bottom + 10, t.tex, "mid small"));
  paint(host, WW, bottom + 20, svg, labels);
};
const steps = (list) => list.flatMap(([a, b, v]) => [[a, v], [b, v]]);
const curve = (from, to, f, n = 160) => Array.from({ length: n + 1 }, (_, i) => { const t = from + ((to - from) * i) / n; return [t, f(t)]; });
const twice = (pts) => [...pts, ...pts.map(([t, v]) => [t + 1, v])];
/** The ripple of v_c is the running sum of the capacitor current, scaled to go from -1 to 1 */
const ripple = (k, i) => {
  const N = 400;
  let sum = 0;
  const v = curve(0, 1, i, N).map(([t, c]) => { sum += c / N; return [t, sum]; });
  const [lo, hi] = [Math.min(...v.map((p) => p[1])), Math.max(...v.map((p) => p[1]))];
  return twice(v.map(([t, x]) => [t, (2 * (x - lo)) / (hi - lo) - 1]));
};
const frame = (k, mode) => ({
  end: 2, ticks: [{ t: 0, tex: "0" }, { t: k, tex: "kT" }, { t: 1, tex: "T" }, { t: 2, tex: "2T" }],
  shade: [0, 1].flatMap((p) => [{ from: p, to: p + k, tone: "q", on: mode === 1, tex: p ? "" : "\\text{Mode 1}" }, { from: p + k, to: p + 1, tone: "d", on: mode === 2, tex: p ? "" : "\\text{Mode 2}" }]),
});
const flat = (v) => [[0, v], [2, v]];

const buckWaves = (host, mode, k) => {
  const [I1, I2, Ia] = [1, 3, 2];
  waves(host, { ...frame(k, mode), rows: [
    { tex: "v_D", h: 42, lo: 0, hi: 1, marks: [{ v: 1, tex: "V_s" }], lines: [{ pts: steps([[0, k, 1], [k, 1, 0], [1, 1 + k, 1], [1 + k, 2, 0]]) }] },
    { tex: "i_L", h: 60, lo: 0, hi: I2, marks: [{ v: I2, tex: "I_2" }, { v: Ia, tex: "I_L" }, { v: I1, tex: "I_1" }], size: { from: I1, to: I2, tex: "\\Delta I" }, lines: [{ tone: "g", pts: twice([[0, I1], [k, I2], [1, I1]]) }] },
    { tex: "i_s", h: 50, lo: 0, hi: I2, marks: [{ v: I2, tex: "I_2" }, { v: I1, tex: "I_1" }], lines: [{ tone: "q", pts: twice([[0, I1], [k, I2], [k, 0], [1, 0]]) }] },
    { tex: "i_c", h: 46, lo: I1 - Ia, hi: I2 - Ia, marks: [{ v: I2 - Ia, tex: "I_2 - I_a" }], lines: [{ tone: "g", pts: twice([[0, I1 - Ia], [k, I2 - Ia], [1, I1 - Ia]]) }] },
    { tex: "v_c", h: 42, lo: -1, hi: 1, marks: [{ v: 0, tex: "V_a" }], size: { from: -1, to: 1, tex: "\\Delta V_c" }, lines: [{ pts: ripple(k, (t) => (t <= k ? -1 + (2 * t) / k : 1 - (2 * (t - k)) / (1 - k))) }] },
    { tex: "i_o", h: 34, lo: 0, hi: 1, marks: [{ v: 1, tex: "I_a" }], lines: [{ tone: "g", pts: flat(1) }] }] });
};
const boostWaves = (host, mode, k) => {
  const [I1, I2, Ia] = [1.267, 2.067, 1.25]; // the sheet's own numbers
  const i1 = (t) => (t <= k ? 0 : I2 - ((I2 - I1) * (t - k)) / (1 - k));
  waves(host, { ...frame(k, mode), rows: [
    { tex: "v_D", h: 44, lo: -4, hi: 12, marks: [{ v: 12, tex: "V_s" }, { v: -4, tex: "V_a" }], lines: [{ pts: steps([[0, k, 12], [k, 1, -4], [1, 1 + k, 12], [1 + k, 2, -4]]) }] },
    { tex: "i_L", h: 52, lo: 0, hi: I2, marks: [{ v: I2, tex: "I_2" }, { v: I1, tex: "I_1" }], size: { from: I1, to: I2, tex: "\\Delta I" }, lines: [{ tone: "g", pts: twice([[0, I1], [k, I2], [1, I1]]) }] },
    { tex: "i_s", h: 44, lo: 0, hi: I2, marks: [{ v: I2, tex: "I_p" }], lines: [{ tone: "q", pts: twice([[0, I1], [k, I2], [k, 0], [1, 0]]) }] },
    { tex: "i_1", h: 44, lo: 0, hi: I2, marks: [{ v: I2, tex: "I_2" }], lines: [{ tone: "d", pts: twice([[0, 0], [k, 0], [k, I2], [1, I1], [1, 0]]) }] },
    { tex: "i_c", h: 46, lo: -Ia, hi: I2 - Ia, marks: [{ v: -Ia, tex: "-I_a" }], lines: [{ tone: "g", pts: twice([[0, -Ia], [k, -Ia], [k, I2 - Ia], [1, I1 - Ia]]) }] },
    { tex: "v_c", h: 40, lo: -1, hi: 1, size: { from: -1, to: 1, tex: "\\Delta V_c" }, lines: [{ pts: ripple(k, (t) => i1(t) - Ia) }] },
    { tex: "i_o", h: 32, lo: 0, hi: 1, marks: [{ v: 1, tex: "I_a" }], lines: [{ tone: "g", pts: flat(1) }] }] });
};
const HALVES = [{ t: 0, tex: "0" }, { t: 1, tex: "T_0/2" }, { t: 2, tex: "T_0" }, { t: 3, tex: "3T_0/2" }, { t: 4, tex: "2T_0" }];
const bridgeWaves = (host, at) => {
  const square = (s) => steps([0, 1, 2, 3].map((i) => [i, i + 1, i % 2 ? -s : s]));
  waves(host, { end: 4, ticks: HALVES,
    shade: [0, 1, 2, 3].map((i) => ({ from: i, to: i + 1, tone: i % 2 ? "ink" : "q", tex: i % 2 ? "Q_3, Q_4" : "Q_1, Q_2", on: at && (i % 2 === 0) === (at === "Q1Q2") })),
    rows: [["v_{a0}", "V_s/2", 1, "ink", 50], ["v_{b0}", "V_s/2", -1, "ink", 50], ["v_{ab}", "V_s", 1, "q", 66], ["i_o", "V_s/R", 1, "g", 54]].map(([tex, m, s, tone, h]) => ({ tex, h, lo: -1, hi: 1, marks: [{ v: 1, tex: m }, { v: -1, tex: `-${m}` }], lines: [{ tone, pts: square(s) }] })) });
};
const PAIRS = { Q1Q2: "Q_1, Q_2", D1D2: "D_1, D_2", Q3Q4: "Q_3, Q_4", D3D4: "D_3, D_4" };
export const pairName = (p) => `$${PAIRS[p]}$`;
const rlcWaves = (host, { at, total, quiz }) => {
  const x = inverter(20);
  const first = (d) => x.I1 * Math.sin((d + x.lead) / DEG);
  const size = total ? x.truePeak * 1.02 : x.I1;
  const cuts = [0, x.onDeg, 180, 180 + x.onDeg, 360];
  waves(host, { end: 360, ticks: [{ t: 0, tex: "0" }, { t: x.onDeg, tex: quiz ? "" : `${num(x.onDeg, 4)}^\\circ` }, { t: 180, tex: quiz ? "180^\\circ" : "" }, { t: 180 + x.onDeg, tex: quiz ? "" : `${num(180 + x.onDeg, 4)}^\\circ` }, { t: 360, tex: quiz ? "360^\\circ" : "" }],
    shade: Object.keys(PAIRS).map((p, i) => ({ from: cuts[i], to: cuts[i + 1], tone: quiz ? "ink" : p[0] === "Q" ? "q" : "d", on: at === p, tex: quiz ? String(i + 1) : p.replace(/(\d)(?=[QD])/, "$1").replace(/([QD])(\d)/g, "$1_$2") })),
    rows: [{ tex: "v_{ab}", h: 62, lo: -1, hi: 1, marks: [{ v: 1, tex: "V_s" }, { v: -1, tex: "-V_s" }], lines: [{ pts: steps([[0, 180, 1], [180, 360, -1]]) }] },
      { tex: total ? "i_o" : "i_{o1}", h: 112, lo: -size, hi: size, marks: total || quiz ? [] : [{ v: x.I1, tex: `${num(x.I1, 3)}\\,\\mathrm{A}` }], lines: [...(total ? [{ tone: "ghost", dash: true, pts: curve(0, 360, first) }] : []), { tone: "g", pts: curve(0, 360, total ? x.at : first, 300) }] }] });
};

/* ------------------------------------------------------------- figures */

const make = (tag, cls, html = "") => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const choose = (name, options, pick) => {
  const root = make("div", "choose");
  root.setAttribute("role", "group");
  root.setAttribute("aria-label", name);
  for (const [value, label, t] of options) {
    const b = make("button", `pill${t ? ` on-${t}` : ""}`, text(label));
    b.type = "button";
    b.dataset.value = value;
    b.addEventListener("click", () => pick(value));
    root.append(b);
  }
  return { root, set: (v) => { for (const b of root.children) b.setAttribute("aria-pressed", String(b.dataset.value === String(v))); } };
};
const MODES = [["1", "Mode 1, $Q_1$ on", "q"], ["2", "Mode 2, $Q_1$ off", "d"]];

const KINDS = {
  buck: {
    start: { mode: 1, k: 5 / 12 }, end: 2, pick: (s, t) => ({ mode: t % 1 < s.k ? 1 : 2 }),
    controls: (go) => [["mode", choose("Mode", MODES, (v) => go({ mode: Number(v) }))]],
    circuit: (host, s) => buckCircuit(host, s.mode), waves: (host, s) => buckWaves(host, s.mode, s.k),
    say: (s) => (s.mode === 1 ? "$Q_1$ feeds $L$, $C$ and the load. $D_m$ blocks and $i_L$ rises from $I_1$ to $I_2$." : "$D_m$ closes the path. $L$ feeds the load and $i_L$ falls from $I_2$ to $I_1$."),
  },
  boost: {
    start: { mode: 1, k: 0.25 }, end: 2, pick: (s, t) => ({ mode: t % 1 < s.k ? 1 : 2 }),
    controls: (go) => [["mode", choose("Mode", MODES, (v) => go({ mode: Number(v) }))]],
    circuit: (host, s) => boostCircuit(host, s.mode), waves: (host, s) => boostWaves(host, s.mode, s.k),
    say: (s) => (s.mode === 1 ? "$V_s$ charges $L$. $D_m$ blocks, so $C$ alone feeds the load (green)." : "$L$ sends its current through the load and $C$, and back through $D_m$."),
  },
  bridge: {
    start: { at: "Q1Q2" }, end: 4, pick: (s, t) => ({ at: t % 2 < 1 ? "Q1Q2" : "Q3Q4" }),
    controls: (go) => [["at", choose("Which pair is on", [["Q1Q2", "$Q_1$, $Q_2$ on", "q"], ["Q3Q4", "$Q_3$, $Q_4$ on", "q"]], (at) => go({ at }))]],
    circuit: (host, s) => bridgeCircuit(host, s.at, "R"), waves: (host, s) => bridgeWaves(host, s.at),
    say: (s) => (s.at === "Q1Q2" ? "$a$ is on the plus rail and $b$ on the minus rail. Current goes from $a$ to $b$." : "$b$ is on the plus rail and $a$ on the minus rail. Current goes from $b$ to $a$."),
  },
  rlc: {
    start: { at: "Q1Q2", total: false }, end: 360, pick: (s, t) => { const o = inverter(20).onDeg; return { at: t < o ? "Q1Q2" : t < 180 ? "D1D2" : t < 180 + o ? "Q3Q4" : "D3D4" }; },
    controls: (go) => [["at", choose("Who conducts", Object.entries(PAIRS).map(([v, tex]) => [v, `$${tex}$`, v[0] === "Q" ? "q" : "d"]), (at) => go({ at }))], ["total", choose("Current shown", [["false", "Fundamental"], ["true", "Up to the 9th"]], (v) => go({ total: v === "true" }))]],
    circuit: (host, s) => bridgeCircuit(host, s.at), waves: rlcWaves,
    say: (s) => (s.at[0] === "Q" ? "Voltage and current have the same sign, so the transistors conduct." : "Voltage and current have opposite signs, so the diodes conduct and energy goes back to $V_s$."),
  },
};

export const diagram = (kind, given = {}, { show = "both", plain = false, caption = "" } = {}) => {
  const def = KINDS[kind];
  const state = { ...def.start, ...given, ...(plain ? { mode: 0, at: null } : {}) };
  const root = make("figure", `fig${plain ? " is-plain" : ""}`);
  const [top, low, say] = [make("div", "fig-circuit"), make("div", "fig-waves"), make("p", "fig-say")];
  const go = (next) => { if (Object.entries(next).some(([k, v]) => state[k] !== v)) { Object.assign(state, next); draw(); } };
  const controls = plain ? [] : def.controls(go);
  const draw = () => {
    for (const [key, c] of controls) c.set(state[key]);
    if (show !== "waves") def.circuit(top, state);
    if (show !== "circuit") def.waves(low, state);
    if (!plain) say.innerHTML = text(def.say(state));
  };
  if (!plain) {
    const move = (e) => {
      const at = low.getBoundingClientRect();
      const share = (((e.clientX - at.left) / at.width) * WW - LEFT) / (RIGHT - LEFT);
      if (share >= 0 && share < 1) go(def.pick(state, share * def.end));
    };
    low.addEventListener("pointermove", move);
    low.addEventListener("pointerdown", move);
    const bar = make("div", "fig-controls");
    bar.append(...controls.map(([, c]) => c.root));
    root.append(bar);
  }
  if (show !== "waves") root.append(top);
  if (caption) root.append(make("figcaption", "", text(caption)));
  if (!plain) root.append(say);
  if (show !== "circuit") root.append(low);
  draw();
  return { root, set: (next) => { Object.assign(state, def.start, next); draw(); } };
};

/* ------------------------------------------------ curves Peter draws himself */

/** Four half-cycles for each quantity. A tap moves that piece of the line: up, down, zero. */
export const sketch = (rows, given, change) => {
  const root = make("div", "sketch");
  const levels = rows.map((row, r) => row.right.map((_, i) => given?.[r]?.[i] ?? null));
  const LEVEL = { 1: 14, 0: 32, "-1": 50 };
  const lines = rows.map((row, r) => {
    const line = make("div", "sketch-row", `<span class="sketch-name">${inline(row.tex)}</span><span class="sketch-marks">${inline(row.mark)}<br>${inline(`-${row.mark}`)}</span>`);
    const area = make("div", "sketch-area");
    const paintRow = () => {
      area.querySelector("svg")?.remove();
      let d = "";
      levels[r].forEach((v, i) => { if (v !== null) d += `${i && levels[r][i - 1] !== null ? "L" : "M"}${i * 100} ${LEVEL[v]}H${i * 100 + 100}`; });
      area.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 400 64" preserveAspectRatio="none" aria-hidden="true"><path class="axis" d="M0 32H400"/><path class="tick" d="M100 0V64M200 0V64M300 0V64"/>${d ? `<path class="trace on-ink" d="${d}"/>` : ""}</svg>`);
      [...area.querySelectorAll("button")].forEach((b, i) => { const v = levels[r][i]; b.setAttribute("aria-label", `${row.name}, half-cycle ${i + 1}: ${v === null ? "not drawn" : v === 1 ? "positive" : v === -1 ? "negative" : "zero"}`); });
    };
    row.right.forEach((_, i) => {
      const b = make("button", "");
      b.type = "button";
      b.addEventListener("click", () => { const v = levels[r][i]; levels[r][i] = v === null ? 1 : v === 1 ? -1 : v === -1 ? 0 : 1; paintRow(); change(levels); });
      area.append(b);
    });
    paintRow();
    line.append(area);
    root.append(line);
    return line;
  });
  root.append(make("div", "sketch-ticks", HALVES.map((h) => `<span>${inline(h.tex)}</span>`).join("")));
  return {
    root, empty: () => levels.flat().every((v) => v === null),
    check: () => rows.map((row, r) => { const ok = row.right.every((v, i) => v === levels[r][i]); lines[r].classList.toggle("is-good", ok); lines[r].classList.toggle("is-bad", !ok); return ok; }),
    unmark: () => lines.forEach((l) => l.classList.remove("is-good", "is-bad")),
  };
};
