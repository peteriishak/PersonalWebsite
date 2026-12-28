import { drag, frame, mount, slider } from "../../ee/lib/ui.js";
import { canvas, label } from "../../ee/lib/draw.js";
import { num, numTex } from "../../ee/lib/format.js";
import { polar } from "../lib/polar.js";
import { ball, circle, solid } from "../lib/solid.js";
import { board } from "../lib/kit.js";
import { beam, coneFor, cosine, dB, deg, firstNull, halfPower, quickD, rad, solidAngle } from "../lib/model.js";

/* cos^n: the same total power, pushed forward. D = 2(n + 1) */
const squeeze = (host) => {
  const f = frame(host, "ball round");
  const s = solid(f.pane.ball, { title: "The pattern and the round balloon with the same power", zoom: 100, cy: 235, pitch: 0.25 });
  const p = polar(f.pane.round, { title: "The same two shapes from the side", cy: 170 });
  let n = 1;
  const update = () => {
    const D = 2 * (n + 1);
    const pat = cosine(n);
    const k = 2 / Math.max(2, D); // the longest thing always fits
    s.draw({
      faces: [{ r: (t) => k * D * pat(t), theta: [0, Math.PI / 2], tone: "p", alpha: 0.9, nt: 30, np: 36 }, { r: () => k, tone: "soft", alpha: 0.16, nt: 14, np: 24 }],
      dots: [{ at: [0, 0, 0], size: 4 }], texts: [{ at: [0, 0, k * D], text: `${num(D)} times isotropic`, tone: "p", strong: true, dy: -14 }],
    });
    p.draw({ max: D, bare: true, rings: [1], marks: [{ fn: () => 1, cls: "is-dash" }, { fn: (t) => D * pat(t), tone: "p" }, { text: "isotropic", deg: 180, r: 1 / D + 0.12 }, { text: `D = ${num(D)}`, deg: 0, r: 1.1, tone: "p", cls: "strong" }] });
    f.live(`D = \\frac{\\cp{U_{max}}}{\\cp{U_i}} = ${numTex(D)},\\qquad 10\\log(${numTex(D)}) = ${numTex(dB(D))}\\,\\mathrm{dB}`);
    f.reach(D === 10);
  };
  slider(f.controls, { label: "Squeeze the balloon", name: "Directivity", min: 0, max: 20, step: 1, value: n, tone: "p", show: (x) => `D = ${2 * (x + 1)}`, on: (x) => { n = x; update(); } });
  update();
};

const intensity = (host) => {
  const f = frame(host, "scene", "is-single");
  const c = canvas(f.pane.scene, 520, 284, "A cone of power that spreads out with distance");
  let [r, lo, hi] = [3, Infinity, 0];
  const W = 1; // watts in the cone
  const om = 0.25;
  const update = () => {
    const half = coneFor(om);
    const U = W / om;
    const S = U / (r * r);
    const x = 50 + r * 42;
    const h = Math.tan(half) * r * 42;
    c.draw(`<path class="lobe tone-p is-pale" d="M50 125L470 ${125 - Math.tan(half) * 420}V${125 + Math.tan(half) * 420}Z"/>`, `<path class="ray" d="M50 125L470 ${125 - Math.tan(half) * 420}M50 125L470 ${125 + Math.tan(half) * 420}"/><circle class="ink" cx="50" cy="125" r="5"/>
      <ellipse class="slab" cx="${x}" cy="125" rx="${Math.max(3, h * 0.28)}" ry="${h}" style="opacity:${Math.min(1, 0.25 + 0.75 / r).toFixed(2)}"/><path class="size" d="M50 254H${x}M50 248v12M${x} 248v12"/>${label((50 + x) / 2, 272, `$r$ = ${num(r)} m`)}
      ${label(140, 24, `$U$ = ${num(U)} W/sr`, { cls: "tone-p strong" })}${label(140, 46, `$P$ = ${num(S)} W/m²`, { cls: "strong" })}`);
    f.live(`\\cp{U} = \\cp{P}\\,r^2 = ${numTex(S)}\\times${numTex(r)}^2 = \\cp{${numTex(U)}\\,\\mathrm{W/sr}}`);
    [lo, hi] = [Math.min(lo, r), Math.max(hi, r)];
    f.reach(hi / lo >= 10);
  };
  const s = slider(f.controls, { label: "Distance, $r$", name: "Distance", min: 1, max: 10, step: 0.5, value: r, show: (x) => `${x} m`, on: (x) => { r = x; update(); } });
  drag(c.svg, (x) => { r = Math.max(1, Math.min(10, Math.round((x - 50) / 21) / 2)); s.set(r); update(); });
  update();
};

const area = (host) => {
  const f = frame(host, "real cone");
  const s = solid(f.pane.real, { title: "The real pattern with all its lobes", zoom: 200, cy: 262, pitch: 0.28 });
  const q = solid(f.pane.cone, { title: "One cone that carries the same power at full strength", zoom: 200, cy: 262, pitch: 0.28 });
  let a = 2;
  const update = () => {
    const pat = beam(a);
    const om = solidAngle(pat);
    const half = coneFor(om);
    const D = (4 * Math.PI) / om;
    s.draw({ faces: [{ r: pat, tone: "p", alpha: 0.95, nt: 110, np: 32 }], texts: [{ at: [0, 0, -0.18], text: "The real pattern", dy: 26, strong: true }] });
    q.draw({
      faces: [{ quads: Array.from({ length: 36 * 8 }, (_, i) => { const [j, k] = [i % 36, Math.floor(i / 36)]; const [p0, p1] = [(j * Math.PI) / 18, ((j + 1) * Math.PI) / 18]; return [ball(k / 8, half, p0), ball(k / 8, half, p1), ball((k + 1) / 8, half, p1), ball((k + 1) / 8, half, p0)]; }), tone: "p", alpha: 0.55 }, { r: () => 1, theta: [0, half], tone: "p", alpha: 0.9, nt: 5, np: 36 }],
      lines: [{ pts: circle(Math.sin(half), Math.cos(half)), tone: "p", width: 2 }],
      texts: [{ at: [0, 0, -0.18], text: `The cone, Ω = ${num(om)} sr`, dy: 26, strong: true }],
    });
    f.live(`D = \\frac{4\\pi}{\\Omega_A} = \\frac{12.57}{${numTex(om)}} = ${numTex(D)}`);
    f.reach(D > 100);
  };
  slider(f.controls, { label: "Width of the antenna", name: "Width of the antenna in wavelengths", min: 1.2, max: 6, step: 0.1, value: a, tone: "q", show: (x) => `${num(x)} λ`, on: (x) => { a = x; update(); } });
  update();
};

const minor = (host) => {
  const f = frame(host, "round bars");
  const p = polar(f.pane.round, { title: "Main lobe and minor lobes, on a decibel scale" });
  const c = canvas(f.pane.bars, 400, 340, "How the beam solid angle splits into main lobe and minor lobes");
  let k = 100;
  const a = 2;
  const n = firstNull(a);
  const M = solidAngle(beam(a), 0, n);
  const m0 = solidAngle(beam(a), n, Math.PI);
  const update = () => {
    const pat = beam(a, k / 100);
    const m = (m0 * k) / 100;
    const e = M / (M + m);
    p.draw({ db: true, turn: 100, marks: [{ fn: pat, from: deg(n), to: 360 - deg(n), tone: "v" }, { fn: pat, from: -deg(n), to: deg(n), tone: "p", cls: "is-strong" }] });
    const w = 330;
    c.draw("", `${label(35, 66, "All lobes together, $Ω_A$", { at: "start" })}<rect class="slab" x="35" y="82" width="${w * e}" height="52" rx="6"/><rect class="slab tone-v" x="${35 + w * e + (e < 1 ? 2 : 0)}" y="82" width="${Math.max(0, w * (1 - e) - 2)}" height="52" rx="6"/>
      ${label(35, 176, `Main lobe, $Ω_M$ = ${num(M)} sr`, { at: "start", cls: "tone-p strong" })}${label(35, 200, `Beam efficiency ${num(e * 100)}%`, { at: "start" })}
      ${label(35, 244, `Minor lobes, $Ω_m$ = ${num(m)} sr`, { at: "start", cls: "tone-v strong" })}${label(35, 268, `Stray factor ${num((1 - e) * 100)}%`, { at: "start" })}`);
    f.live(`\\varepsilon_M + \\varepsilon_m = \\frac{\\cp{${numTex(M)}}}{${numTex(M + m)}} + \\frac{\\cv{${numTex(m)}}}{${numTex(M + m)}} = ${e.toFixed(3)} + ${(1 - e).toFixed(3)} = 1`);
    f.reach(e >= 0.9);
  };
  slider(f.controls, { label: "Strength of the minor lobes", name: "Strength of the minor lobes", min: 0, max: 200, step: 5, value: k, tone: "v", show: (x) => `${x}%`, on: (x) => { k = x; update(); } });
  update();
};

const quick = (host) => {
  const f = frame(host, "ball face");
  const s = solid(f.pane.ball, { title: "The beam as a patch on a sphere", zoom: 128, yaw: 0, pitch: 0.12 });
  const c = canvas(f.pane.face, 400, 340, "The beam seen from the front, in degrees");
  let [a, b] = [30, 30];
  const update = () => {
    const D = quickD(a, b);
    const k = 130 / 45;
    const [ta, tb] = [rad(a / 2), rad(b / 2)];
    // A patch that is ta tall and tb wide, looking at the viewer
    const at = (u, v) => { const [e, z] = [u * ta, v * tb]; return [Math.cos(e) * Math.sin(z), -Math.cos(e) * Math.cos(z), Math.sin(e)]; };
    const ring = (q) => Array.from({ length: 33 }, (_, i) => at(q * Math.sin((i * Math.PI) / 16), q * Math.cos((i * Math.PI) / 16)));
    const quads = [];
    for (let j = 0; j < 5; j += 1) { const [r0, r1] = [ring(j / 5), ring((j + 1) / 5)]; for (let i = 0; i < 32; i += 1) quads.push([r0[i], r0[i + 1], r1[i + 1], r1[i]]); }
    s.draw({ faces: [{ r: () => 0.99, tone: "soft", alpha: 0.12, nt: 14, np: 24 }, { quads, tone: "p", alpha: 0.95 }], lines: Array.from({ length: 8 }, (_, i) => ({ pts: [[0, 0, 0], ring(1)[i * 4]], tone: "p", width: 1, alpha: 0.6 })), dots: [{ at: [0, 0, 0], size: 4 }] });
    c.draw(`<path class="grid" d="${[-45, -30, -15, 0, 15, 30, 45].map((d) => `M${200 + d * k} 30V290M70 ${160 + d * k}H330`).join("")}"/>`, `<ellipse class="lobe tone-p is-strong" cx="200" cy="160" rx="${(b / 2) * k}" ry="${(a / 2) * k}"/>
      <path class="size" d="M${200 - (b / 2) * k} 304H${200 + (b / 2) * k}M${200 - (b / 2) * k} 298v12M${200 + (b / 2) * k} 298v12M346 ${160 - (a / 2) * k}V${160 + (a / 2) * k}M340 ${160 - (a / 2) * k}h12M340 ${160 + (a / 2) * k}h12"/>${label(200, 324, `$ϕ$ = ${b}°`, { cls: "strong" })}${label(358, 160, `$θ$ = ${a}°`, { at: "start", cls: "strong" })}`);
    f.live(`D \\approx \\frac{40000}{\\theta_{HP}\\,\\phi_{HP}} = \\frac{40000}{${a}\\times${b}} = ${numTex(D, 4)},\\qquad ${numTex(dB(D))}\\,\\mathrm{dB}`);
    f.reach(Math.abs(D - 1000) < 1 && a !== b);
  };
  slider(f.controls, { label: "Height of the beam, $\\theta_{HP}$", name: "Half-power beamwidth, vertical", min: 2, max: 60, step: 1, value: a, tone: "p", show: (x) => `${x}°`, on: (x) => { a = x; update(); } });
  slider(f.controls, { label: "Width of the beam, $\\phi_{HP}$", name: "Half-power beamwidth, horizontal", min: 2, max: 60, step: 1, value: b, tone: "p", show: (x) => `${x}°`, on: (x) => { b = x; update(); } });
  update();
};

const problem = (host) => {
  const h = halfPower(cosine(1));
  return board(host, {
    title: "The pattern cosine theta with its half-power points", h: 280,
    art: (n) => {
      const [x, y, R] = [200, 214, 170];
      const pts = Array.from({ length: 91 }, (_, i) => { const t = rad(i * 2 - 90); const r = R * Math.cos(t); return `${(x + r * Math.sin(t)).toFixed(1)} ${(y - r * Math.cos(t)).toFixed(1)}`; });
      const end = (t, r) => `${(x + r * Math.sin(t)).toFixed(1)} ${(y - r * Math.cos(t)).toFixed(1)}`;
      return `<path class="earth" d="M40 ${y}H360"/><path class="lobe tone-p ${n >= 4 ? "is-strong" : ""}" d="M${pts.join("L")}Z"/><path class="ray is-thin" d="M${x} ${y}V24"/>${label(x + 10, 34, "$B_0$", { at: "start", cls: "tone-p strong" })}
        ${n >= 1 ? `<path class="ray tone-v" d="M${x} ${y}L${end(h, R * 0.9)}"/><circle class="point tone-v" cx="${end(h, R / 2).split(" ")[0]}" cy="${end(h, R / 2).split(" ")[1]}" r="6"/>${label(x + 152, y - 64, "60°", { at: "start", cls: "tone-v strong" })}` : ""}
        ${n >= 2 ? `<path class="ray tone-v" d="M${x} ${y}L${end(-h, R * 0.9)}"/><circle class="point tone-v" cx="${end(-h, R / 2).split(" ")[0]}" cy="${end(-h, R / 2).split(" ")[1]}" r="6"/><path class="arc tone-v" d="M${end(-h, 60)}A60 60 0 0 1 ${end(h, 60)}"/>${label(x, y - 76, "120°", { cls: "tone-v strong halo" })}` : ""}
        ${label(x, 252, n >= 5 ? "Exact 4, quick 2.86" : n >= 3 ? "Quick value 2.86" : "$U$ = $B_0$ cos θ", { cls: "strong" })}`;
    },
    rows: [["U", "B_0\\cos\\theta", 0], ["\\theta_{half}", "60^\\circ", 1], ["\\theta_{1r} = \\theta_{2r}", "2\\pi/3", 2], ["D_{quick}", "2.86", 3], ["\\Omega_A", "\\pi\\;\\mathrm{sr}", 4], ["D_{exact}", "4", 5], ["\\text{error}", "28.5\\,\\%", 6]],
  });
};

if (typeof document !== "undefined") mount({ squeeze, intensity, area, minor, quick, problem });
