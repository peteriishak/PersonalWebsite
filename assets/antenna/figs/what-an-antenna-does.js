import { animate, button, choose, frame, mount, slider } from "../../ee/lib/ui.js";
import { canvas, charge, label, wire } from "../../ee/lib/draw.js";
import { num } from "../../ee/lib/format.js";
import { field, fromWire } from "../lib/field.js";
import { FREQS, board, hz, hzTex, listSlider, metres, metresTex, tower, towerLabels } from "../lib/kit.js";
import { C, feedFor, reflected } from "../lib/model.js";

/* One wire sends, the other receives. 100 units of the drawing are 1 m, and every wave travels at the same speed. */
const wave = (host) => {
  const f = frame(host, "wave scope", "is-stack");
  const [w, h, y] = [640, 250, 125];
  const p = field(f.pane.wave, { w, h, title: "A wave travelling from one wire antenna to another" });
  const scope = canvas(f.pane.scope, 640, 130, "Current in the sending antenna and in the receiving antenna");
  let [mhz, left, t] = [200, true, 0];
  const [a, b] = [70, 570];
  const speed = 110;
  const lam = () => 30000 / mhz;
  const paint = () => {
    const w0 = (2 * Math.PI * speed) / lam();
    p.paint(w0 * t);
    const trace = (delay, amp, y0) => `M${Array.from({ length: 221 }, (_, i) => `${(180 + i * 2).toFixed(0)} ${(y0 - amp * Math.sin(w0 * (t - i / 60) - delay)).toFixed(1)}`).join("L")}`;
    const far = (2 * Math.PI * (b - a)) / lam();
    scope.draw(`<path class="grid" d="M180 36H620M180 96H620"/>`, `${label(166, 36, "Current sent", { at: "end" })}${label(166, 96, "Current received", { at: "end" })}<path class="trace tone-i" d="${trace(0, 24, 36)}"/><path class="trace tone-i" d="${trace(far, 9, 96)}"/>`);
    const s = Math.sin(w0 * t);
    const r = Math.sin(w0 * t - far) * 0.4;
    const heads = (x, k) => `<path class="long-arrow tone-i" d="M${x} ${y + 22 * k}V${y - 22 * k}" opacity="${Math.min(1, Math.abs(k) * 1.4).toFixed(2)}"/>${Math.abs(k) > 0.15 ? `<path class="head tone-i" d="M${x} ${y - 30 * k}l-6 ${10 * Math.sign(k)}h12z"/>` : ""}`;
    over.innerHTML = heads(left ? a : b, s) + heads(left ? b : a, r);
  };
  let over;
  const update = () => {
    p.set(fromWire(left ? a : b, y, lam()));
    const x0 = w / 2 - lam() / 2;
    p.svg.innerHTML = `${[a, b].map((x) => `<path class="rod-wire" d="M${x} ${y - 46}V${y - 4}M${x} ${y + 4}V${y + 46}"/>`).join("")}<g></g>
      ${label(a, h - 16, left ? "Transmitter" : "Receiver", { cls: "strong halo" })}${label(b, h - 16, left ? "Receiver" : "Transmitter", { cls: "strong halo" })}
      <path class="size tone-q is-tone" d="M${x0} 24H${x0 + lam()}M${x0} 17v14M${x0 + lam()} 17v14"/>${label(w / 2, 42, `$λ$ = ${metres(lam() / 100)}`, { cls: "tone-q strong halo" })}`;
    over = p.svg.querySelector("g");
    f.live(`\\cq{\\lambda} = \\frac{c}{f} = \\frac{3\\times10^8}{${mhz}\\times10^6} = \\cq{${metresTex(lam() / 100)}}`);
    f.reach(mhz === 300, !left);
    paint();
  };
  slider(f.controls, { label: "Frequency, $f$", name: "Frequency", min: 100, max: 600, step: 20, value: mhz, show: (x) => `${x} MHz`, on: (x) => { mhz = x; update(); } });
  button(f.controls, "Swap sender and receiver", () => { left = !left; update(); });
  update();
  animate(host, (dt) => { t += dt; paint(); });
};

/* Half a wavelength next to something you know */
const THINGS = [
  ["a grain of rice", 0.006, (s) => `<ellipse cx="0" cy="${-s / 2}" rx="${s * 0.17}" ry="${s / 2}"/>`],
  ["a coin", 0.024, (s) => `<circle cx="0" cy="${-s / 2}" r="${s / 2}"/>`],
  ["a phone", 0.15, (s) => `<rect x="${-s * 0.24}" y="${-s}" width="${s * 0.48}" height="${s}" rx="${s * 0.06}"/>`],
  ["a person", 1.7, (s) => `<circle cx="0" cy="${-s * 0.92}" r="${s * 0.075}"/><path d="M${-s * 0.13} ${-s * 0.8}h${s * 0.26}l${s * 0.03} ${s * 0.36}h${-s * 0.06}l${-s * 0.02} ${-s * 0.2}l${-s * 0.01} ${s * 0.64}h${-s * 0.075}l${-s * 0.015} ${-s * 0.38}l${-s * 0.015} ${s * 0.38}h${-s * 0.075}l${-s * 0.01} ${-s * 0.64}l${-s * 0.02} ${s * 0.2}h${-s * 0.06}z"/>`],
  ["a house", 8, (s) => `<path d="M${-s * 0.55} 0V${-s * 0.55}L0 ${-s}L${s * 0.55} ${-s * 0.55}V0Z"/>`],
  ["a ten-storey block", 32, (s) => `<path d="M${-s * 0.24} 0V${-s}H${s * 0.24}V0Z"/><path class="cutout" d="${Array.from({ length: 9 }, (_, i) => `M${-s * 0.17} ${-s * (0.13 + i * 0.09)}H${s * 0.17}`).join("")}"/>`],
  ["a tall TV tower", 150, (s) => `<path d="M${-s * 0.09} 0L${-s * 0.022} ${-s * 0.62}H${-s * 0.05}V${-s * 0.72}H${-s * 0.018}L0 ${-s}L${s * 0.018} ${-s * 0.72}H${s * 0.05}V${-s * 0.62}H${s * 0.022}L${s * 0.09} 0Z"/>`],
];
const size = (host) => {
  const f = frame(host, "scene", "is-single");
  const c = canvas(f.pane.scene, 460, 290, "A half-wave antenna next to a familiar object, to scale");
  let hzNow = 1e8;
  const update = () => {
    const L = C / hzNow / 2;
    const [name, tall, draw] = THINGS.reduce((best, x) => (Math.abs(Math.log(x[1] / L)) < Math.abs(Math.log(best[1] / L)) ? x : best));
    const k = 220 / Math.max(L, tall);
    c.draw(`<path class="earth" d="M40 258H420"/>`, `<path class="rod-wire" d="M170 ${258 - L * k}V${258 - (L * k) / 2 - 3}M170 ${258 - (L * k) / 2 + 3}V258"/>
      <path class="size is-tone tone-q" d="M138 ${258 - L * k}V258M132 ${258 - L * k}h12M132 258h12"/>${label(126, 258 - (L * k) / 2, metres(L), { at: "end", cls: "tone-q strong" })}
      <g class="thing" transform="translate(300 258)">${draw(tall * k)}</g>${label(300, 276, `${name}, ${metres(tall)}`)}${label(170, 276, "antenna")}`);
    f.live(`\\cq{\\lambda} = \\frac{3\\times10^8}{${hzTex(hzNow)}} = \\cq{${metresTex(C / hzNow)}},\\qquad \\frac{\\cq{\\lambda}}{2} = \\cq{${metresTex(L)}}`);
    f.reach(hzNow === 5e6, L <= 0.15);
  };
  listSlider(f.controls, { label: "Frequency, $f$", name: "Frequency", values: FREQS, value: hzNow, show: hz, on: (x) => { hzNow = x; update(); } });
  update();
};

/* Fig. 3.1 of the lecture, with parts to pick */
const PARTS = {
  top: "**Flat top.** Wires stretched between the towers. They let more current flow in the vertical part.",
  radiator: "**Vertical radiator.** The current in this wire makes the wave.",
  insulator: "**Insulators.** They hold the antenna without letting its current through.",
  tower: "**Support towers.** They lift the antenna away from metal, buildings and the ground.",
  feed: "**Feed wire.** It brings the signal from the transmitter, or takes it to the receiver.",
  ground: "**Ground.** Here the antenna stands on an insulator, so it isn't connected to the ground.",
};
const towerFig = (host) => {
  const f = frame(host, "scene", "is-single");
  const c = canvas(f.pane.scene, 520, 270, "An antenna held between two towers by insulators");
  const paths = ["M150 84H86L74 160L66 250", "M370 84H434L446 160L454 250", "M260 212V250"].map((d) => charge(c.flow, d, { cls: "tone-v", space: 22 }));
  const good = charge(c.flow, "M176 221C214 220 240 214 260 206V94", { cls: "tone-i", space: 22 });
  let [on, metal, t] = ["insulator", false, 0];
  const update = () => {
    c.draw(tower(on, { metal }), towerLabels(on));
    paths.forEach((q) => { q.show(metal); q.speed = 46; });
    f.say(metal ? "**Metal instead of insulators.** The current runs down the towers into the ground, and hardly any is left to radiate." : PARTS[on]);
    f.reach(metal);
  };
  choose(f.controls, { name: "Part", value: on, options: [["insulator", "Insulators"], ["tower", "Towers"], ["top", "Flat top"], ["radiator", "Radiator"], ["feed", "Feed wire"], ["ground", "Ground"]], on: (x) => { on = x; metal = false; hold.set(false); update(); } });
  const hold = choose(f.controls, { name: "What holds the antenna", value: false, options: [[false, "Held by insulators"], [true, "Held by metal"]], on: (x) => { metal = x; if (x) on = ""; update(); } });
  update();
  animate(host, (dt) => { t += dt; good.speed = 70 * Math.cos(t * 5); good.step(dt); if (metal) paths.forEach((q) => q.step(dt)); });
};

/* Three feeds, and where the lecture draws the limits */
const FEEDS = {
  line: ["Transmission line", "**Transmission line**, up to 30 MHz. Two wires side by side. Simple and cheap, but open: at higher frequencies it starts to radiate."],
  coax: ["Coaxial cable", "**Coaxial cable**, up to 1000 MHz. One wire inside the other, so the wave stays between them."],
  horn: ["Waveguide and horn", "**Horn**, above 1000 MHz. A hollow metal guide with no wire inside. It widens at the end and lets the wave out."],
};
const feed = (host) => {
  const f = frame(host, "scene", "is-single");
  const c = canvas(f.pane.scene, 640, 270, "The three kinds of feed line on a frequency scale");
  let hzNow = 1e7;
  const X = (v) => 40 + (560 * Math.log10(v / 1e6)) / Math.log10(3e4);
  const [a, b] = [X(3e7), X(1e9)];
  const seen = new Set();
  const update = () => {
    const k = feedFor(hzNow);
    seen.add(k);
    const on = (n) => (n === k ? "is-lit" : "is-dim");
    const mid = [(40 + a) / 2, (a + b) / 2, (b + 600) / 2];
    c.draw("", `<g class="${on("line")}" transform="translate(${mid[0]} 90)"><path class="metal-line" d="M-62 -13H62M-62 13H62"/><path class="spacer" d="M-36 -13V13M0 -13V13M36 -13V13"/></g>
      <g class="${on("coax")}" transform="translate(${mid[1]} 90)"><path class="jacket" d="M-72 -22H10V22H-72Z"/><path class="braid" d="M10 -17H34V17H10Z"/><path class="dielectric" d="M34 -11H54V11H34Z"/><path class="metal-line" d="M54 0H74"/></g>
      <g class="${on("horn")}" transform="translate(${mid[2]} 90)"><path class="sheet-metal" d="M-68 -13H-6L52 -42V42L-6 13H-68Z"/><path class="wavefront" d="M62 -30Q74 0 62 30M74 -36Q88 0 74 36"/></g>
      ${Object.entries(FEEDS).map(([n, [name]], i) => label(mid[i], 158, name, { cls: n === k ? "strong" : "" })).join("")}
      ${[["line", 40, a], ["coax", a, b], ["horn", b, 600]].map(([n, x0, x1]) => `<rect class="band ${on(n)}" x="${x0 + 2}" y="186" width="${x1 - x0 - 4}" height="16" rx="5"/>`).join("")}
      ${[[1e6, "1 MHz"], [3e7, "30 MHz"], [1e9, "1000 MHz"], [3e10, "30 GHz"]].map(([v, s]) => label(X(v), 222, s, { cls: [3e7, 1e9].includes(v) ? "strong" : "tick" })).join("")}
      <path class="ink" d="M${X(hzNow)} 184l-8 -12h16z"/>${label(X(hzNow), 250, hz(hzNow), { cls: "accent strong" })}`);
    f.say(FEEDS[k][1]);
    f.reach(seen.size === 3);
  };
  listSlider(f.controls, { label: "Frequency, $f$", name: "Frequency", values: FREQS, value: hzNow, show: hz, on: (x) => { hzNow = x; update(); } });
  update();
};

/* A line, an antenna, and what bounces back between them */
const LINES = [50, 70, 75, 100, 150, 300];
const match = (host) => {
  const f = frame(host, "scene", "is-single");
  const c = canvas(f.pane.scene, 640, 230, "A transmission line that meets an antenna");
  const go = charge(c.flow, "M76 92H452", { cls: "tone-p", space: 30, r: 5 });
  const back = charge(c.flow, "M452 128H76", { cls: "tone-v", space: 30, r: 5 });
  let [zt, za, box] = [75, 300, false];
  const update = () => {
    const lost = box ? 0 : reflected(zt, za);
    const pct = lost * 100;
    c.draw(`${wire("M76 74H452M76 146H452")}`, `<rect class="sym body" x="24" y="74" width="52" height="72" rx="6"/><path class="sym thin" d="M36 110q7 -16 14 0t14 0"/>${label(50, 168, "Transmitter")}
      ${box ? `<rect class="match-box" x="372" y="62" width="80" height="96" rx="8"/>${label(412, 103, "Matching")}${label(412, 121, "circuit")}` : ""}
      <path class="rod-wire" d="M452 74H520V18M452 146H520V202"/>${lost < 0.999 ? `<g class="wavefront" opacity="${(1 - lost).toFixed(2)}"><path d="M540 70Q562 110 540 150M558 58Q586 110 558 162M576 46Q610 110 576 174"/></g>` : ""}
      ${label(240, 50, `Line, $Z_T$ = ${zt} Ω`, { cls: "strong" })}${label(512, 110, `$Z_{in}$ = ${za} Ω`, { at: "end", cls: "strong halo" })}
      ${label(240, 178, pct > 0.005 ? `${num(pct, 2)}% comes back` : "Nothing comes back", { cls: pct > 0.005 ? "tone-v strong" : "tone-p strong" })}`);
    go.speed = 80; back.speed = 80;
    back.show(lost > 1e-6);
    c.flow.children[1].style.opacity = Math.min(1, 0.25 + Math.sqrt(lost));
    f.live(box ? `Z_T = Z_{c1} = ${zt}\\,\\Omega,\\quad Z_{c2} = Z_{in} = ${za}\\,\\Omega` : `\\text{returned} = \\left(\\frac{Z_{in} - Z_T}{Z_{in} + Z_T}\\right)^2 = \\left(\\frac{${za} - ${zt}}{${za} + ${zt}}\\right)^2 = ${num(pct, 3)}\\,\\%`);
    f.reach(!box && za === 150 && zt === 150, za === 300 && zt === 50 && lost === 0);
  };
  const row = (name, options, value, on) => { const g = choose(f.controls, { name, value, options, on }); g.group.prepend(Object.assign(document.createElement("span"), { className: "choose-name", textContent: name })); };
  row("Line", LINES.map((z) => [z, `${z} Ω`]), zt, (x) => { zt = x; update(); });
  row("Antenna", [75, 150, 300].map((z) => [z, `${z} Ω`]), za, (x) => { za = x; update(); });
  row("In between", [[false, "Nothing"], [true, "Matching circuit"]], box, (x) => { box = x; update(); });
  update();
  animate(host, (dt) => { go.step(dt); back.step(dt); });
};

const problem = (host) => board(host, {
  title: "Six lines on the left, three antennas on the right",
  art: (n) => `${LINES.map((z, i) => { const used = { 75: 2, 150: 3, 300: 4 }[z]; return `<g class="${used && n >= used ? "is-lit" : ""}"><rect class="tag" x="30" y="${14 + i * 46}" width="92" height="34" rx="8"/>${label(76, 31 + i * 46, `${z} Ω`, { cls: used && n >= used ? "strong" : "" })}</g>`; }).join("")}
    ${[75, 150, 300].map((z, i) => { const y = 54 + i * 92; const from = 31 + LINES.indexOf(z) * 46; return `${n >= i + 2 ? `<path class="link" d="M122 ${from}C190 ${from} 200 ${y} 268 ${y}"/>` : ""}<path class="rod-wire" d="M290 ${y - 5}H312V${y - 34}M290 ${y + 5}H312V${y + 34}"/>${label(328, y, `${z} Ω`, { at: "start", cls: "strong" })}`; }).join("")}`,
  rows: [["Z_{in}", "75,\\;150,\\;300\\,\\Omega", 0], ["\\text{condition}", "Z_{T.L} = Z_{in}", 1], ["Z_{T.L,1}", "75\\,\\Omega", 2], ["Z_{T.L,2}", "150\\,\\Omega", 3], ["Z_{T.L,3}", "300\\,\\Omega", 4]],
});

if (typeof document !== "undefined") mount({ wave, size, tower: towerFig, feed, match, problem });
