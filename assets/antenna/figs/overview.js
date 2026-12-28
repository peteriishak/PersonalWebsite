// The beam on the front page. Every cell adds up the waves of a row of small sources, so the beam is computed, not drawn.

import { animate, frame, mount, slider } from "../../ee/lib/ui.js";
import { field } from "../lib/field.js";

const hero = (host) => {
  const f = frame(host, "wave", "is-single is-wide");
  const [w, h, lam, y0] = [1080, 420, 44, 392];
  const p = field(f.pane.wave, { w, h, cell: 5, title: "Waves leaving a row of small antennas and joining into a beam" });
  let [width, aim, t] = [1, 0, 0];
  const update = () => {
    const n = Math.round(width * 2) + 1;
    const xs = Array.from({ length: n }, (_, i) => w / 2 + (i - (n - 1) / 2) * (lam / 2));
    const k = (2 * Math.PI) / lam;
    const s = Math.sin((aim * Math.PI) / 180);
    const loud = 1.5 / n ** 0.62;
    p.set((x, y) => {
      if (y > y0 - 6) return null;
      let [a, b] = [0, 0];
      for (const x1 of xs) {
        const r = Math.hypot(x - x1, y - y0);
        const q = k * r - k * (x1 - w / 2) * s;
        const m = 1 / Math.sqrt(1 + r / 60);
        a += m * Math.cos(q); b += m * Math.sin(q);
      }
      return [Math.min(1, loud * Math.hypot(a, b)), Math.atan2(b, a)];
    });
    p.svg.innerHTML = `<path class="earth" d="M0 ${y0 + 8}H${w}"/>${xs.map((x) => `<circle class="src" cx="${x}" cy="${y0}" r="6"/>`).join("")}`;
    p.paint(t);
    f.reach(width >= 6, Math.abs(aim) >= 20 && width >= 3);
  };
  slider(f.controls, { label: "Width of the antenna", name: "Width of the antenna in wavelengths", min: 0, max: 10, step: 0.5, value: width, tone: "q", show: (x) => (x ? `${x} λ` : "one point"), on: (x) => { width = x; update(); } });
  slider(f.controls, { label: "Aim", name: "Aim of the beam in degrees", min: -45, max: 45, step: 1, value: aim, tone: "p", show: (x) => `${x}°`, on: (x) => { aim = x; update(); } });
  update();
  animate(host, (dt) => { t += dt * 5; p.paint(t); });
};
if (typeof document !== "undefined") mount({ hero });
