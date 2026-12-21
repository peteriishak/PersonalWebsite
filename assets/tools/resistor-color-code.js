import { $, el, nearest, parseOhms, segmented, si } from "./lib.js";

// name, fill, text on it, digit, multiplier exponent, tolerance %, temperature coefficient (ppm/K)
const COLORS = [
  ["Black", "#1d1a18", "#fff", 0, 0, null, 250],
  ["Brown", "#7a4a24", "#fff", 1, 1, 1, 100],
  ["Red", "#c0322b", "#fff", 2, 2, 2, 50],
  ["Orange", "#e8781e", "#201510", 3, 3, 0.05, 15],
  ["Yellow", "#f1cb32", "#201510", 4, 4, 0.02, 25],
  ["Green", "#3f7d3e", "#fff", 5, 5, 0.5, 20],
  ["Blue", "#2f5fa8", "#fff", 6, 6, 0.25, 10],
  ["Violet", "#7c4a9c", "#fff", 7, 7, 0.1, 5],
  ["Gray", "#8b8782", "#201510", 8, 8, 0.01, 1],
  ["White", "#f7f4ee", "#201510", 9, 9, null, null],
  ["Gold", "#c9a13b", "#201510", null, -1, 5, null],
  ["Silver", "#bcbcbc", "#201510", null, -2, 10, null],
].map(([name, fill, ink, digit, exp, tol, ppm]) => ({ name, fill, ink, digit, exp, tol, ppm }));
const by = (name) => COLORS.find((c) => c.name === name);
const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };

let count = 4;
let bands = ["Yellow", "Violet", "Red", "Gold"];

const roles = () => {
  const digits = count === 4 ? 2 : 3;
  return [...Array(digits).fill("digit"), "exp", "tol", ...(count === 6 ? ["ppm"] : [])];
};
const labels = { digit: (i) => `Digit ${i + 1}`, exp: () => "Multiplier", tol: () => "Tolerance", ppm: () => "Temp." };
const shown = {
  digit: (c) => c.digit,
  exp: (c) => (c.exp < 0 ? `×${10 ** c.exp}` : `×10${String(c.exp).split("").map((d) => SUP[d]).join("")}`),
  tol: (c) => `±${c.tol}%`,
  ppm: (c) => `${c.ppm} ppm`,
};

const read = () => {
  const r = roles();
  const digits = Number(bands.filter((_, i) => r[i] === "digit").map((n) => by(n).digit).join(""));
  const exp = by(bands[r.indexOf("exp")]).exp;
  // Division keeps 0.47 from turning into 0.47000000000000003
  return { ohms: exp < 0 ? digits / 10 ** -exp : digits * 10 ** exp, tol: by(bands[r.indexOf("tol")]).tol };
};

const draw = () => {
  const xs = { 4: [186, 226, 266, 366], 5: [180, 214, 248, 282, 368], 6: [176, 208, 240, 272, 330, 376] }[count];
  const list = bands.map((n) => n.toLowerCase()).join(", ");
  $("#draw").innerHTML = `<svg viewBox="0 0 560 150" role="img" aria-label="Resistor with bands: ${list}">
    <defs><linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ecd3a6"/><stop offset=".45" stop-color="#e0bf88"/><stop offset="1" stop-color="#b98f55"/></linearGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>
    <clipPath id="shape"><path d="M132 75c0-34 12-48 34-48 20 0 24 11 44 11h140c20 0 24-11 44-11 22 0 34 14 34 48s-12 48-34 48c-20 0-24-11-44-11H210c-20 0-24 11-44 11-22 0-34-14-34-48z"/></clipPath></defs>
    <path d="M8 75h126M426 75h126" stroke="#a79c8f" stroke-width="7" stroke-linecap="round"/>
    <g clip-path="url(#shape)"><rect x="120" y="20" width="320" height="110" fill="url(#body)"/>
    ${bands.map((n, i) => `<rect x="${xs[i]}" y="20" width="21" height="110" fill="${by(n).fill}"/>`).join("")}
    <rect x="120" y="20" width="320" height="110" fill="url(#shine)"/></g></svg>`;
};

const show = () => {
  const { ohms, tol } = read();
  $("#value").textContent = si(ohms, "Ω");
  $("#value").append(el("small", { textContent: `  ±${tol}%` }));
  const low = si(ohms * (1 - tol / 100), "Ω", 4);
  const high = si(ohms * (1 + tol / 100), "Ω", 4);
  const near = ohms ? nearest(ohms) : 0;
  const standard = !ohms || Math.abs(near - ohms) / ohms < 0.001;
  $("#range").textContent = ohms === 0
    ? "A zero ohm link: a plain wire in the shape of a resistor."
    : `A good one measures between ${low} and ${high}.${standard || count > 4 ? "" : ` This isn't a common value. The closest one in shops is ${si(near, "Ω")}, so check the colors again.`}`;
  draw();
};

const build = () => {
  $("#bands").replaceChildren(...roles().map((role, i) => {
    const set = el("fieldset", {}, el("legend", { textContent: labels[role](i) }));
    for (const c of COLORS) {
      if (c[role] === null) continue;
      const input = el("input", { type: "radio", name: `band-${i}`, value: c.name, checked: bands[i] === c.name });
      input.setAttribute("aria-label", `${c.name}, ${shown[role](c)}`);
      const label = el("label", {}, input, el("span", { textContent: c.name }), el("span", { textContent: shown[role](c) }));
      label.style.background = c.fill;
      label.style.color = c.ink;
      input.addEventListener("change", () => { bands[i] = c.name; $("#typed").value = ""; note(); show(); });
      set.append(label);
    }
    return set;
  }));
};

const note = (text = "Try 220, 4k7 or 1M") => { $("#typed-note").textContent = text; };

/** The colors for a value, or null when that many bands can't show it. */
const encode = (ohms) => {
  const digits = count === 4 ? 2 : 3;
  if (ohms === 0) return [...Array(digits).fill("Black"), "Black"];
  let exp = Math.floor(Math.log10(ohms) + 1e-9) - (digits - 1);
  let n = Math.round(ohms / 10 ** exp);
  if (n === 10 ** digits) { n /= 10; exp += 1; }
  if (exp < -2) { n = Math.round(ohms * 100); exp = -2; }
  const mult = COLORS.find((c) => c.exp === exp);
  if (!mult || n < 1) return null;
  return [...String(n).padStart(digits, "0")].map((d) => COLORS[d].name).concat(mult.name);
};

const setCount = segmented($("#count"), (value) => {
  const { ohms, tol } = read();
  count = Number(value);
  const colors = encode(ohms) || encode(4700);
  const tolerance = COLORS.find((c) => c.tol === tol).name;
  bands = [...colors, tolerance, ...(count === 6 ? ["Brown"] : [])];
  build();
  show();
});

$("#typed").addEventListener("input", (e) => {
  if (!e.target.value.trim()) return note();
  const ohms = parseOhms(e.target.value);
  const colors = Number.isNaN(ohms) ? null : encode(ohms);
  if (!colors) return note(Number.isNaN(ohms) ? "That doesn't read as a value yet. Try 4.7k." : "Resistors with color bands don't come in that size.");
  bands.splice(0, colors.length, ...colors);
  build();
  show();
  const got = read().ohms;
  note(Math.abs(got - ohms) > ohms * 1e-6 ? `Rounded to ${si(got, "Ω")}. Use more bands for a closer match.` : "The bands above match your value.");
});

setCount("4");
build();
show();
