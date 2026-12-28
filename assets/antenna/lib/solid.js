// Small 3D drawings on a canvas: pattern surfaces, wires and labels. Drag to turn, or use the arrow keys.
// z points up. A pattern is a surface r(theta, phi) with theta from z.

import { TONES } from "../../ee/lib/format.js";

const INK = "#32271f";
const PAPER = "#fdf9f2";
const colour = (tone) => TONES[tone] || (tone === "soft" ? "#8b7a6a" : INK);
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (hex, k) => { const [a, b] = [channels(k > 0 ? "#ffffff" : "#20160f"), channels(hex)]; const t = Math.abs(k); return `rgb(${b.map((c, i) => Math.round(c + (a[i] - c) * t)).join(",")})`; };

export const ball = (r, theta, phi) => [r * Math.sin(theta) * Math.cos(phi), r * Math.sin(theta) * Math.sin(phi), r * Math.cos(theta)];
/** Points along a curve given by p(t) for t from 0 to 1 */
export const curve = (p, n = 60) => Array.from({ length: n + 1 }, (_, i) => p(i / n));
export const circle = (r, z = 0, n = 60) => curve((t) => [r * Math.cos(2 * Math.PI * t), r * Math.sin(2 * Math.PI * t), z], n);

/**
 * solid(host, { w, h, title, zoom, yaw, pitch }) gives draw({ faces, lines, texts, dots })
 *   faces: [{ r(theta, phi), tone, alpha, theta: [a, b], phi: [a, b], nt, np }] or [{ quads: [[p, p, p, p], ...], tone, alpha }]
 *   lines: [{ pts, tone, width, dash, alpha }]   texts: [{ at, text, tone, dx, dy }]   dots: [{ at, tone, size }]
 */
export const solid = (host, { w = 400, h = 340, title, zoom = 120, yaw = -0.7, pitch = 0.42, cy = h / 2 }) => {
  host.innerHTML = `<canvas class="solid-view" width="${w * 2}" height="${h * 2}" tabindex="0" role="img" aria-label="${title}. Drag or use the arrow keys to turn it." style="--w:${w}"></canvas>`;
  const cv = host.firstElementChild;
  const g = cv.getContext("2d");
  let scene = { faces: [], lines: [] };
  const me = { cv, yaw, pitch, name(s) { cv.setAttribute("aria-label", `${s}. Drag or use the arrow keys to turn it.`); } };
  // Screen x, y and depth. A larger depth is nearer to the viewer.
  const view = ([x, y, z]) => {
    const [c, s, cp, sp] = [Math.cos(me.yaw), Math.sin(me.yaw), Math.cos(me.pitch), Math.sin(me.pitch)];
    const [a, b] = [x * c - y * s, x * s + y * c];
    return [w / 2 + a * zoom, cy - (z * cp - b * -sp) * zoom, -b * cp + z * sp];
  };
  const quadsOf = (m) => {
    if (m.quads) return m.quads;
    const [t0, t1] = m.theta || [0, Math.PI];
    const [p0, p1] = m.phi || [0, 2 * Math.PI];
    const [nt, np] = [m.nt || 36, m.np || 40];
    const grid = Array.from({ length: nt + 1 }, (_, i) => { const t = t0 + ((t1 - t0) * i) / nt; return Array.from({ length: np + 1 }, (_, j) => { const p = p0 + ((p1 - p0) * j) / np; return ball(m.r(t, p), t, p); }); });
    const out = [];
    for (let i = 0; i < nt; i += 1) for (let j = 0; j < np; j += 1) out.push([grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]]);
    return out;
  };
  let wait = 0;
  const paint = () => {
    wait = 0;
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, w, h);
    const jobs = [];
    for (const m of scene.faces || []) {
      m.made ||= quadsOf(m);
      const base = colour(m.tone);
      for (const q of m.made) {
        const v = q.map(view);
        const [a, b] = [[v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]], [v[3][0] - v[1][0], v[3][1] - v[1][1], v[3][2] - v[1][2]]];
        const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], (a[0] * b[1] - a[1] * b[0]) / zoom];
        // x and y are in pixels and depth is not, so scale before measuring the slope
        const len = Math.hypot(n[0], n[1], n[2]) || 1;
        if (len < 1e-5) continue;
        const light = Math.abs((n[0] * -0.35 + n[1] * -0.6 + n[2] * 0.72 * Math.sign(n[2] || 1)) / len);
        jobs.push([(v[0][2] + v[1][2] + v[2][2] + v[3][2]) / 4, () => {
          g.globalAlpha = m.alpha ?? 1;
          g.beginPath();
          v.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
          g.closePath();
          g.fillStyle = mix(base, 0.62 - 0.5 * (1 - light));
          g.fill();
          g.strokeStyle = mix(base, m.alpha < 1 ? 0.3 : 0.18);
          g.lineWidth = 0.5;
          g.stroke();
        }]);
      }
    }
    for (const l of scene.lines || []) {
      const v = l.pts.map(view);
      for (let i = 1; i < v.length; i += 1) {
        if (l.dash && i % 2) continue;
        const [p, q] = [v[i - 1], v[i]];
        jobs.push([(p[2] + q[2]) / 2 + (l.lift ?? 0.02), () => {
          g.globalAlpha = l.alpha ?? 1;
          g.strokeStyle = colour(l.tone);
          g.lineWidth = l.width || 1.5;
          g.lineCap = "round";
          g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
        }]);
      }
    }
    for (const d of scene.dots || []) { const [x, y, z] = view(d.at); jobs.push([z + 0.05, () => { g.globalAlpha = 1; g.fillStyle = colour(d.tone); g.beginPath(); g.arc(x, y, d.size || 4, 0, 7); g.fill(); }]); }
    jobs.sort((a, b) => a[0] - b[0]).forEach(([, go]) => go());
    g.globalAlpha = 1;
    for (const t of scene.texts || []) {
      const [x, y] = view(t.at);
      g.font = `${t.strong ? 500 : 400} 14.5px Geist, sans-serif`;
      g.textAlign = t.align || "center";
      g.textBaseline = "middle";
      g.lineJoin = "round";
      g.lineWidth = 5;
      g.strokeStyle = PAPER;
      g.strokeText(t.text, x + (t.dx || 0), y + (t.dy || 0));
      g.fillStyle = colour(t.tone || "ink");
      g.fillText(t.text, x + (t.dx || 0), y + (t.dy || 0));
    }
  };
  const ask = () => { if (!wait) wait = requestAnimationFrame(paint); };
  me.draw = (s) => { scene = s; ask(); };
  me.paint = ask;
  me.turn = (dy, dp) => { me.yaw += dy; me.pitch = Math.max(-0.2, Math.min(1.5, me.pitch + dp)); ask(); me.onturn?.(); };
  let last = null;
  cv.addEventListener("pointerdown", (e) => { cv.setPointerCapture(e.pointerId); last = [e.clientX, e.clientY]; });
  cv.addEventListener("pointermove", (e) => { if (!last || !cv.hasPointerCapture(e.pointerId)) return; me.turn((e.clientX - last[0]) * -0.011, (e.clientY - last[1]) * 0.009); last = [e.clientX, e.clientY]; });
  cv.addEventListener("pointerup", () => { last = null; });
  cv.addEventListener("keydown", (e) => { const m = { ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key]; if (m) { e.preventDefault(); me.turn(...m); } });
  return me;
};
