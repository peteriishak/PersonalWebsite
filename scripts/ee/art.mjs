// The small drawing on each lesson card, in the colours the lessons use: charge violet, voltage clay, current blue.
import { arrow, dot, gap, minus, plus, resistor, vsource, wire } from "../../assets/ee/lib/draw.js";

const svg = (body) => `<svg class="art" viewBox="0 0 240 130" aria-hidden="true">${body}</svg>`;
const bead = (x, y) => `<circle class="marker tone-q" cx="${x}" cy="${y}" r="7"/>`;

export const LESSON_ART = {
  "charge-and-current": svg(`<path class="tube" d="M18 42H222V84H18Z"/><path class="sym thin" d="M18 42H222M18 84H222"/>${[[42, 55], [68, 72], [96, 56], [122, 71], [150, 55], [176, 70], [202, 57]].map(([x, y]) => bead(x, y)).join("")}${wire("M86 106H146", "tone-i")}${arrow(150, 106, 0)}`),
  "voltage-and-power": svg(`${wire("M26 65H92M148 65H214")}<rect class="sym body" x="92" y="40" width="56" height="50" rx="4"/>${plus(76, 48)}${minus(164, 48)}${arrow(56, 65, 0)}${arrow(194, 65, 0)}`),
  "ohms-law": svg(`<path class="axis" d="M52 14V110H206"/><path class="trace is-faint" d="M52 110L132 18M52 110L200 82"/><path class="trace tone-i" d="M52 110L190 36"/><path class="guide tone-i" d="M124 71V110M52 71H124"/><circle class="point tone-i" cx="124" cy="71" r="7"/>`),
  "kirchhoffs-current-law": svg(`${wire("M22 65H218M120 10V120")}${dot(120, 65)}${arrow(66, 65, 0)}${arrow(176, 65, 0)}${arrow(120, 34, 90)}${arrow(120, 98, 90)}`),
  "kirchhoffs-voltage-law": svg(`${wire("M56 65V20H184V110H56Z")}${gap(184, 65, 90)}${gap(120, 20, 0)}${vsource(56, 65)}${resistor(184, 65, 90)}${resistor(120, 20)}<path class="long-arrow tone-v" d="M100 76A22 22 0 1 1 134 82M134 82L145 80M134 82L132 71"/>`),
};
