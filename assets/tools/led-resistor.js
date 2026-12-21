import { $, el, nextUp, si } from "./lib.js";

const LEDS = [
  ["Red", "#d8392b", 2.0], ["Orange", "#ee7d1d", 2.1], ["Yellow", "#f0c420", 2.1], ["Green", "#4b9e45", 2.2],
  ["Blue", "#3d74cf", 3.2], ["White", "#fdf8ea", 3.2], ["Infrared", "#5b3a3a", 1.3],
];
let color = LEDS[0];

$("#colors").append(...LEDS.map((led, i) => {
  const input = el("input", { type: "radio", name: "color", checked: i === 0 });
  const dot = el("i");
  dot.style.background = led[1];
  input.addEventListener("change", () => { color = led; $("#vf").value = led[2]; update(); });
  return el("label", {}, input, dot, led[0]);
}));

const bandColors = (ohms) => {
  const names = ["#1d1a18", "#7a4a24", "#c0322b", "#e8781e", "#f1cb32", "#3f7d3e", "#2f5fa8", "#7c4a9c", "#8b8782", "#f7f4ee"];
  const exp = Math.floor(Math.log10(ohms) + 1e-9) - 1;
  const digits = String(Math.round(ohms / 10 ** exp));
  return [names[digits[0]], names[digits[1]], exp < 0 ? "#c9a13b" : names[exp], "#c9a13b"];
};

const draw = (ohms, count, glow, supply) => {
  const bands = ohms ? bandColors(ohms) : [];
  const gap = 230 / count;
  const leds = Array.from({ length: count }, (_, i) => {
    const x = 250 + gap * (i + 0.5);
    return `<g transform="translate(${x} 60)">
      <circle r="34" fill="${color[1]}" opacity="${(glow * 0.34).toFixed(2)}"/>
      <path d="M-14-13v26l24-13z" fill="${color[1]}" stroke="currentColor"/><path d="M12-14v28"/>
      <path d="M2-20l8-10M10-17l8-10" stroke-width="1.8"/></g>`;
  }).join("");
  $("#draw").innerHTML = `<svg viewBox="0 0 520 220" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Circuit: ${supply} volt supply, resistor, then ${count} LED${count > 1 ? "s" : ""} back to ground">
    <path d="M50 96V60h60M194 60h286v120H50v-36"/>
    <path d="M28 96h44M38 112h24M28 128h44M38 144h24" />
    <rect x="110" y="44" width="84" height="32" rx="12" fill="#e2c391"/>
    ${bands.map((c, i) => `<path d="M${[128, 143, 158, 178][i]} 45.5v29" stroke="${c}" stroke-width="7" stroke-linecap="butt"/>`).join("")}
    ${leds}
    <text x="86" y="126" font-size="17">${supply} V</text><text x="152" y="30" font-size="17" text-anchor="middle">${ohms ? si(ohms, "Ω") : ""}</text>
    <text x="12" y="100" font-size="17">+</text></svg>`;
};

const update = () => {
  const supply = Number($("#supply").value);
  const vf = Number($("#vf").value);
  const mA = Number($("#current").value);
  const count = Number($("#series").value);
  $("#current-out").textContent = `${mA} mA`;
  const left = supply - vf * count;
  const warn = $("#warn");
  warn.textContent = "";
  if (!(supply > 0) || !(vf > 0) || !(left > 0)) {
    $("#value").textContent = "Not possible";
    $("#rows").replaceChildren();
    warn.textContent = supply > 0 && vf > 0
      ? `${count > 1 ? `${count} of these LEDs need` : "This LED needs"} more than ${Number((vf * count).toFixed(2))} V to light up. Raise the supply${count > 1 ? " or use fewer in a row" : ""}.`
      : "Fill in both voltages with numbers above zero.";
    draw(0, count, 0, supply || 0);
    return;
  }
  const exact = left / (mA / 1000);
  const part = nextUp(exact);
  const real = left / part;
  const watts = real * real * part;
  const rating = [0.25, 0.5, 1, 2, 5].find((w) => watts <= w / 2);
  $("#value").textContent = si(part, "Ω");
  $("#rows").replaceChildren(...[
    ["Exact answer", si(exact, "Ω")],
    ["Real current with this part", si(real, "A")],
    ["Heat in the resistor", si(watts, "W")],
    ["Resistor size to buy", rating ? `${rating} W or bigger` : "Use an LED driver instead"],
  ].map(([k, v]) => el("div", {}, el("dt", { textContent: k }), el("dd", { textContent: v }))));
  if (left < 0.5) warn.textContent = "There's very little voltage left for the resistor, so small changes in the supply will change the brightness a lot.";
  else if (!rating || rating > 0.25) warn.textContent = "A normal quarter watt resistor would get too hot here. Buy the size shown below.";
  draw(part, count, Math.min(1, real / 0.02), supply);
};

$("#form").addEventListener("input", update);
$("#form").addEventListener("submit", (e) => e.preventDefault());
update();
