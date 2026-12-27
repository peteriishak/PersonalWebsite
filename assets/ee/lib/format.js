// Numbers with units, the way they are written in a circuit: 3 mA, 4.7 kΩ, -12 V. Also the macros for coloured quantities.

const PREFIX = [[1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "\u00b5"], [1e-9, "n"], [1e-12, "p"]];
const tidy = (s) => (s.includes(".") ? s.replace(/\.?0+$/, "") : s);

/** Up to `figures` significant figures, a real minus sign, never -0 or 1e-7 */
export const num = (x, figures = 3) => {
  if (!Number.isFinite(x)) return "\u221e";
  const r = Number(x.toPrecision(figures));
  if (Math.abs(r) < 1e-12) return "0";
  const digits = Math.max(0, figures - 1 - Math.floor(Math.log10(Math.abs(r))));
  return tidy(Math.abs(r).toFixed(Math.min(digits, 12))).replace(/^/, r < 0 ? "\u2212" : "");
};
const split = (x, unit, figures) => {
  if (!Number.isFinite(x)) return ["\u221e", unit];
  const r = Math.abs(Number(x.toPrecision(figures)));
  if (r < 1e-13) return ["0", unit];
  const [k, p] = PREFIX.find(([size]) => r >= size * 0.9999999) || PREFIX.at(-1);
  return [num(x / k, figures), p + unit];
};
/** si(0.003, "A") is "3 mA" */
export const si = (x, unit, figures = 3) => split(x, unit, figures).join("\u00a0");
/** The same for a formula: 3\,\mathrm{mA} */
export const siTex = (x, unit, figures = 3) => {
  const [n, u] = split(x, unit, figures);
  return `${n.replace("\u2212", "-").replace("\u221e", "\\infty")}\\,${unitTex(u)}`;
};
export const unitTex = (u) => `\\mathrm{${u.replace("\u03a9", "\\Omega").replace("\u00b5", "\\text{\u00b5}")}}`;
export const numTex = (x, figures = 3) => num(x, figures).replace("\u2212", "-");

// Everywhere on /ee/: voltage is clay, current is blue, power is green, charge is violet.
export const TONES = { v: "#b04a1c", i: "#1565a8", p: "#0b7a60", q: "#8a4fa3" };
export const MACROS = Object.fromEntries(Object.entries(TONES).map(([k, hex]) => [`\\c${k}`, `\\textcolor{#${hex}}{#1}`]));
export const renderTex = (katex, tex, displayMode = false) => katex.renderToString(tex, { displayMode, macros: { ...MACROS }, throwOnError: true, strict: false });
const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** Plain text with $TeX$ and **bold** in it */
export const richText = (katex, s) => s.split(/\$([^$]+)\$/).map((part, i) => (i % 2 ? renderTex(katex, part) : escape(part))).join("").replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
