// Small things that several antenna figures share.

import { label } from "../../ee/lib/draw.js";
import { frame, slider } from "../../ee/lib/ui.js";

const LOW = [1, 1.5, 2, 3, 5, 7.5];
/** Round frequencies from 1 MHz to 30 GHz, in Hz */
export const FREQS = [...[1e6, 1e7, 1e8, 1e9].flatMap((d) => LOW.map((x) => x * d)), 1e10, 1.5e10, 2e10, 3e10];
export const hz = (f, figures = 4) => { const [k, u] = f >= 1e9 ? [1e9, "GHz"] : f >= 1e6 ? [1e6, "MHz"] : f >= 1e3 ? [1e3, "kHz"] : [1, "Hz"]; return `${Number((f / k).toPrecision(figures))}\u00a0${u}`; };
export const hzTex = (f) => { const [n, u] = hz(f).split("\u00a0"); return `${n}\\,\\mathrm{${u}}`; };
export const metres = (x) => { const [k, u] = x >= 1000 ? [1000, "km"] : x >= 1 ? [1, "m"] : x >= 0.01 ? [0.01, "cm"] : [0.001, "mm"]; return `${Number((x / k).toPrecision(3))}\u00a0${u}`; };
export const metresTex = (x) => { const [n, u] = metres(x).split("\u00a0"); return `${n}\\,\\mathrm{${u}}`; };
/** A slider over a list of values */
export const listSlider = (box, { values, value, show, on, ...rest }) => {
  const s = slider(box, { ...rest, min: 0, max: values.length - 1, step: 1, value: values.indexOf(value), show: (i) => show(values[i]), on: (i) => on(values[i]) });
  return { ...s, set: (v) => s.set(values.indexOf(v)) };
};
/** A power as text for TeX: 7.96\times10^{-7} */
export const sciTex = (x, figures = 3) => {
  if (x === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(x)) + 1e-12);
  return e >= -2 && e < 5 ? String(Number(x.toPrecision(figures))) : `${Number((x / 10 ** e).toPrecision(figures))}\\times10^{${e}}`;
};

/** The drawing of a solved problem: a picture, and a list that fills in as the steps go by.
 *  rows: [[name, value, step]] and the value shows once that step is open. art(n) gives the picture. */
export const board = (host, { w = 400, h = 300, title, art, rows }) => {
  const f = frame(host, "art list", "is-board");
  f.pane.art.innerHTML = `<svg class="drawing" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}" style="--w:${w}"></svg>`;
  const list = document.createElement("dl");
  list.className = "found";
  f.pane.list.append(list);
  const step = (n) => {
    f.pane.art.firstElementChild.innerHTML = art(n);
    list.innerHTML = rows.map(([name, value, at]) => `<div class="${at === n && n ? "is-now" : ""} ${at ? "" : "is-given"}"><dt>${globalThis.katex.renderToString(name)}</dt><dd>${n >= at ? globalThis.katex.renderToString(value, { strict: false }) : "?"}</dd></div>`).join("");
  };
  step(0);
  return { step };
};

/** The antenna of lecture 5, Fig. 3.1: a flat top held between two towers. `on` lights one part up. */
export const tower = (on = "", { metal = false, cover = "" } = {}) => {
  const c = (k, base = "") => `class="${base} ${on === k ? "is-lit" : ""}"`;
  const mast = (x) => `<g ${c("tower", "mast")}><path d="M${x - 18} 250L${x - 6} 70H${x + 6}L${x + 18} 250"/><path class="thin" d="${Array.from({ length: 7 }, (_, i) => { const [y0, y1] = [250 - i * 25.7, 250 - (i + 1) * 25.7]; const g = (y) => 6 + (12 * (y - 70)) / 180; return `M${x - g(y0)} ${y0}L${x + g(y1)} ${y1}M${x + g(y0)} ${y0}L${x - g(y1)} ${y1}`; }).join("")}"/></g>`;
  const ins = (x, y, deg) => (metal ? `<path ${c("insulator", "stay")} d="M${x - 12} ${y}H${x + 12}"/>` : `<g ${c("insulator", "insul")} transform="translate(${x} ${y}) rotate(${deg})"><rect x="-12" y="-5" width="24" height="10" rx="5"/><path d="M-4 -5V5M4 -5V5"/></g>`);
  return `<path ${c("ground", "earth")} d="M20 250H500M${Array.from({ length: 24 }, (_, i) => `${30 + i * 20} 250l-9 9`).join("M")}"/>
    ${mast(80)}${mast(440)}
    <path class="stay" d="M86 74L126 82M434 74L394 82"/>${ins(138, 84, 0)}${ins(382, 84, 0)}
    <path ${c("top", "wire-a")} d="M150 84L172 74H348L370 84L348 94H172ZM160 80H360M160 88H360"/>
    <path ${c("radiator", "wire-a")} d="M260 94V212"/>
    ${metal ? `<path ${c("insulator", "stay")} d="M260 212V250"/>` : `<g ${c("insulator", "insul")}><rect x="255" y="214" width="10" height="24" rx="5"/></g><path class="stay" d="M260 238V250"/>`}
    <path ${c("feed", "wire-feed")} d="M260 206C240 214 214 220 176 221"/><g ${c("feed", "set-box")}><rect x="128" y="206" width="48" height="30" rx="5"/><path d="M140 221q6 -11 12 0t12 0"/></g>${cover}`;
};
export const towerLabels = (which) => ({
  top: label(260, 54, "Flat top", { cls: "strong" }), insulator: `${label(138, 60, "Insulator", { cls: "strong" })}${label(382, 60, "Insulator", { cls: "strong" })}${label(274, 227, "Insulator", { at: "start", cls: "strong" })}`,
  tower: label(80, 50, "Support tower", { cls: "strong" }), radiator: label(272, 150, "Vertical radiator", { at: "start", cls: "strong" }), feed: label(152, 192, "Feed wire", { cls: "strong" }), ground: label(330, 238, "Ground", { cls: "strong" }),
}[which] || "");

/** A helix from the side, standing on its plate */
export const spring = (cx, base, r, pitch, N) => {
  const pts = Array.from({ length: N * 24 + 1 }, (_, i) => { const a = (i * Math.PI) / 12; return `${(cx + r * Math.sin(a)).toFixed(1)} ${(base - (pitch * i) / 24 - r * 0.2 * Math.cos(a)).toFixed(1)}`; });
  return `<ellipse class="plate" cx="${cx}" cy="${base + 6}" rx="${r * 1.6}" ry="${r * 0.4}"/><path class="ring-wire" d="M${pts.join("L")}"/>`;
};
