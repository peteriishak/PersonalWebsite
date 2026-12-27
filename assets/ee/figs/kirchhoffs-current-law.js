import { animate, choose, frame, mount, slider } from "../lib/ui.js";
import { arrow, canvas, charge, dot, gap, isource, label, minus, plus, resistor, vsource, wire } from "../lib/draw.js";
import { num, numTex, si, siTex } from "../lib/format.js";
import { solve } from "../lib/solve.js";

const mix = (a, b, t) => a + (b - a) * t;

/* Shrink the wires until every node is one dot */
const nodes = (host) => {
  const f = frame(host, "circuit", "is-single");
  const c = canvas(f.pane.circuit, 440, 320, "Five elements joined at three nodes, a, b and c");
  // where each lead leaves its element, where its dot sits when the wires are long, and which node it belongs to
  const B = [285, 34];
  const C = [235, 292];
  const LEADS = [
    { node: "a", from: [70, 132], dot: [70, 60], all: [70, 60] }, { node: "a", from: [114, 60], dot: [70, 60], all: [70, 60] },
    { node: "b", from: [166, 60], dot: [215, 60], all: B }, { node: "b", from: [215, 124], dot: [215, 60], all: B }, { node: "b", from: [300, 124], dot: [300, 60], all: B }, { node: "b", from: [385, 132], dot: [385, 60], all: B },
    { node: "c", from: [70, 168], dot: [70, 264], all: C }, { node: "c", from: [215, 176], dot: [215, 264], all: C }, { node: "c", from: [300, 176], dot: [300, 264], all: C }, { node: "c", from: [385, 168], dot: [385, 264], all: C },
  ];
  let [t, pick] = [0, "b"];
  const update = () => {
    const at = LEADS.map((l) => [mix(l.dot[0], l.all[0], t), mix(l.dot[1], l.all[1], t)]);
    const path = (n) => {
      const mine = LEADS.map((l, i) => [l, at[i]]).filter(([l]) => l.node === n);
      return `${mine.map(([l, p]) => `M${l.from}L${p}`).join("")}M${mine.map(([, p]) => p).join("L")}`;
    };
    const dots = [...new Map(at.map((p, i) => [p.map((x) => x.toFixed(1)).join(), LEADS[i].node])).entries()];
    c.draw(`<path class="node-glow" d="${path(pick)}"/>${["a", "b", "c"].map((n) => wire(path(n))).join("")}`, `${vsource(70, 150)}${label(42, 150, "12 V", { at: "end" })}${resistor(140, 60)}${label(140, 38, "4 Ω")}
      ${resistor(215, 150, 90)}${label(233, 150, "6 Ω", { at: "start" })}${resistor(300, 150, 90)}${label(318, 150, "3 Ω", { at: "start" })}${isource(385, 150)}${label(412, 150, "1.5 A", { at: "start" })}
      ${dots.map(([p, n]) => { const [x, y] = p.split(",").map(Number); return dot(x, y, n === pick ? "is-on" : ""); }).join("")}
      ${label(52, 48, "$a$", { cls: `strong ${pick === "a" ? "accent" : ""}` })}${label(mix(258, B[0], t), mix(42, B[1] - 18, t), "$b$", { cls: `strong ${pick === "b" ? "accent" : ""}` })}${label(mix(142, C[0], t), mix(282, C[1] + 18, t), "$c$", { cls: `strong ${pick === "c" ? "accent" : ""}` })}`);
    f.say(`Node $${pick}$: ${{ a: "one dot, joining the source and the 4 Ω resistor.", b: "three dots on one plain wire, so they are **one** node.", c: "four dots on one plain wire, so they are **one** node." }[pick]}`);
    f.reach(pick === "c" && t > 0.99);
  };
  f.live("b = 5\\text{ branches},\\quad n = 3\\text{ nodes}", "\\ell = b - n + 1 = 3\\text{ independent loops}");
  choose(f.controls, { name: "Node", value: pick, options: [["a", "Node $a$"], ["b", "Node $b$"], ["c", "Node $c$"]], on: (x) => { pick = x; update(); } });
  slider(f.controls, { label: "Shrink the wires", name: "Shrink the wires", min: 0, max: 1, step: 0.01, value: t, show: (x) => `${Math.round(x * 100)}%`, on: (x) => { t = x; update(); } });
  update();
};

/* Four wires at one node. The fourth current has no choice. */
const junction = (host) => {
  const f = frame(host, "node bars");
  const c = canvas(f.pane.node, 400, 300, "Four wires meeting at one node");
  const b = canvas(f.pane.bars, 400, 300, "Total current in and total current out");
  const arms = { 1: "M20 150H200", 2: "M200 150V20", 3: "M200 280V150", 4: "M200 150H380" };
  const flow = Object.fromEntries(Object.entries(arms).map(([k, d]) => [k, charge(c.flow, d, { cls: "tone-i" })]));
  const i = { 1: 4, 2: 1, 3: 2 };
  const update = () => {
    i[4] = i[1] - i[2] + i[3];
    const name = (k) => `$i_${k}$ = ${si(i[k], "A")}`;
    c.draw(wire(Object.values(arms).join("")), `<circle class="node is-big" cx="200" cy="150" r="7"/>${arrow(100, 150, 0)}${arrow(200, 80, -90)}${arrow(200, 222, -90)}${arrow(304, 150, 0)}
      ${label(100, 126, name(1), { cls: "strong" })}${label(218, 74, name(2), { at: "start", cls: "strong" })}${label(218, 228, name(3), { at: "start", cls: "strong" })}${label(304, 126, name(4), { cls: `strong ${i[4] < 0 ? "accent" : ""}` })}`);
    // a negative current on an arrow that points in is really a current going out
    const real = [[1, i[1]], [3, i[3]], [2, -i[2]], [4, -i[4]]];
    const [into, out] = [real.filter(([, x]) => x > 0), real.filter(([, x]) => x < 0).map(([k, x]) => [k, -x])];
    const scale = 208 / Math.max(6, into.reduce((s, [, x]) => s + x, 0));
    const stack = (list, x, title) => {
      let y = 262;
      const parts = list.map(([k, v]) => { const h = v * scale; y -= h; return `<rect class="bar" x="${x - 48}" y="${y + 1}" width="96" height="${Math.max(1, h - 2)}" rx="3"/>${h > 16 ? label(x, y + h / 2, `$i_${k}$: ${num(v)} A`, { cls: "on-bar" }) : ""}`; }).join("");
      return `${parts}${label(x, 280, title)}${label(x, y - 14, si(list.reduce((s, [, v]) => s + v, 0), "A"), { cls: "strong" })}`;
    };
    b.draw("", `<path class="axis" d="M50 262H350"/>${stack(into, 125, "Going in")}${stack(out, 275, "Coming out")}`);
    f.live(`\\ci{i_1} - \\ci{i_2} + \\ci{i_3} - \\ci{i_4} = 0 \\;\\Rightarrow\\; \\ci{i_4} = ${numTex(i[1])} - ${i[2] < 0 ? `(${numTex(i[2])})` : numTex(i[2])} + ${i[3] < 0 ? `(${numTex(i[3])})` : numTex(i[3])} = \\ci{${numTex(i[4])}\\,\\mathrm{A}}`);
    f.say(i[4] < 0 ? "$i_4$ came out negative. That's not an error: the current really flows against its arrow, into the node." : "Set three currents and the fourth is decided. The node can't store charge.");
    for (const k of [1, 2, 3, 4]) flow[k].speed = i[k] * 14;
    f.reach(i[4] < 0, i[4] === 0 && i[1] && i[2] && i[3]);
  };
  for (const [k, text] of [[1, "In, $\\ci{i_1}$"], [2, "Out, $\\ci{i_2}$"], [3, "In, $\\ci{i_3}$"]]) slider(f.controls, { label: text, name: `Current ${k}`, min: -5, max: 5, step: 1, value: i[k], tone: "i", show: (x) => si(x, "A"), on: (x) => { i[k] = x; update(); } });
  update();
  animate(host, (dt) => Object.values(flow).forEach((q) => q.step(dt)));
};

/* KCL around a whole region */
export const bench = (V, I) => solve([
  { id: "V", type: "V", from: "a", to: "c", value: V }, { id: "R4", type: "R", from: "a", to: "b", value: 4 },
  { id: "R6", type: "R", from: "b", to: "c", value: 6 }, { id: "R3", type: "R", from: "b", to: "c", value: 3 }, { id: "I", type: "I", from: "c", to: "b", value: I }], "c");
const region = (host) => {
  const f = frame(host, "circuit", "is-single");
  const c = canvas(f.pane.circuit, 450, 310, "A circuit with a dashed boundary around part of it");
  const paths = { left: "M215 250H70V60H215", six: "M215 60V250", top: "M215 60H300", bottom: "M300 250H215", three: "M300 60V250", right: "M300 250H385V60H300" };
  const flow = Object.fromEntries(Object.entries(paths).map(([k, d]) => [k, charge(c.flow, d, { cls: "tone-i" })]));
  let [V, I, pick] = [12, 1.5, "node"];
  const update = () => {
    const s = bench(V, I).part;
    const link = s.R4.i - s.R6.i;
    // [x, y, angle of the way in, current going in, label offset]
    const AREA = {
      node: { rect: [186, 36, 226, 48], cross: [[186, 60, 0, s.R4.i, -6, 32], [215, 84, -90, -s.R6.i, 40, 14], [300, 84, -90, -s.R3.i, 40, 14], [385, 84, -90, I, 40, 14]] },
      resistors: { rect: [186, 96, 164, 116], cross: [[215, 96, 90, s.R6.i, -38, -14], [300, 96, 90, s.R3.i, 38, -14], [215, 212, -90, -s.R6.i, -38, 16], [300, 212, -90, -s.R3.i, 38, 16]] },
      half: { rect: [256, 30, 178, 250], cross: [[256, 60, 0, link, 0, -40], [256, 250, 180 + 180, -link, 0, 42]] },
    }[pick];
    const [x, y, w, h] = AREA.rect;
    c.draw(wire("M70 60H385V250H70ZM215 60V250M300 60V250") + gap(140, 60, 0) + gap(215, 154, 90) + gap(300, 154, 90), `<rect class="boundary" x="${x}" y="${y}" width="${w}" height="${h}" rx="16"/>${vsource(70, 154)}${label(42, 154, si(V, "V"), { at: "end", cls: "tone-v" })}${resistor(140, 60)}${label(140, 82, "4 Ω")}
      ${resistor(215, 154, 90)}${label(197, 154, "6 Ω", { at: "end" })}${resistor(300, 154, 90)}${label(282, 154, "3 Ω", { at: "end" })}${isource(385, 154)}${label(410, 154, si(I, "A"), { at: "start", cls: "tone-i" })}
      ${dot(215, 60)}${dot(300, 60)}${dot(215, 250)}${dot(300, 250)}
      ${AREA.cross.map(([ax, ay, deg, v, dx, dy]) => `${Math.abs(v) > 1e-9 ? arrow(ax, ay, v > 0 ? deg : deg + 180) : ""}${label(ax + dx, ay + dy, si(Math.abs(v), "A"), { cls: "tone-i strong halo" })}`).join("")}`);
    const pos = AREA.cross.map((k) => k[3]).filter((v) => v > 1e-9);
    const neg = AREA.cross.map((k) => -k[3]).filter((v) => v > 1e-9);
    const sum = (l) => (l.length ? l.map((v) => numTex(v)).join(" + ") : "0");
    f.live(`\\underbrace{${sum(pos)}}_{\\text{in}} = \\underbrace{${sum(neg)}}_{\\text{out}} = \\ci{${siTex(pos.reduce((a, b) => a + b, 0), "A")}}`);
    f.say({ node: "The boundary holds one node. This is the KCL you already know.", resistors: "The boundary holds two whole resistors. What enters at the top leaves at the bottom.", half: "Only two wires cross this boundary, so they must carry the same current, whatever is inside." }[pick]);
    Object.entries({ left: s.R4.i, six: s.R6.i, top: link, bottom: link, three: s.R3.i, right: I }).forEach(([k, v]) => { flow[k].speed = v * 24; });
    f.reach(pick === "half" && Math.abs(link) < 1e-9);
  };
  choose(f.controls, { name: "Region", value: pick, options: [["node", "One node"], ["resistors", "Two resistors"], ["half", "The right half"]], on: (x) => { pick = x; update(); } });
  slider(f.controls, { label: "Voltage source", name: "Voltage source", min: 0, max: 24, step: 1, value: V, tone: "v", show: (x) => si(x, "V"), on: (x) => { V = x; update(); } });
  slider(f.controls, { label: "Current source", name: "Current source", min: 0, max: 4, step: 0.5, value: I, tone: "i", show: (x) => si(x, "A"), on: (x) => { I = x; update(); } });
  update();
  animate(host, (dt) => Object.values(flow).forEach((q) => q.step(dt)));
};

/* Worked problem: 5 A into 2, 4 and 12 ohms in parallel */
const problem = (host) => {
  const f = frame(host, "circuit", "is-single");
  const c = canvas(f.pane.circuit, 450, 300, "A 5 amp source feeding three parallel resistors");
  const xs = [170, 270, 370];
  const flow = [["M170 250H70V60H170", 5], ["M170 60V250", 3], ["M170 60H270", 2], ["M270 250H170", 2], ["M270 60V250", 1.5], ["M270 60H370V250H270", 0.5]].map(([d, i]) => Object.assign(charge(c.flow, d, { cls: "tone-i" }), { speed: i * 14 }));
  const step = (n) => {
    flow.forEach((q) => q.show(n >= 4));
    c.draw(`${n === 1 ? `<path class="node-glow" d="M70 60H370"/>` : ""}${wire("M70 60H370V250H70ZM170 60V250M270 60V250")}${xs.map((x) => gap(x, 154, 90)).join("")}<circle class="gap-fill" cx="70" cy="154" r="18"/>`, `${isource(70, 154)}${label(42, 154, "5 A", { at: "end", cls: "tone-i strong" })}
      ${xs.map((x, k) => resistor(x, 154, 90) + label(x + 18, 154, `${[2, 4, 12][k]} Ω`, { at: "start" }) + arrow(x, 96, 90) + label(x + 14, 96, n >= 4 ? `${[3, 1.5, 0.5][k]} A` : `$i_${k + 1}$`, { at: "start", cls: "tone-i strong" })).join("")}
      ${[60, 250].map((y) => [170, 270].map((x) => dot(x, y)).join("")).join("")}${n >= 1 ? plus(106, 84) + minus(106, 226) + label(106, 154, n >= 3 ? "$v$ = 6 V" : "$v$", { cls: "tone-v strong halo" }) : ""}`);
  };
  step(0);
  animate(host, (dt) => flow.forEach((q) => q.step(dt)));
  return { step };
};

if (typeof document !== "undefined") mount({ nodes, junction, region, problem });
