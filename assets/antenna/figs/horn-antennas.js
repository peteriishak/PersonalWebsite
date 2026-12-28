import { choose, frame, mount, slider } from "../../ee/lib/ui.js";
import { canvas, label } from "../../ee/lib/draw.js";
import { num, numTex } from "../../ee/lib/format.js";
import { polar } from "../lib/polar.js";
import { circle, solid } from "../lib/solid.js";
import { board, hz, listSlider, metresTex, spring } from "../lib/kit.js";
import { C, beam, cosine, dB, dipole, helixBeam, hornD, hornGain, hornWidth, short } from "../lib/model.js";

/* A guide that opens up. E is vertical (z), H is horizontal (x), and the wave leaves along -y towards the viewer. */
const [GA, GB] = [0.42, 0.2];
const shape = (host) => {
  const f = frame(host, "ball", "is-single");
  const s = solid(f.pane.ball, { w: 560, h: 340, title: "A horn antenna", zoom: 170, yaw: 0.75, pitch: 0.3 });
  let [kind, e, h] = ["square", 0, 1];
  let sectoral = false;
  const update = () => {
    const round = kind === "round";
    const [w, t] = [GA + h * 0.75, GB + e * 0.85];
    const [y0, y1, y2] = [0.75, 0.15, -0.65];
    let faces;
    let lines;
    if (round) {
      const ring = (r, y) => circle(r, 0, 40).map(([a, b]) => [a, y, b]);
      const R = 0.16 + 0.42 * Math.max(e, h, 0.25);
      const skin = (a, b) => a.slice(1).map((_, i) => [a[i], a[i + 1], b[i + 1], b[i]]);
      const [r0, r1, r2] = [ring(0.16, y0), ring(0.16, y1), ring(R, y2)];
      faces = [{ quads: [...skin(r0, r1), ...skin(r1, r2)], tone: "soft", alpha: 0.6 }];
      lines = [r0, r1, r2].map((pts) => ({ pts, width: 1.8 }));
    } else {
      const box = (a, b, y) => [[-a / 2, y, -b / 2], [a / 2, y, -b / 2], [a / 2, y, b / 2], [-a / 2, y, b / 2], [-a / 2, y, -b / 2]];
      const [b0, b1, b2] = [box(GA, GB, y0), box(GA, GB, y1), box(w, t, y2)];
      const fine = (a, b) => [0, 1, 2, 3].flatMap((i) => Array.from({ length: 6 }, (_, j) => { const at = (p, q, k) => p.map((v, n) => v + ((q[n] - v) * k) / 6); return [at(a[i], b[i], j), at(a[i + 1], b[i + 1], j), at(a[i + 1], b[i + 1], j + 1), at(a[i], b[i], j + 1)]; }));
      faces = [{ quads: [...fine(b0, b1), ...fine(b1, b2)], tone: "soft", alpha: 0.6 }];
      lines = [...[b0, b1, b2].map((pts) => ({ pts, width: 1.8 })), ...[0, 1, 2, 3].flatMap((i) => [{ pts: [b0[i], b1[i]], width: 1.8 }, { pts: [b1[i], b2[i]], width: 1.8 }])];
    }
    const name = round ? "Conical horn" : e && h ? "Pyramidal horn" : e ? "Sectoral E-plane horn" : h ? "Sectoral H-plane horn" : "Just a waveguide";
    s.draw({ faces, lines: [...lines, { pts: [[0, y2, -0.16], [0, y2, 0.16]], tone: "v", width: 3, lift: 2 }, { pts: [[-0.16, y2, 0], [0.16, y2, 0]], tone: "i", width: 3, lift: 2 }], texts: [{ at: [0, y2, 0.16], text: "E", tone: "v", strong: true, dy: -10 }, { at: [0.16, y2, 0], text: "H", tone: "i", strong: true, dx: 12 }] });
    s.name(name);
    f.say(`**${name}.** ${round ? "A round guide that opens in all directions." : e && h ? "It opens along both fields, so the beam is narrow both ways." : e ? "It opens only along the electric field, so the beam is narrow in the E-plane." : h ? "It opens only along the magnetic field, so the beam is narrow in the H-plane." : "Nothing opens up. Much of the wave bounces back at the sudden end."}`);
    if (!round && e && !h) sectoral = true;
    f.reach(!round && e && !h, sectoral && !round && e && h);
  };
  choose(f.controls, { name: "Guide", value: kind, options: [["square", "Rectangular guide"], ["round", "Round guide"]], on: (x) => { kind = x; update(); } });
  slider(f.controls, { label: "Open along $\\cv{E}$", name: "Opening along the electric field", min: 0, max: 1, step: 0.1, value: e, tone: "v", show: (x) => (x ? `${num(x * 100)}%` : "closed"), on: (x) => { e = x; update(); } });
  slider(f.controls, { label: "Open along $\\ci{H}$", name: "Opening along the magnetic field", min: 0, max: 1, step: 0.1, value: h, tone: "i", show: (x) => (x ? `${num(x * 100)}%` : "closed"), on: (x) => { h = x; update(); } });
  update();
};

const GHZ = [1, 1.5, 2, 3, 5, 7.5, 10, 15, 20, 30].map((x) => x * 1e9);
const gain = (host) => {
  const f = frame(host, "scene bars");
  const c = canvas(f.pane.scene, 400, 300, "The opening of the horn, with the wavelength to compare");
  const b = canvas(f.pane.bars, 400, 300, "Gain and directivity");
  let [p, q, fr] = [15, 30, 1e10];
  const update = () => {
    const A = (p / 100) * (q / 100);
    const lam = C / fr;
    const [G, D] = [hornGain(A, lam), hornD(A, lam)];
    const k = 4.6;
    c.draw("", `<rect class="opening" x="${200 - (q * k) / 2}" y="${140 - (p * k) / 2}" width="${q * k}" height="${p * k}" rx="3"/>${label(200, 140, `$A$ = ${num(A)} m²`, { cls: "strong halo" })}${label(200, 156 + (p * k) / 2, `${q} cm`, { cls: "strong" })}${label(192 - (q * k) / 2, 140, `${p} cm`, { at: "end", cls: "strong" })}
      <path class="size is-tone tone-q" d="M${200 - lam * 50 * k} 276H${200 + lam * 50 * k}M${200 - lam * 50 * k} 270v12M${200 + lam * 50 * k} 270v12"/>${label(212 + lam * 50 * k, 276, `λ = ${num(lam * 100)} cm`, { at: "start", cls: "tone-q strong" })}`);
    const w = (v) => Math.max(2, (300 * Math.max(0, Math.log10(v))) / 5);
    b.draw("", `${label(40, 60, "Gain, $G$", { at: "start", cls: "tone-p strong" })}<rect class="slab" x="40" y="76" width="${w(G)}" height="28" rx="4"/>${label(40, 122, `${num(G, 4)}, or ${num(dB(G))} dB`, { at: "start", cls: "tone-p strong" })}${label(40, 180, "Directivity, $D$", { at: "start", cls: "strong" })}<rect class="slab tone-soft" x="40" y="196" width="${w(D)}" height="28" rx="4"/>${label(40, 242, `${num(D, 4)}, or ${num(dB(D))} dB`, { at: "start" })}${label(40, 282, "Bars on a log scale", { at: "start", cls: "tick" })}`);
    f.live(`G = \\frac{10A}{\\cq{\\lambda}^2} = \\frac{10\\times${numTex(A)}}{(\\cq{${metresTex(lam)}})^2} = \\cp{${numTex(G, 4)}},\\qquad D = \\frac{7.5A}{\\cq{\\lambda}^2} = ${numTex(D, 4)}`);
    const lecture = (p === 20 && q === 50) || (p === 50 && q === 20);
    f.reach(lecture && fr === 3e9, lecture && Math.abs(G - 1e4) < 1);
  };
  slider(f.controls, { label: "Height of the opening", name: "Height", min: 5, max: 50, step: 5, value: p, tone: "q", show: (x) => `${x} cm`, on: (x) => { p = x; update(); } });
  slider(f.controls, { label: "Width of the opening", name: "Width", min: 5, max: 60, step: 5, value: q, tone: "q", show: (x) => `${x} cm`, on: (x) => { q = x; update(); } });
  listSlider(f.controls, { label: "Frequency, $f$", name: "Frequency", values: GHZ, value: fr, show: hz, on: (x) => { fr = x; update(); } });
  update();
};

const width = (host) => {
  const f = frame(host, "scene beam");
  const c = canvas(f.pane.scene, 400, 320, "The opening of the horn");
  const b = canvas(f.pane.beam, 400, 320, "The beam it makes, seen from the front");
  let [e, h] = [6, 2.5];
  const update = () => {
    const { E, H } = hornWidth(e, h, 1);
    const k = 24;
    c.draw("", `<rect class="opening" x="${200 - (h * k) / 2}" y="${150 - (e * k) / 2}" width="${h * k}" height="${e * k}" rx="3"/><path class="long-arrow tone-v" d="M200 ${150 + e * k * 0.35}V${150 - e * k * 0.35}"/><path class="head tone-v" d="M200 ${142 - e * k * 0.35}l-6 11h12z"/>${label(210 + (h * k) / 2, 150, `$d_E$ = ${num(e)} λ`, { at: "start", cls: "tone-v strong" })}${label(200, 168 + (e * k) / 2, `$d_H$ = ${num(h)} λ`, { cls: "tone-i strong" })}${label(200, 310, "The opening", { cls: "strong" })}`);
    const s = 4;
    b.draw(`<path class="grid" d="${[-30, -20, -10, 0, 10, 20, 30].map((d) => `M${200 + d * s} 20V280M70 ${150 + d * s}H330`).join("")}"/>`, `<ellipse class="lobe tone-p is-strong" cx="200" cy="150" rx="${(H / 2) * s}" ry="${(E / 2) * s}"/>${label(200, 150, `${num(H)}° × ${num(E)}°`, { cls: "strong halo" })}${label(200, 310, "Its beam", { cls: "strong" })}`);
    f.live(`\\phi_E = \\frac{56\\cq{\\lambda}}{\\cv{d_E}} = \\frac{56}{\\cv{${numTex(e)}}} = ${numTex(E)}^\\circ,\\qquad \\phi_H = \\frac{67\\cq{\\lambda}}{\\ci{d_H}} = \\frac{67}{\\ci{${numTex(h)}}} = ${numTex(H)}^\\circ`);
    f.reach(Math.abs(E - H) < 0.35 && Math.abs(e - h) > 0.05);
  };
  slider(f.controls, { label: "Opening along E, $\\cv{d_E}$", name: "Opening along the electric field in wavelengths", min: 1, max: 9, step: 0.5, value: e, tone: "v", show: (x) => `${num(x)} λ`, on: (x) => { e = x; update(); } });
  slider(f.controls, { label: "Opening along H, $\\ci{d_H}$", name: "Opening along the magnetic field in wavelengths", min: 1, max: 9, step: 0.5, value: h, tone: "i", show: (x) => `${num(x)} λ`, on: (x) => { h = x; update(); } });
  update();
};

const half = dipole(0.5);
const waves = `<path class="wavefront" d="M300 110Q322 150 300 190M322 96Q352 150 322 204"/>`;
export const SEVEN = {
  short: ["Short dipole", "**Short dipole.** At most λ/10 long. Simple, D = 1.5, but it wastes a lot as heat. Used to analyse other antennas, and in small receivers.", (t) => short(t), `<path class="rod-wire is-thick" d="M200 128V148M200 152V172"/>${waves}`, "Sideways, a doughnut"],
  half: ["Half-wave dipole", "**Half-wave dipole.** λ/2 long, D = 1.64, about 73 Ω. The usual reference antenna for radio and TV.", (t) => half(Math.abs(t)), `<path class="rod-wire is-thick" d="M200 60V147M200 153V240"/>${waves}`, "Sideways, a flatter doughnut"],
  loop: ["Loop", "**Loop.** Small loops hear in the plane of the ring and have a sharp null through it. Used for direction finding and in AM radios.", (t) => short(t), `<ellipse class="ring-wire is-thick" cx="200" cy="140" rx="84" ry="24"/><path class="ring-wire" d="M194 164V214M206 164V214"/>`, "Along the ring, nothing through it"],
  helix: ["Helix", "**Helix.** In axial mode it sends a strong beam off its end. Used for satellites and space links.", (t) => helixBeam(10, 0.25)(Math.abs(t)), `${spring(200, 226, 34, 30, 5)}`, "Off its end, in axial mode"],
  horn: ["Horn", "**Horn.** High gain, wide bandwidth, light and easy to install. Used for microwaves, to feed dishes and to measure other antennas.", (t) => beam(2.2, 0.4)(t), `<path class="sheet-metal" transform="rotate(-90 200 150)" d="M100 134H190L290 84V216L190 166H100Z"/>`, "Out of its mouth"],
  dish: ["Dish", "**Dish.** A curved mirror that turns the waves of a small feed into one narrow beam. The highest gain of the seven. Used for satellite TV and radar.", (t) => beam(6, 0.3)(t), `<path class="dish-bowl" d="M80 110Q200 280 320 110"/><path class="size" d="M120 158L200 96L280 158"/><circle class="body-dot" cx="200" cy="96" r="9"/>`, "Straight ahead, a very narrow beam"],
  strip: ["Microstrip", "**Microstrip (patch).** A flat metal patch on a thin board over a ground plate. Small, cheap and flat. Used in phones, GPS receivers and Wi-Fi equipment.", (t) => cosine(1.6)(t), `<path class="board-side" d="M70 190L140 130H340L270 190ZM70 190V206H270V190M270 206L340 146V130"/><path class="patch" d="M140 178L178 146H270L232 178Z"/><path class="ring-wire" d="M186 178L172 190"/>`, "Up from the board"],
};
const seven = (host) => {
  const f = frame(host, "scene round");
  const c = canvas(f.pane.scene, 400, 300, "The chosen antenna");
  const p = polar(f.pane.round, { title: "Where it radiates", h: 300, cy: 150, R: 118 });
  const seen = new Set();
  let on = "short";
  const update = () => {
    seen.add(on);
    const [name, say, pat, art, where] = SEVEN[on];
    c.draw("", `${art}${label(200, 280, name, { cls: "strong" })}`);
    p.draw({ rings: [1, 0.5], bare: true, marks: [{ fn: pat, tone: "p", cls: "is-strong" }], over: label(200, 288, where) });
    f.say(say);
    f.reach(seen.size === 7);
  };
  choose(f.controls, { name: "Antenna", value: on, options: Object.entries(SEVEN).map(([k, [name]]) => [k, name]), on: (x) => { on = x; update(); } });
  update();
};

const problem = (host) => board(host, {
  title: "A horn with an opening of 20 by 50 centimetres", h: 280,
  art: (n) => { const lam = n >= 4 ? 5 : 50; return `<rect class="opening" x="75" y="70" width="250" height="100" rx="3"/>${label(200, 52, "50 cm", { cls: "strong" })}${label(64, 120, "20 cm", { at: "end", cls: "strong" })}${n >= 1 ? label(200, 108, "0.1 m²", { cls: "strong halo" }) : ""}${n >= 2 ? `<path class="size is-tone tone-q" d="M${200 - lam / 2} 206H${200 + lam / 2}M${200 - lam / 2} 200v12M${200 + lam / 2} 200v12"/>${label(200, 228, `λ at ${n >= 4 ? 30 : 3} GHz`, { cls: "tone-q strong" })}` : ""}${n >= 3 ? label(200, 134, `Gain ${n >= 5 ? "10,000" : "100"}`, { cls: "tone-p strong halo" }) : ""}`; },
  rows: [["A", "0.1\\,\\mathrm{m^2}", 1], ["\\lambda_{3\\,GHz}", "0.1\\,\\mathrm{m}", 2], ["G,\\;D", "100,\\;75", 3], ["\\lambda_{30\\,GHz}", "0.01\\,\\mathrm{m}", 4], ["G,\\;D", "10{,}000,\\;7500", 5]],
});

if (typeof document !== "undefined") mount({ shape, gain, width, seven, problem });
