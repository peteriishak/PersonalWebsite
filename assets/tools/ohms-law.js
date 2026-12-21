import { $, el, measure, si } from "./lib.js";

const KEYS = ["v", "i", "r", "p"];
const UNIT = { v: "V", i: "A", r: "Ω", p: "W" };
const NAME = { v: "Voltage", i: "Current", r: "Resistance", p: "Power" };
let used = ["v", "r"];

const solve = {
  iv: ({ v, i }) => ({ v, i, r: v / i, p: v * i, how: ["resistance = voltage ÷ current", "power = voltage × current"] }),
  rv: ({ v, r }) => ({ v, r, i: v / r, p: (v * v) / r, how: ["current = voltage ÷ resistance", "power = voltage² ÷ resistance"] }),
  pv: ({ v, p }) => ({ v, p, i: p / v, r: (v * v) / p, how: ["current = power ÷ voltage", "resistance = voltage² ÷ power"] }),
  ir: ({ i, r }) => ({ i, r, v: i * r, p: i * i * r, how: ["voltage = current × resistance", "power = current² × resistance"] }),
  ip: ({ i, p }) => ({ i, p, v: p / i, r: p / (i * i), how: ["voltage = power ÷ current", "resistance = power ÷ current²"] }),
  pr: ({ p, r }) => ({ p, r, v: Math.sqrt(p * r), i: Math.sqrt(p / r), how: ["voltage = √(power × resistance)", "current = √(power ÷ resistance)"] }),
};

// Pipe picture: the narrow part gets tighter with resistance, the dots speed up with current.
const draw = (a) => {
  const squeeze = Math.min(30, Math.max(4, 6 + Math.log10(Math.max(1, a.r)) * 6));
  const speed = Math.min(9, Math.max(0.7, 5 - Math.log10(Math.max(a.i, 1e-7) * 1000) * 1.4));
  const top = 60 - 38;
  const path = `M20 ${top}H170C205 ${top} 205 ${top + squeeze} 240 ${top + squeeze}H300C335 ${top + squeeze} 335 ${top} 370 ${top}H520V98H370C335 98 335 ${98 - squeeze} 300 ${98 - squeeze}H240C205 ${98 - squeeze} 205 98 170 98H20z`;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dots = Array.from({ length: 9 }, (_, k) => {
    const y = 60 + ((k % 3) - 1) * 6;
    return `<circle cx="${still ? 50 + k * 55 : 0}" cy="${y}" r="5.5" fill="#9c4f26" stroke="none">${still ? "" : `<animate attributeName="cx" from="20" to="520" dur="${speed.toFixed(2)}s" begin="-${((speed * k) / 9).toFixed(2)}s" repeatCount="indefinite"/>`}</circle>`;
  }).join("");
  $("#draw").innerHTML = `<svg viewBox="0 0 540 150" role="img" aria-label="A pipe: voltage pushes, resistance narrows it, current flows through">
    <path d="${path}" fill="#f7ecda" stroke="currentColor" stroke-width="2.4"/>${dots}
    <text x="20" y="130" font-size="17">Push: ${si(a.v, "V")}</text><text x="270" y="130" font-size="17" text-anchor="middle">Squeeze: ${si(a.r, "Ω")}</text><text x="520" y="130" font-size="17" text-anchor="end">Flow: ${si(a.i, "A")}</text></svg>`;
};

const update = () => {
  const given = Object.fromEntries(used.map((k) => [k, measure($(`#${k}`))]));
  const ok = used.length === 2 && used.every((k) => given[k] > 0);
  const others = KEYS.filter((k) => !used.includes(k));
  $("#warn").textContent = "";
  if (!ok) {
    others.forEach((k) => { $(`#${k}`).value = ""; });
    $("#rows").replaceChildren();
    $("#working").textContent = "Type any two values above zero to see the rest.";
    $("#draw").replaceChildren();
    return;
  }
  const a = solve[[...used].sort().join("")](given);
  for (const k of others) {
    const box = $(`#${k}`);
    const select = box.parentElement.querySelector("select");
    const fits = [...select.options].map((o) => Number(o.value)).filter((u) => a[k] / u >= 0.9995);
    select.value = String(fits.length ? Math.max(...fits) : Number(select.options[0].value));
    box.value = Number((a[k] / Number(select.value)).toPrecision(4));
  }
  $("#rows").replaceChildren(...KEYS.map((k) => el("div", {}, el("dt", { textContent: NAME[k] }), el("dd", { textContent: si(a[k], UNIT[k], 4) }))));
  $("#working").textContent = `How: ${a.how.join(", and ")}.`;
  if (a.p > 0.125) $("#warn").textContent = `${si(a.p, "W")} is more than a normal quarter watt resistor should handle comfortably. Pick one rated for at least ${si(a.p * 2, "W", 2)}.`;
  draw(a);
};

for (const k of KEYS) {
  const box = $(`#${k}`);
  const touch = () => {
    if (box.value.trim() === "") used = used.filter((u) => u !== k);
    else used = [k, ...used.filter((u) => u !== k)].slice(0, 2);
    update();
  };
  box.addEventListener("input", touch);
  box.parentElement.querySelector("select").addEventListener("change", touch);
}
$("#clear").addEventListener("click", () => { used = []; KEYS.forEach((k) => { $(`#${k}`).value = ""; }); update(); $("#v").focus(); });
$("#form").addEventListener("submit", (e) => e.preventDefault());
update();
