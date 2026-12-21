import { $, el } from "./lib.js";

const parse = (text) => {
  let h = text.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(h)) h = [...h].map((c) => c + c).join("");
  return /^[0-9a-f]{6}$/i.test(h) ? [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) : null;
};
const hex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
const lum = (rgb) => {
  const [r, g, b] = rgb.map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// Rounded down, so 4.496 never shows as a passing 4.5
const shown = (r) => (Math.floor(r * 100) / 100).toFixed(2);

/** The nearest color that reaches 4.5, by mixing the text a little at a time toward black or white. */
const suggest = (fg, bg) => {
  let best = null;
  for (const end of [[0, 0, 0], [255, 255, 255]]) {
    for (let t = 0.01; t <= 1; t += 0.01) {
      const mixed = fg.map((v, i) => Math.round(v + (end[i] - v) * t));
      if (ratio(mixed, bg) >= 4.5) { if (!best || t < best.t) best = { t, mixed }; break; }
    }
  }
  return best?.mixed;
};

let fix = null;
const update = () => {
  const fg = parse($("#fg").value);
  const bg = parse($("#bg").value);
  $("#error").textContent = fg && bg ? "" : "Colors look like #32271F or #333.";
  if (!fg || !bg) return;
  $("#fg-pick").value = hex(fg).toLowerCase();
  $("#bg-pick").value = hex(bg).toLowerCase();
  const r = ratio(fg, bg);
  const sample = $("#sample");
  sample.style.background = hex(bg);
  sample.style.color = hex(fg);
  sample.querySelector("span").style.cssText = `background:${hex(fg)};color:${hex(bg)}`;
  $("#value").textContent = `${shown(r)} to 1`;
  $("#verdict").textContent = r >= 7 ? "Excellent. Easy for nearly everyone." : r >= 4.5 ? "Good. Passes for normal text." : r >= 3 ? "Only fine for large text and icons." : "Too hard to read.";
  $("#rows").replaceChildren(...[["Normal text (AA)", 4.5], ["Large text and icons (AA)", 3], ["Normal text, stricter (AAA)", 7], ["Large text, stricter (AAA)", 4.5]].map(([name, need]) =>
    el("div", {}, el("dt", { textContent: `${name}, needs ${need}` }), el("dd", { className: r >= need ? "pass" : "fail", textContent: r >= need ? "Pass" : "Fail" }))));
  fix = r < 4.5 ? suggest(fg, bg) : null;
  $("#fix").hidden = !fix;
  if (fix) {
    $("#fix i").style.background = hex(fix);
    $("#fix-text").textContent = `Closest text color that passes: ${hex(fix)}`;
  }
};
$("#fg-pick").addEventListener("input", (e) => { $("#fg").value = e.target.value.toUpperCase(); update(); });
$("#bg-pick").addEventListener("input", (e) => { $("#bg").value = e.target.value.toUpperCase(); update(); });
$("#fg").addEventListener("input", update);
$("#bg").addEventListener("input", update);
$("#swap").addEventListener("click", () => { const a = $("#fg").value; $("#fg").value = $("#bg").value; $("#bg").value = a; update(); });
$("#use").addEventListener("click", () => { $("#fg").value = hex(fix); update(); });
$("#form").addEventListener("submit", (e) => e.preventDefault());
update();
