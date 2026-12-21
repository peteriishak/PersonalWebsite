import { $, el, parseOhms, series, si } from "./lib.js";

const volts = (v) => `${Number(v.toFixed(v < 1 ? 3 : 2))} V`;

const draw = (vin, r1, r2, vout, load) => {
  const share = Math.max(0, Math.min(1, vout / vin || 0));
  const h = 176 * share;
  $("#draw").innerHTML = `<svg viewBox="0 0 520 250" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Voltage divider: ${volts(vin)} in, ${volts(vout)} out">
    <path d="M150 20v24M150 104v36M150 200v26M126 226h48M136 234h28M145 242h10"/><circle cx="150" cy="16" r="5" fill="currentColor"/>
    <rect x="134" y="44" width="32" height="60" rx="9" fill="#e2c391"/><rect x="134" y="140" width="32" height="60" rx="9" fill="#dfa983"/>
    <path d="M150 122h${load ? 130 : 90}" stroke="#9c4f26"/>${load ? `<path d="M280 122v18M280 200v26M264 226h32"/><rect x="264" y="140" width="32" height="60" rx="9" fill="#f7ecda"/>` : `<circle cx="246" cy="122" r="6" stroke="#9c4f26" fill="#9c4f26"/>`}
    <text x="122" y="22" font-size="17" text-anchor="end">${volts(vin)}</text>
    <text x="122" y="80" font-size="17" text-anchor="end">${si(r1, "Ω")}</text><text x="122" y="176" font-size="17" text-anchor="end">${si(r2, "Ω")}</text>
    <text x="${load ? 215 : 206}" y="110" font-size="17" text-anchor="middle">out</text>${load ? `<text x="308" y="176" font-size="17">load</text>` : ""}
    <rect x="410" y="36" width="42" height="180" rx="9" fill="#f7ecda"/><rect x="412" y="${(214 - h).toFixed(1)}" width="38" height="${h.toFixed(1)}" rx="7" fill="#c9703d" stroke="none"/>
    <text x="431" y="26" font-size="16" text-anchor="middle">${Math.round(share * 100)}%</text></svg>`;
};

const find = () => {
  const vin = Number($("#vin").value);
  const want = Number($("#want").value);
  if (!(want > 0) || !(vin > want)) {
    $("#pairs").replaceChildren(el("tr", {}, el("td", { colSpan: 4, textContent: "Ask for a voltage above zero and below the input." })));
    return;
  }
  const values = series("E12", 1000, 100000);
  const options = [];
  for (const r1 of values) for (const r2 of values) {
    const out = (vin * r2) / (r1 + r2);
    options.push({ r1, r2, out, off: Math.abs(out - want), sum: Math.abs(Math.log10((r1 + r2) / 25000)) });
  }
  // Closest first. When two are about as close, the one nearer 25 kΩ in total suits most inputs.
  options.sort((a, b) => a.off - b.off || a.sum - b.sum);
  const seen = new Set();
  const best = options.filter((o) => {
    const ratio = (o.r2 / o.r1).toFixed(4);
    return !seen.has(ratio) && seen.add(ratio);
  }).slice(0, 4);
  $("#pairs").replaceChildren(...best.map((o) => {
    const use = el("button", { type: "button", textContent: "Use" });
    use.setAttribute("aria-label", `Use ${si(o.r1, "Ω")} and ${si(o.r2, "Ω")}`);
    use.addEventListener("click", () => { $("#r1").value = `${o.r1 / 1000}k`; $("#r2").value = `${o.r2 / 1000}k`; update(); });
    return el("tr", {}, ...[si(o.r1, "Ω"), si(o.r2, "Ω"), volts(o.out)].map((t) => el("td", { textContent: t })), el("td", {}, use));
  }));
};

const update = () => {
  const vin = Number($("#vin").value);
  const r1 = parseOhms($("#r1").value);
  const r2 = parseOhms($("#r2").value);
  const typedLoad = $("#load").value.trim();
  const load = typedLoad ? parseOhms(typedLoad) : null;
  find();
  $("#warn").textContent = "";
  if (!(vin > 0) || !(r1 > 0) || !(r2 > 0) || (typedLoad && !(load > 0))) {
    $("#value").textContent = "…";
    $("#rows").replaceChildren();
    $("#draw").replaceChildren();
    $("#warn").textContent = "Fill in the boxes with values like 10k, 4k7 or 220.";
    return;
  }
  const bottom = load ? (r2 * load) / (r2 + load) : r2;
  const open = (vin * r2) / (r1 + r2);
  const out = (vin * bottom) / (r1 + bottom);
  const current = vin / (r1 + bottom);
  $("#value").textContent = volts(out);
  const rows = [["Current through the resistors", si(current, "A")], ["Heat in R1", si(current * current * r1, "W")], ["Heat in R2", si((out * out) / r2, "W")]];
  if (load) rows.unshift(["Without the load", volts(open)]);
  $("#rows").replaceChildren(...rows.map(([k, v]) => el("div", {}, el("dt", { textContent: k }), el("dd", { textContent: v }))));
  const hot = Math.max(current * current * r1, (out * out) / r2);
  if (hot > 0.125) $("#warn").textContent = "One of these resistors will run hot. Use larger values.";
  else if (load && out < open * 0.95) $("#warn").textContent = `The load pulls the output down by ${volts(open - out)}. Use smaller resistors, or a voltage regulator if it needs real power.`;
  draw(vin, r1, r2, out, Boolean(load));
};

$("#form").addEventListener("input", update);
$("#form").addEventListener("submit", (e) => e.preventDefault());
update();
