// Waves seen from the side, painted on a small canvas: clay where the electric field points one way, blue where it points the other.

const [PAPER, UP, DOWN] = [[253, 249, 242], [196, 92, 42], [44, 118, 178]];
const LUT = Array.from({ length: 511 }, (_, i) => { const v = (i - 255) / 255; const to = v > 0 ? UP : DOWN; const k = Math.abs(v) ** 0.85; return PAPER.map((c, j) => Math.round(c + (to[j] - c) * k)); });

/**
 * field(host, { w, h, title, cell }) gives set(wave) and paint(phase).
 * wave(x, y) gives [strength from 0 to 1, phase in radians] at a point of the drawing, or null outside the wave.
 */
export const field = (host, { w = 640, h = 300, title, cell = 4 }) => {
  const [nx, ny] = [Math.ceil(w / cell), Math.ceil(h / cell)];
  host.innerHTML = `<div class="field" style="--w:${w};aspect-ratio:${w}/${h}"><canvas width="${nx}" height="${ny}"></canvas><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}"></svg></div>`;
  const [cv, svg] = host.firstElementChild.children;
  const g = cv.getContext("2d");
  const img = g.createImageData(nx, ny);
  const amp = new Float32Array(nx * ny);
  const pha = new Float32Array(nx * ny);
  return {
    svg,
    set(wave) { for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) { const r = wave((i + 0.5) * cell, (j + 0.5) * cell); const k = j * nx + i; amp[k] = r ? Math.min(1, r[0]) : 0; pha[k] = r ? r[1] : 0; } },
    paint(t) {
      for (let k = 0; k < amp.length; k += 1) {
        const c = LUT[Math.round(255 + 255 * amp[k] * Math.cos(pha[k] - t))];
        const o = k * 4;
        img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    },
  };
};
/** The wave of an upright wire at (x0, y0): nothing off its ends, strongest straight out, weaker with distance */
export const fromWire = (x0, y0, lam, { near = 14, gain = 1 } = {}) => (x, y) => {
  const [dx, dy] = [x - x0, y - y0];
  const r = Math.hypot(dx, dy) || 1;
  if (r < near) return [0, 0];
  return [gain * Math.min(1, 2.1 / Math.sqrt(1 + r / 26)) * (Math.abs(dx) / r), (2 * Math.PI * r) / lam];
};
