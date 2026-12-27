// The drawing on each course card. The curves are worked out, not sketched: the field lines are traced from two charges.
import { arrow, gap, resistor, vsource, wire } from "../../assets/ee/lib/draw.js";

const f = (x) => Number(x.toFixed(1));
const svg = (body) => `<svg class="art" viewBox="0 0 240 130" aria-hidden="true">${body}</svg>`;
const curve = (fn, from, to, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const t = from + ((to - from) * i) / n; const [x, y] = fn(t); return `${i ? "L" : "M"}${f(x)} ${f(y)}`; }).join("");

const fields = () => {
  const [a, b] = [[82, 65], [158, 65]];
  const E = (x, y) => [a, b].reduce(([ex, ey], [cx, cy], k) => { const [dx, dy] = [x - cx, y - cy]; const d = Math.hypot(dx, dy) ** 3; const s = k ? -1 : 1; return [ex + (s * dx) / d, ey + (s * dy) / d]; }, [0, 0]);
  let lines = "";
  for (let k = 0; k < 14; k += 1) {
    const angle = (2 * Math.PI * (k + 0.5)) / 14;
    let [x, y] = [a[0] + 10 * Math.cos(angle), a[1] + 10 * Math.sin(angle)];
    let d = `M${f(x)} ${f(y)}`;
    for (let n = 0; n < 1500 && x > -90 && x < 330 && y > -50 && y < 180 && Math.hypot(x - b[0], y - b[1]) > 10; n += 1) {
      const [ex, ey] = E(x, y);
      const m = Math.hypot(ex, ey);
      x += ex / m; y += ey / m;
      if (n % 4 === 3) d += `L${f(x)} ${f(y)}`;
    }
    lines += `<path class="sym thin" d="${d}"/>`;
    // A line that leaves the drawing comes back to the other charge along the mirrored path.
    if (Math.hypot(x - b[0], y - b[1]) > 10) lines += `<path class="sym thin" d="${d}" transform="matrix(-1 0 0 1 240 0)"/>`;
  }
  return svg(`${lines}<circle class="af" cx="82" cy="65" r="10"/><path class="cut" d="M77 65h10M82 60v10"/><circle class="sym body" cx="158" cy="65" r="10"/><path class="sym" d="M153 65h10"/>`);
};

export const ART = {
  "circuit-theory": svg(`${wire("M60 65V22H180V108H60Z")}${gap(180, 65, 90)}${vsource(60, 65)}${resistor(180, 65, 90, "art-accent")}${arrow(120, 22, 0, "")}${arrow(120, 108, 180, "")}`),
  electromagnetics: fields(),
  electronics: svg(`<path class="sym" d="M30 65H72M72 42V88M72 56L102 34V14M72 74L102 96V116"/><path class="af" d="M99 94L86 91.500L92.500 83Z"/><circle class="sym thin" cx="86" cy="65" r="34"/><path class="sym" d="M150 38H172A27 27 0 0 1 172 92H150ZM134 52H150M134 78H150M199 65H218"/>`),
  mathematics: svg(`<path class="aw" d="${curve((x) => [x, 108 - 78 * (1 - Math.exp(-(x - 40) / 55))], 40, 130)}V108H40Z"/><path class="sym thin" d="M40 14V108H216"/><path class="sym" d="${curve((x) => [x, 108 - 78 * (1 - Math.exp(-(x - 40) / 55))], 40, 212)}"/>${(() => { const y = 108 - 78 * (1 - Math.exp(-90 / 55)); const m = -(78 / 55) * Math.exp(-90 / 55); return `<path class="a" d="M${130 - 48} ${f(y - 48 * m)}L${130 + 58} ${f(y + 58 * m)}"/><circle class="af" cx="130" cy="${f(y)}" r="5"/>`; })()}`),
  "signals-and-systems": svg(`<path class="sym thin" d="M18 65H222"/><path class="sym faint" d="${curve((x) => [x, 65 - 42 * Math.sin((x - 24) / 31)], 24, 219)}"/>${Array.from({ length: 13 }, (_, k) => { const x = 24 + k * 16.25; const y = 65 - 42 * Math.sin((x - 24) / 31); return `<path class="a" d="M${f(x)} 65V${f(y)}"/><circle class="af" cx="${f(x)}" cy="${f(y)}" r="4"/>`; }).join("")}`),
  software: svg(`<rect class="sym body" x="34" y="18" width="172" height="94" rx="9"/><path class="sym thin" d="M34 36H206"/><path class="a" d="M50 52l8 7l-8 7"/><path class="sym" d="M66 66h18"/><path class="sym" d="${curve((x) => [x, 82 - 17 * Math.cos((x - 104) / 9) * Math.exp(-(x - 104) / 45)], 104, 194)}"/>`),
};
