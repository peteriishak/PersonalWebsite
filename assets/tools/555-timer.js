import { $, $$, el, measure, si } from "./lib.js";

let state = null;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

const wave = (duty) => {
  const cycles = 3;
  const width = 400 / cycles;
  let out = "M20 160";
  let cap = "";
  for (let k = 0; k < cycles; k += 1) {
    const x = 20 + k * width;
    const mid = x + width * duty;
    out += `V108H${mid.toFixed(1)}V160H${(x + width).toFixed(1)}`;
    // The capacitor swings between one third and two thirds of the supply
    const at = (t, up) => (up ? 1 - (2 / 3) * 0.5 ** t : (2 / 3) * 0.5 ** t);
    for (const [from, to, up] of [[x, mid, true], [mid, x + width, false]]) {
      for (let s = 0; s <= 10; s += 1) cap += `${cap ? "L" : "M"}${(from + ((to - from) * s) / 10).toFixed(1)} ${(72 - at(s / 10, up) * 56).toFixed(1)}`;
    }
  }
  return { out, cap };
};

const draw = () => {
  const { out, cap } = wave(state.duty);
  $("#draw").innerHTML = `<svg viewBox="0 0 520 184" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" role="img" aria-label="Output waveform, high for ${Math.round(state.duty * 100)} percent of each cycle">
    <path d="M20 160h400M20 72h400" opacity=".25" stroke-width="1.5"/>
    <path d="${cap}" stroke="#7a6a3a"/><path d="${out}" stroke="#9c4f26" stroke-width="3"/>
    <text x="28" y="14" font-size="14">Capacitor</text><text x="28" y="98" font-size="14">Output</text>
    <path id="head" d="M20 20v146" stroke-width="1.5" stroke-dasharray="4 4"/>
    <g transform="translate(474 84)"><circle id="glow" r="38" fill="#e0442e" stroke="none" opacity="0"/><path id="bulb" d="M-15 18V-6a15 15 0 0 1 30 0v24z" fill="#e9c4b4"/><path d="M-19 18h38M-7 18v32M7 18v24"/></g></svg>`;
};

const frame = (now) => {
  if (state && !document.hidden) {
    // The drawing never blinks more than 3 times a second, so it can't strobe. The text says so.
    const period = Math.max(state.period, still ? Infinity : 1 / 3) * 1000;
    const phase = Number.isFinite(period) ? (now % period) / period : 0;
    const on = phase < state.duty;
    const lap = Number.isFinite(period) ? (now % (period * 3)) / (period * 3) : 0;
    $("#head").setAttribute("transform", `translate(${(lap * 400).toFixed(1)} 0)`);
    $("#glow").setAttribute("opacity", on ? "0.32" : "0");
    $("#bulb").setAttribute("fill", on ? "#e0442e" : "#e9c4b4");
  }
  if (!still) requestAnimationFrame(frame);
};

const update = () => {
  const [r1, r2, c] = ["r1", "r2", "c"].map((k) => measure($(`#${k}`)));
  $("#warn").textContent = "";
  if (!(r1 > 0) || !(r2 > 0) || !(c > 0)) {
    state = null;
    $("#value").textContent = "…";
    $("#plain").textContent = "Fill in all three parts with numbers above zero.";
    $("#rows").replaceChildren();
    $("#draw").replaceChildren();
    return;
  }
  const high = Math.LN2 * (r1 + r2) * c;
  const low = Math.LN2 * r2 * c;
  const period = high + low;
  state = { period, duty: high / period };
  // "988 mHz" means little to most people, so slow rates stay in Hz or become seconds
  $("#value").textContent = period > 10 ? `Every ${si(period, "s")}` : period > 1 ? `${Number((1 / period).toPrecision(3))} Hz` : si(1 / period, "Hz");
  const slowed = period < 1 / 3 && !still ? " The drawing is slowed down so you can see it." : "";
  $("#plain").textContent = (period > 0.1 ? `On for ${si(high, "s")}, off for ${si(low, "s")}, again and again.` : 1 / period < 20000 ? "Too fast to see, but a speaker would play it as a tone." : "Too fast to see or hear.") + slowed;
  $("#rows").replaceChildren(...[
    ["On time", si(high, "s")], ["Off time", si(low, "s")], ["One full cycle", si(period, "s")], ["Share of time it's on (duty cycle)", `${(state.duty * 100).toFixed(1)}%`],
  ].map(([k, v]) => el("div", {}, el("dt", { textContent: k }), el("dd", { textContent: v }))));
  if (r1 < 1000) $("#warn").textContent = "R1 is very small. Keep it at 1 kΩ or more, or the chip's discharge pin can be damaged.";
  else if (1 / period > 200000) $("#warn").textContent = "A normal 555 can't keep up at this speed. Stay under about 100 kHz.";
  else if (r1 + r2 > 1e7) $("#warn").textContent = "With resistors this large, tiny leaks in the capacitor will throw the timing off.";
  draw();
};

$$("#presets button").forEach((b) => b.addEventListener("click", () => {
  const [r1, r2, c] = b.dataset.set.split(",");
  for (const [k, v, unit] of [["r1", r1, "1000"], ["r2", r2, "1000"], ["c", c, "1e-6"]]) {
    $(`#${k}`).value = v;
    $(`#${k}`).parentElement.querySelector("select").value = unit;
  }
  update();
}));
$("#form").addEventListener("input", update);
$("#form").addEventListener("submit", (e) => e.preventDefault());
update();
if (!still) requestAnimationFrame(frame);
