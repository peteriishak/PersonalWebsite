// The four questions, word for word from the exam sheets, and nothing else.
//   sheet    the question as printed: text, items, marks, figure
//   intro    explanation steps that come before the parts
//   parts    one for each thing the sheet asks. Both modes use them:
//              explanation mode shows why, steps, after    (or the smaller steps in `explain`)
//              full answer mode shows fields, points, curves or intervals, then the same steps as the model answer
//   state    what the drawing shows at that step

import { BOOST, BUCK, buck, buckBoost, inverter } from "./values.js";
import { num } from "./maths.js";

const r = String.raw;

/* ---------------------------------------------------------- buck-boost */

const bb = buckBoost(BOOST);
const boost = {
  id: "buck-boost", name: "Buck-boost regulator", marks: 10, fig: "boost", figure: "Figure 2",
  sheet: {
    text: "The buck-boost regulator in Figure 2 has an input voltage of $V_s = 12\\u{V}$. The duty cycle $k = 0.25\\u{V}$ and the switching frequency is $25\\u{kHz}$. The inductance $L = 150\\uH$ and filter capacitance $C = 220\\uF$. The average load current $I_a = 1.25\\u{A}$. Determine:",
    items: ["The average output voltage, $V_a$", "The peak-to-peak output ripple voltage, $\\Delta V_c$", "The peak-to-peak ripple current of inductor, $\\Delta I$", "The peak current of the transistor, $I_p$", "The critical values of $L$ and $C$"],
  },
  heed: "The sheet prints $k = 0.25\\u{V}$. That is a misprint: a duty cycle has no unit. Use $k = 0.25$.",
  intro: [
    { label: "Mode 1", title: "$Q_1$ is on: the inductor fills up", state: { mode: 1 },
      why: ["For $kT$ the whole of $V_s$ sits across $L$ and $i_L$ climbs from $I_1$ to $I_2$.", "$D_m$ blocks, so the load is cut off from the supply. The capacitor feeds it alone, which is what makes the ripple $\\Delta V_c$."],
      steps: [r`V_s = L\,\frac{\Delta I}{t_1}, \qquad t_1 = kT`] },
    { label: "Mode 2", title: "$Q_1$ is off: it empties into the output", state: { mode: 2 },
      why: ["The inductor current can't stop at once. It turns $D_m$ on and flows down through $L$, up through the load, and back as $i_1$.", "Current goes **up** through the load, so its lower end is positive. That is why $v_c = -v_o$ in Figure 2 and why $V_a$ is negative."],
      steps: [r`V_a = -L\,\frac{\Delta I}{t_2}, \qquad t_2 = (1-k)T`] },
  ],
  parts: [
    { id: "i", label: "i", title: "Average output voltage $V_a$", state: { mode: 2 },
      why: ["$\\Delta I$ is the same in both modes. Put $t_1 = kT$ and $t_2 = (1-k)T$ in, set them equal, and $V_a$ comes out."],
      steps: [r`\begin{aligned} \Delta I &= \frac{V_s\,kT}{L} = \frac{-V_a(1-k)T}{L} \\[4pt] V_a &= -\frac{V_s k}{1-k} = -\frac{12 \times 0.25}{1 - 0.25} = -4\u{V} \end{aligned}`],
      fields: [{ tex: "V_a", dim: "volt", answer: bb.Va, signHint: "Right size, but this regulator turns the output upside down. It needs a minus sign.", traps: [[3, "That is $kV_s$, the buck formula. Buck-boost also divides by $1-k$."], [16, "That is $V_s/(1-k)$, the boost formula."]], hint: "$V_a = -V_s k/(1-k)$" }] },
    { id: "ii", label: "ii", title: "Output ripple voltage $\\Delta V_c$", state: { mode: 1 },
      why: ["While $Q_1$ is on, the capacitor gives the load $I_a$ for a time $kT$. The charge it loses is $I_a kT$."],
      steps: [r`\begin{aligned} \Delta V_c &= \frac{1}{C}\int_0^{kT} I_a\,dt = \frac{I_a k}{fC} \\[4pt] &= \frac{1.25 \times 0.25}{25\times10^{3} \times 220\times10^{-6}} = 0.0568\u{V} = 56.8\u{mV} \end{aligned}`],
      after: ["Units first: $25\\u{kHz} = 25\\times10^{3}\\u{Hz}$ and $220\\uF = 220\\times10^{-6}\\u{F}$."],
      fields: [{ tex: r`\Delta V_c`, dim: "volt", answer: bb.dVc, traps: [[bb.dVc / 0.25, "You left out $k$. The capacitor feeds the load only during $kT$."], [bb.dI / (8 * 25e3 * 220e-6), "That is the buck formula, $\\Delta I/8fC$."], [bb.dVc * 3, "That uses $1-k$. The capacitor discharges while $Q_1$ is on, so it is $k$."]], hint: "$\\Delta V_c = I_a k/(fC)$" }] },
    { id: "iii", label: "iii", title: "Inductor ripple current $\\Delta I$", state: { mode: 1 },
      why: ["Mode 1 again: $V_s$ across $L$ for a time $kT = k/f$."],
      steps: [r`\begin{aligned} \Delta I &= \frac{V_s k}{fL} = \frac{12 \times 0.25}{25\times10^{3} \times 150\times10^{-6}} \\[4pt] &= 0.8\u{A} \end{aligned}`],
      fields: [{ tex: r`\Delta I`, dim: "amp", answer: bb.dI, traps: [[0.6, "That has $k(1-k)$ in it, from the buck formula. Here $L$ sees all of $V_s$."], [3.2, "You left out $k$."]], hint: "$\\Delta I = V_s k/(fL)$" }] },
    { id: "iv", label: "iv", title: "Peak transistor current $I_p$", state: { mode: 1 },
      why: ["$I_s$ is the average over the whole period, but $i_s$ flows only during $kT$. While $Q_1$ is on, its average is $I_s/k$.", "Look at $i_s$ in the curves: the peak is that average plus half of $\\Delta I$."],
      steps: [r`I_s = \frac{I_a k}{1-k} = \frac{1.25 \times 0.25}{0.75} = 0.4167\u{A}`, r`\begin{aligned} I_p &= \frac{I_s}{k} + \frac{\Delta I}{2} = \frac{0.4167}{0.25} + \frac{0.8}{2} \\[4pt] &= 2.067\u{A} \end{aligned}`],
      fields: [
        { tex: "I_s", dim: "amp", answer: bb.Is, traps: [[1.25 * 0.25, "That is $kI_a$, for the buck. Divide by $1-k$ as well."], [bb.IL, "That is $I_s/k$, the next step."]], hint: "$I_s = I_a k/(1-k)$" },
        { tex: "I_p", dim: "amp", answer: bb.Ip, tol: 0.015, traps: [[bb.Is + 0.4, "You added the ripple to $I_s$. Divide $I_s$ by $k$ first."], [bb.IL + 0.8, "You added all of $\\Delta I$. Only half of it sits above the average."], [1.65, "You started from $I_a$. The transistor carries the inductor current, $I_s/k$."], [bb.IL, "That is the average while $Q_1$ is on. Add half the ripple."]], hint: "$I_p = I_s/k + \\Delta I/2$" }] },
    { id: "v", label: "v", title: "Critical values $L_c$ and $C_c$", state: { mode: 2 },
      why: ["$L_c$ is where $i_L$ just touches zero. $C_c$ is where the output voltage just touches zero.", "Both need the load resistance. The sheet gives $I_a$, so take $R$ from part (i)."],
      steps: [r`R = \frac{-V_a}{I_a} = \frac{4}{1.25} = 3.2\,\Omega`, r`L_c = \frac{(1-k)R}{2f} = \frac{0.75 \times 3.2}{2 \times 25\times10^{3}} = 48\uH`, r`C_c = \frac{k}{2fR} = \frac{0.25}{2 \times 25\times10^{3} \times 3.2} = 1.56\uF`],
      after: ["This is the usual textbook formula for $L_c$. The exact boundary has the square, $(1-k)^2R/2f = 36\\uH$. Use the one your lecturer derived."],
      fields: [
        { tex: "R", dim: "ohm", answer: bb.R, anySign: true, traps: [[9.6, "That is $V_s/I_a$. The load sees $V_a$, so use 4 V."]], hint: "$R = -V_a/I_a$" },
        { tex: "L_c", dim: "henry", answer: bb.Lc, traps: [[bb.LcExact, "That is $(1-k)^2R/2f$, the exact boundary, and your reasoning is good. The textbook formula has $1-k$ once."], [96e-6, "You left out the 2 below the line."]], hint: "$L_c = (1-k)R/2f$" },
        { tex: "C_c", dim: "farad", answer: bb.Cc, traps: [[bb.Cc * 2, "You left out the 2 below the line."], [bb.Cc * 3, "That uses $1-k$ on top. For the buck-boost it is $k$."]], hint: "$C_c = k/2fR$" }] },
  ],
};

/* ---------------------------------------------- bridge, resistive load */

const V = [["v_{a0}", "V_s/2", 1, "v a 0"], ["v_{b0}", "V_s/2", -1, "v b 0"], ["v_{ab}", "V_s", 1, "v a b"], ["i_o", "V_s/R", 1, "i o"]];
const bridge = {
  id: "bridge-resistive", name: "Bridge inverter, resistive load", marks: 5, fig: "bridge", figure: "The bridge of Figure 1, with a resistive load",
  sheet: { text: "Discuss, in details with illustrative curves, the principles of operation of the single phase bridge inverter for a resistive load.", items: [] },
  heed: "The sheet gives no figure here, so drawing the circuit is part of the answer. This is the bridge printed with the RLC question.",
  intro: [
    { label: "Circuit", title: "What is in the bridge", state: { at: "Q1Q2" },
      why: ["Four transistors stand in two legs. The load sits between the midpoints $a$ and $b$, and each transistor has a feedback diode beside it.", "$C_1$ and $C_2$ split the supply, so against the point 0 the plus rail is at $+V_s/2$ and the minus rail at $-V_s/2$. The curves are drawn from that point."],
      steps: [r`v_{ab} = v_{a0} - v_{b0}`] },
    { label: "First half", title: "$Q_1$ and $Q_2$ on, from $0$ to $T_0/2$", state: { at: "Q1Q2" },
      why: ["$Q_1$ lifts $a$ to the plus rail and $Q_2$ pulls $b$ to the minus rail. The load gets the full supply voltage and current goes from $a$ to $b$."],
      steps: [r`v_{ab} = \frac{V_s}{2} - \left(-\frac{V_s}{2}\right) = +V_s, \qquad i_o = +\frac{V_s}{R}`] },
    { label: "Second half", title: "$Q_3$ and $Q_4$ on, from $T_0/2$ to $T_0$", state: { at: "Q3Q4" },
      why: ["Now $b$ is on the plus rail and $a$ on the minus rail. Voltage and current reverse, and that is how DC becomes AC.", "$Q_1$ and $Q_4$ are on the same leg. If both were on they would short the supply, and the same goes for $Q_3$ and $Q_2$."],
      steps: [r`v_{ab} = -\frac{V_s}{2} - \frac{V_s}{2} = -V_s, \qquad i_o = -\frac{V_s}{R}`] },
    { label: "Output", title: "What the square wave gives", state: { at: "Q1Q2" },
      why: ["$v_{ab}$ is a square wave, so its rms value is $V_s$ and it has only odd harmonics.", "With a resistor the current is a copy of the voltage. They never have opposite signs, so $D_1$ to $D_4$ never conduct."],
      steps: [r`V_o = \left[ \frac{2}{T_0}\int_0^{T_0/2} V_s^2\,dt \right]^{1/2} = V_s`, r`v_o(t) = \sum_{n=1,3,5,\ldots}^{\infty} \frac{4V_s}{n\pi}\sin n\omega t`, r`V_{o1} = \frac{4V_s}{\sqrt{2}\,\pi} = 0.90\,V_s`] },
  ],
  parts: [
    { id: "principle", label: "1", title: "Circuit and operation", ask: "Draw the circuit on paper. Here, explain what each pair does and when.",
      points: [
        ["Four transistors in two legs, with the load between $a$ and $b$ and a diode beside each transistor", /\b(four|4)\b.*(transistor|switch|chopper|igbt)|\blegs?\b/i],
        ["$Q_1$ and $Q_2$ on from $0$ to $T_0/2$: the load voltage is $+V_s$", /q\s*1\D{0,12}q?\s*2/i],
        ["$Q_3$ and $Q_4$ on from $T_0/2$ to $T_0$: the load voltage is $-V_s$", /q\s*3\D{0,12}q?\s*4/i],
        ["Two transistors of the same leg are never on together, or they short the supply", /short|same (leg|arm)|shoot/i],
        ["With a resistive load $i_o$ is in phase with $v_o$, so the diodes don't conduct", /in phase|diodes? (do|does|never|don|carr|are|is)/i]],
      model: ["The single-phase bridge inverter changes a DC voltage $V_s$ to an AC voltage. It has four transistors in two legs, $Q_1$ with $Q_4$ and $Q_3$ with $Q_2$, and the load is connected between the midpoints $a$ and $b$. Each transistor has a feedback diode.",
        "**From $0$ to $T_0/2$:** $Q_1$ and $Q_2$ are on. Point $a$ is at $+V_s/2$ and point $b$ at $-V_s/2$, so $v_{ab} = +V_s$. The current goes from $a$ to $b$ and is $i_o = V_s/R$.",
        "**From $T_0/2$ to $T_0$:** $Q_3$ and $Q_4$ are on. The voltage across the load is reversed, $v_{ab} = -V_s$, and $i_o = -V_s/R$.",
        "Two transistors of the same leg must never be on at the same time, because they would short the supply.",
        "With a resistive load the current has the same shape as the voltage and is in phase with it. The diodes $D_1$ to $D_4$ therefore don't conduct."], steps: [] },
    { id: "curves", label: "2", title: "Illustrative curves", ask: "Tap each half-cycle to draw the line: up, down, or zero.",
      curves: V.map(([tex, mark, s, name]) => ({ tex, mark, name, right: [s, -s, s, -s] })), model: [], steps: [] },
    { id: "output", label: "3", title: "Output voltage", ask: "Write the rms value, the Fourier series and the fundamental.",
      points: [
        ["The rms output voltage is $V_o = V_s$", /rms|r\.m\.s|v\s*_?o\s*=\s*v\s*_?s/i],
        ["The Fourier series, $\\dfrac{4V_s}{n\\pi}\\sin n\\omega t$, with odd $n$ only", /fourier|series|odd|4\s*v\s*_?s/i],
        ["The fundamental, $V_{o1} = 0.90\\,V_s$ rms", /0?[.,]9|fundamental|v\s*_?o\s*_?1/i]],
      model: ["The output is a square wave of $\\pm V_s$, so its rms value is"],
      steps: [r`V_o = \left[ \frac{2}{T_0}\int_0^{T_0/2} V_s^2\,dt \right]^{1/2} = V_s`, r`v_o(t) = \sum_{n=1,3,5,\ldots}^{\infty} \frac{4V_s}{n\pi}\sin n\omega t`, r`V_{o1} = \frac{4V_s}{\sqrt{2}\,\pi} = 0.90\,V_s`] },
  ],
};

/* ---------------------------------------------------------------- buck */

const bk = buck(BUCK);
const buckQuestion = {
  id: "buck", name: "Buck regulator", marks: 6, fig: "buck", figure: "Figure 2",
  sheet: {
    text: "The buck regulator in figure 2 has an input voltage of $V_s = 12\\u{V}$. The required average output voltage is $V_a = 5\\u{V}$ at $R = 500\\,\\Omega$ and the peak-to-peak output ripple voltage is $20\\u{mV}$. The switching frequency is $25\\u{kHz}$. If the peak-to-peak ripple current of inductor is limited to $0.8\\u{A}$. Determine:",
    items: ["The duty cycle $k$", "The filter inductance $(L)$", "The filter capacitor $(C)$", "The critical values of inductor $(L_c)$ and capacitor $(C_c)$"],
  },
  heed: "The ripples are given and the parts are asked, so work in the printed order. Each answer goes into the next.",
  intro: [
    { label: "Mode 1", title: "$Q_1$ is on: the supply feeds everything", state: { mode: 1 },
      why: ["For $kT$ current flows from $V_s$ through $Q_1$ and $L$ into $C$ and the load. $D_m$ blocks, with $V_s$ across it.", "The inductor sees $V_s - V_a$, so $i_L$ climbs in a straight line from $I_1$ to $I_2$."],
      steps: [r`V_s - V_a = L\,\frac{\Delta I}{t_1} \;\Rightarrow\; t_1 = \frac{L\,\Delta I}{V_s - V_a}`] },
    { label: "Mode 2", title: "$Q_1$ is off: the diode takes over", state: { mode: 2 },
      why: ["The inductor keeps its current going through $C$, the load and $D_m$.", "It now sees $-V_a$, so $i_L$ falls from $I_2$ back to $I_1$. The Control block watches the output and sets how long $Q_1$ stays on."],
      steps: [r`-V_a = -L\,\frac{\Delta I}{t_2} \;\Rightarrow\; t_2 = \frac{L\,\Delta I}{V_a}`] },
  ],
  parts: [
    { id: "i", label: "i", title: "Duty cycle $k$", state: { mode: 1 },
      why: ["The average of $v_D$ is the output voltage: $V_s$ for a share $k$ of the time, zero for the rest."],
      steps: [r`V_a = kV_s \;\Rightarrow\; k = \frac{V_a}{V_s} = \frac{5}{12} = 0.4167 = 41.67\,\%`],
      fields: [{ tex: "k", dim: "ratio", answer: bk.k, traps: [[2.4, "Upside down. $k$ can't be above 1."], [5 / 17, "That is the buck-boost relation. For a buck, $V_a = kV_s$."], [7 / 12, "That is $1-k$."]], hint: "$k = V_a/V_s$" }] },
    { id: "ii", label: "ii", title: "Filter inductance $L$", state: { mode: 2 },
      why: ["Add the two times of Mode 1 and Mode 2. Their sum is $T = 1/f$. Then solve for $L$."],
      steps: [r`\frac{1}{f} = t_1 + t_2 = \frac{\Delta I\,L\,V_s}{V_a(V_s - V_a)}`, r`\begin{aligned} L &= \frac{V_a(V_s-V_a)}{\Delta I\,f\,V_s} = \frac{5(12-5)}{0.8 \times 25\times10^{3} \times 12} \\[4pt] &= 145.83\uH \end{aligned}`],
      fields: [{ tex: "L", dim: "henry", answer: bk.L, traps: [[250e-6, "You left out $V_s - V_a = 7\\u{V}$ and the division by $V_s$."], [bk.L * 12, "Divide by $V_s$ as well."]], hint: "$L = V_a(V_s - V_a)/(\\Delta I\\,f\\,V_s)$" }] },
    { id: "iii", label: "iii", title: "Filter capacitor $C$", state: { mode: 1 },
      why: ["The load takes the steady part of $i_L$ and $C$ takes the ripple. In the curves $i_c$ is above zero for half the period.", "That triangle has base $T/2$ and height $\\Delta I/2$. Its area is the charge behind $\\Delta V_c$, and it is where the 8 comes from."],
      steps: [r`\Delta V_c = \frac{1}{C}\cdot\frac{1}{2}\cdot\frac{T}{2}\cdot\frac{\Delta I}{2} = \frac{\Delta I}{8fC}`, r`\begin{aligned} C &= \frac{\Delta I}{8f\,\Delta V_c} = \frac{0.8}{8 \times 25\times10^{3} \times 20\times10^{-3}} \\[4pt] &= 200\uF \end{aligned}`],
      fields: [{ tex: "C", dim: "farad", answer: bk.C, traps: [[bk.C * 8, "You left out the 8. It comes from the area of the triangle of $i_c$."]], hint: "$C = \\Delta I/(8f\\,\\Delta V_c)$" }] },
    { id: "iv", label: "iv", title: "Critical values $L_c$ and $C_c$", state: { mode: 2 },
      why: ["$L_c$: the ripple grows until $i_L$ just touches zero, so $\\Delta I = 2I_a$.", "$C_c$: the same for the voltage, $\\Delta V_c = 2V_a$. The $L$ inside it is the filter $L$ of part (ii), not $L_c$."],
      steps: [r`\begin{aligned} L_c &= \frac{(1-k)R}{2f} = \frac{0.5833 \times 500}{2 \times 25\times10^{3}} \\[4pt] &= 5.83\u{mH} \end{aligned}`, r`\begin{aligned} C_c &= \frac{1-k}{16Lf^2} = \frac{0.5833}{16 \times 145.83\times10^{-6} \times (25\times10^{3})^2} \\[4pt] &= 0.4\uF \end{aligned}`],
      after: ["$L$ comes out far below $L_c$. With these numbers the real current would reach zero in every cycle, but the sheet wants the formulas above."],
      fields: [
        { tex: "L_c", dim: "henry", answer: bk.Lc, traps: [[bk.Lc * 2, "You left out the 2 below the line."], [(bk.k * 500) / 50e3, "That uses $k$ on top. It is $1-k = 0.5833$."]], hint: "$L_c = (1-k)R/2f$" },
        { tex: "C_c", dim: "farad", answer: bk.Cc, traps: [[(bk.Cc * bk.L) / bk.Lc, "You used $L_c$ inside $C_c$. It is the filter $L = 145.83\\uH$."], [bk.Cc * 25e3, "Square the frequency."], [(bk.Cc * bk.k) / (1 - bk.k), "That uses $k$ on top. It is $1-k$."]], hint: "$C_c = (1-k)/(16Lf^2)$" }] },
  ],
};

/* ---------------------------------------------------- bridge, RLC load */

const x = inverter(20);
const [h1, h3, h5, h7, h9] = x.n;
const lead = num(x.lead, 4);
const sign = (a) => (a < 0 ? `+ ${num(-a, 4)}` : `- ${num(a, 4)}`);
const term = (h) => r`${num(h.I)}\sin(${h.h === 1 ? "" : h.h}\omega t ${sign(h.angle)}^\circ)`;
const TABLE = r`\begin{array}{c|cccc} n & 4V_s/n\pi\;(\mathrm{V}) & |Z_n|\;(\Omega) & \theta_n & I_{mn}\;(\mathrm{A}) \\ \hline ${x.n.map((h) => `${h.h} & ${num(h.V, 4)} & ${num(h.Z, 4)} & ${num(h.angle, 4)}^\\circ & ${num(h.I)}`).join(r` \\ `)} \end{array}`;
const SERIES = r`\begin{aligned} i_o(t) ={}& ${term(h1)} + ${term(h3)} \\ & + ${term(h5)} + ${term(h7)} \\ & + ${term(h9)}\u{A} \end{aligned}`;
const REACT = r`\begin{aligned} X_L &= \omega L = 377 \times 31.5\times10^{-3} = ${num(x.XL, 4)}\,\Omega \\[2pt] X_C &= \frac{1}{\omega C} = \frac{1}{377 \times 112\times10^{-6}} = ${num(x.XC, 4)}\,\Omega \end{aligned}`;
const FIRST = r`\begin{aligned} |Z_1| &= \sqrt{20^2 + (${num(x.XL, 4)} - ${num(x.XC, 4)})^2} = ${num(h1.Z, 4)}\,\Omega \\[4pt] \theta_1 &= \tan^{-1}\frac{${num(h1.X, 4)}}{20} = ${num(h1.angle, 4)}^\circ \\[4pt] I_{m1} &= \frac{4 \times 220}{\pi \times ${num(h1.Z, 4)}} = ${num(x.I1, 4)}\u{A} \end{aligned}`;
const shift = (h, more = {}) => ({ tex: r`\text{angle of } n = ${h.h}`, dim: "angle", unit: "°", answer: -h.angle, tol: 0.03, post: r`^\circ)`, signHint: h.angle < 0 ? "Right size, wrong sign. The fundamental leads, so its angle is added." : "Right size, wrong sign. This harmonic lags, so its angle is taken away.", hint: `$\\theta_${h.h} = \\tan^{-1}\\left((${h.h === 1 ? "" : h.h}X_L - X_C${h.h === 1 ? "" : `/${h.h}`})/R\\right)$, with the calculator in degrees.`, ...more });
const peak = (h, pre, more = {}) => ({ tex: `I_{m${h.h}}`, dim: "amp", unit: "A", answer: h.I, tol: h.h === 5 ? 0.03 : 0.015, pre, post: r`\sin(${h.h === 1 ? "" : h.h}\omega t`, hint: `$|Z_${h.h}| = ${num(h.Z, 4)}\\,\\Omega$ and the peak voltage is $${num(h.V, 4)}\\u{V}$.`, ...more });

const rlc = {
  id: "bridge-rlc", name: "Bridge inverter, RLC load", marks: 20, fig: "rlc", figure: "Figure 1",
  sheet: {
    text: "The bridge inverter shown in figure 1 has an RLC load with $R = 20\\,\\Omega$, $L = 31.5\\u{mH}$, and $C = 112\\uF$. The inverter frequency $f_0 = 60\\u{Hz}$ and the DC input voltage, $V_s = 220\\u{V}$:",
    items: ["Express the instantaneous load current in Fourier series", "Calculate the R.M.S load current at the fundamental frequency $I_{01}$", "Determine the harmonic factor of the load current $\\mathrm{HF}$", "Calculate the power absorbed by the load $P_o$", "Find the average current of the DC supply $I_s$", "Calculate the R.M.S and peak current of each transistor", "Draw the waveform of the fundamental load current and show the conduction intervals of the transistors and diodes", "Calculate the conduction time of the transistors", "Calculate the conduction time of the diodes"],
  },
  heed: "$\\mathrm{HF}$ here means the total: all the harmonics together against the fundamental, also called THD.",
  intro: [
    { label: "Idea", title: "One square wave, many sine waves", state: { at: "Q1Q2", total: true },
      why: ["The bridge puts a square wave on the load. Its Fourier series is a sum of sines, and each one drives its own current through its own impedance.", "So work out each current alone, then add them."],
      steps: [r`v_o(t) = \sum_{n=1,3,5,\ldots}^{\infty} \frac{4V_s}{n\pi}\sin n\omega t`, r`|Z_n| = \sqrt{R^2 + \left( n\omega L - \frac{1}{n\omega C} \right)^2}`, r`\theta_n = \tan^{-1}\frac{n\omega L - 1/(n\omega C)}{R}`] },
  ],
  parts: [
    { id: "i", label: "i", title: "Load current as a Fourier series", state: { at: "Q1Q2", total: true },
      explain: [
        { title: "Reactances first", state: { at: "Q1Q2" }, why: ["$\\omega = 2\\pi f_0 = 377\\u{rad/s}$. Using 60 in place of 377 is the usual slip."], steps: [REACT] },
        { title: "The fundamental", state: { at: "Q1Q2" }, why: ["$X_C$ is larger than $X_L$, so at 60 Hz the load is capacitive and the current **leads**. A negative $\\theta_1$ turns into a plus inside the sine."], steps: [FIRST] },
        { title: "The harmonics and the answer", state: { at: "Q1Q2", total: true }, why: ["Repeat with $n = 3, 5, 7, 9$. From the 3rd on the inductor wins and those currents lag. What comes after the 9th is too small to matter."], steps: [TABLE, SERIES] }],
      steps: [REACT, FIRST, TABLE, SERIES],
      ask: "Write the first three terms. Put the sign with each angle.",
      rows: [
        [peak(h1, "i_o(t) =", { traps: [[220 / h1.Z, "You used $V_s$. The fundamental of the square wave has a peak of $4V_s/\\pi = 280.1\\u{V}$."], [x.I01, "That is the rms value. The series needs the peak."]] }), shift(h1, { traps: [[90 - x.lead, "Put the reactance on top and $R$ below."]] })],
        [peak(h3, "+", { traps: [[x.I1 / 3, "You divided $I_{m1}$ by 3. The impedance changes too."], [h3.I * 3, "You forgot the 3 below the line in $4V_s/n\\pi$."]] }), shift(h3)],
        [peak(h5, "+", { traps: [[x.I1 / 5, "You divided $I_{m1}$ by 5. The impedance changes too."], [h5.I * 5, "You forgot the 5 below the line in $4V_s/n\\pi$."]] }), shift(h5)]] },
    { id: "ii", label: "ii", title: "Fundamental rms current $I_{01}$", state: { at: "Q1Q2" },
      why: ["The first term of the series has a peak of $I_{m1}$. For a sine, rms is peak over $\\sqrt{2}$."],
      steps: [r`I_{01} = \frac{I_{m1}}{\sqrt{2}} = \frac{${num(x.I1, 4)}}{\sqrt{2}} = ${num(x.I01, 4)}\u{A}`],
      fields: [{ tex: "I_{01}", dim: "amp", answer: x.I01, tol: 0.012, traps: [[x.I1, "That is the peak. Divide by $\\sqrt{2}$."], [x.Io, "That is the rms of the whole current. Use only $I_{m1}$."]], hint: "$I_{01} = I_{m1}/\\sqrt{2}$" }] },
    { id: "iii", label: "iii", title: "Harmonic factor $\\mathrm{HF}$", state: { at: "Q1Q2", total: true },
      why: ["How large everything except the fundamental is, against the fundamental. Harmonics add as squares, never directly."],
      steps: [r`\begin{aligned} \mathrm{HF} &= \frac{\sqrt{I_{m3}^2 + I_{m5}^2 + I_{m7}^2 + I_{m9}^2}}{I_{m1}} \\[4pt] &= \frac{\sqrt{${[h3, h5, h7, h9].map((h) => `${num(h.I)}^2`).join(" + ")}}}{${num(x.I1, 4)}} \\[4pt] &= ${num(x.HF)} = ${num(x.HF * 100)}\,\% \end{aligned}`],
      fields: [{ tex: r`\mathrm{HF}`, dim: "ratio", answer: x.HF, traps: [[x.HF3, "That is the 3rd harmonic alone. Add the squares of the 5th, 7th and 9th too."], [x.Ih / x.Im, "You divided by the whole current. Divide by the fundamental."], [(h3.I + h5.I + h7.I + h9.I) / x.I1, "You added the harmonics directly. Add their squares, then take the root."]], hint: "$\\mathrm{HF} = \\sqrt{I_{m3}^2 + I_{m5}^2 + \\cdots}\\,/\\,I_{m1}$" }] },
    { id: "iv", label: "iv", title: "Load power $P_o$", state: { at: "Q3Q4", total: true },
      why: ["Only $R$ takes power, and it feels the rms of the whole current, harmonics included."],
      steps: [r`I_m = \sqrt{I_{m1}^2 + I_{m3}^2 + \cdots + I_{m9}^2} = ${num(x.Im, 4)}\u{A}`, r`I_o = \frac{I_m}{\sqrt{2}} = ${num(x.Io, 4)}\u{A}`, r`P_o = I_o^2 R = ${num(x.Io, 4)}^2 \times 20 = ${num(x.Po, 4)}\u{W}`],
      fields: [
        { tex: "I_o", dim: "amp", answer: x.Io, tol: 0.012, traps: [[x.I01, "That is the fundamental alone. Add the harmonics as squares first."], [x.Im, "That is $I_m$. Divide by $\\sqrt{2}$ for the rms."]], hint: "$I_o = I_m/\\sqrt{2}$ with $I_m = \\sqrt{I_{m1}^2 + I_{m3}^2 + \\cdots}$" },
        { tex: "P_o", dim: "watt", answer: x.Po, traps: [[x.Po1, "That is the power of the fundamental alone. The harmonics heat $R$ as well."], [x.Po * 2, "You squared the peak. Use the rms current."], [220 * x.Io, "That is $V_s I_o$, volt-amperes. Only $I_o^2R$ is real power."]], hint: "$P_o = I_o^2 R$" }] },
    { id: "v", label: "v", title: "Average supply current $I_s$", state: { at: "Q1Q2" },
      why: ["The inverter is taken as lossless, so the supply gives exactly $P_o$ at the voltage $V_s$."],
      steps: [r`I_s = \frac{P_o}{V_s} = \frac{${num(x.Po, 4)}}{220} = ${num(x.Is)}\u{A}`],
      fields: [{ tex: "I_s", dim: "amp", answer: x.Is, traps: [[x.Po1 / 220, "You used the power of the fundamental. Use the whole $P_o$."], [x.Io, "That is the rms load current. Get $I_s$ from the power."], [11, "That is $V_s/R$, for a purely resistive load."]], hint: "$I_s = P_o/V_s$" }] },
    { id: "vi", label: "vi", title: "Transistor rms and peak currents", state: { at: "Q1Q2", total: true },
      why: ["Each transistor pair works for one half-cycle in two, so its rms is the load rms over $\\sqrt{2}$."],
      steps: [r`I_p = I_m = ${num(x.Im, 4)}\u{A}`, r`I_{Q(\mathrm{rms})} = \frac{I_o}{\sqrt{2}} = \frac{I_p}{2} = ${num(x.IQ)}\u{A}`],
      after: [`These are the textbook design values. The plotted current really peaks near $${num(x.truePeak)}\\u{A}$, because the harmonics don't peak together.`],
      fields: [
        { tex: r`I_{Q(\mathrm{rms})}`, dim: "amp", answer: x.IQ, tol: 0.012, traps: [[x.Io, "That is the rms of the load. Each transistor works half of the time, so divide by $\\sqrt{2}$."], [x.Io / 2, "Half of the time means the rms falls by $\\sqrt{2}$, not by 2."]], hint: "$I_{Q(\\mathrm{rms})} = I_p/2$" },
        { tex: "I_p", dim: "amp", answer: x.Ip, tol: 0.01, traps: [[x.I1, "That is the peak of the fundamental alone. The textbook answer is $I_p = I_m$."], [x.truePeak, "That is the real highest point of the plotted current. The textbook answer is $I_m$."]], hint: "$I_p = I_m = \\sqrt{2}\\,I_o$" }] },
    { id: "vii", label: "vii", title: "Fundamental current and who conducts", state: { at: "D1D2" },
      why: [`The current leads by $${lead}^\\circ$, so it crosses zero that much before $180^\\circ$.`, "Same sign of $v_{ab}$ and $i_{o1}$: transistors. Opposite signs: diodes. Move over the curves to see the path in Figure 1."],
      steps: [r`i_{o1}(t) = ${num(x.I1, 4)}\sin(\omega t + ${lead}^\circ)\u{A}`, r`\omega t_1 = 180^\circ - ${lead}^\circ = ${num(x.onDeg, 4)}^\circ`],
      after: [`At $t = 0$ the current is not zero. It starts at $${num(x.I1, 4)}\\sin ${lead}^\\circ = ${num(x.I1 * Math.sin((x.lead * Math.PI) / 180))}\\u{A}$. Show that in your sketch.`],
      ask: "Draw it on paper. Here, say which pair carries the current in each numbered interval.", intervals: ["Q1Q2", "D1D2", "Q3Q4", "D3D4"], curveModel: true },
    { id: "viii", label: "viii", title: "Transistor conduction time $t_Q$", state: { at: "Q1Q2" },
      why: ["From the gate signal at 0 until the current crosses zero. A full period, $360^\\circ$, lasts $1/60 = 16.67\\u{ms}$."],
      steps: [r`t_Q = \frac{180^\circ - ${lead}^\circ}{360^\circ} \times \frac{1}{60} = ${num(x.tQ * 1e3, 4)}\u{ms}`],
      fields: [{ tex: "t_Q", dim: "second", answer: x.tQ, tol: 0.015, traps: [[x.tQ * 2, "You divided by $180^\\circ$. A full period is $360^\\circ$."], [x.half, "That is the whole half-cycle. The diodes take part of it."], [x.tD, "That is the diode time."]], hint: "$t_Q = \\dfrac{180^\\circ - |\\theta_1|}{360^\\circ}\\cdot\\dfrac{1}{f_0}$" }] },
    { id: "ix", label: "ix", title: "Diode conduction time $t_D$", state: { at: "D1D2" },
      why: ["The diodes take what is left of the half-cycle. Adding the two times to $T_0/2$ is a free check."],
      steps: [r`t_D = \frac{${lead}^\circ}{360^\circ} \times \frac{1}{60} = ${num(x.tD * 1e3, 4)}\u{ms}`, r`t_Q + t_D = ${num(x.tQ * 1e3, 4)} + ${num(x.tD * 1e3, 4)} = 8.333\u{ms} = \frac{T_0}{2}`],
      fields: [{ tex: "t_D", dim: "second", answer: x.tD, tol: 0.025, traps: [[x.tQ, "That is the transistor time."], [x.tD * 2, "You divided by $180^\\circ$. A full period is $360^\\circ$."], [1 / 60 - x.tQ, "Subtract from half a period, $8.33\\u{ms}$, not from the whole one."]], hint: "$t_D = T_0/2 - t_Q$" }] },
  ],
};

export const QUESTIONS = [boost, bridge, buckQuestion, rlc];
/** Explanation mode: the opening steps, then each part, with long parts cut into smaller steps */
export const lessons = (q) => [
  ...q.intro,
  ...(q.id === "bridge-resistive" ? [] : q.parts.flatMap((p) => (p.explain || [p]).map((s, i, all) => ({ ...s, label: all.length > 1 ? `${p.label}, ${"abc"[i]}` : p.label, part: p.label })))),
];
/** Every number box of a part, in order */
export const boxes = (p) => [...(p.rows || []).flat(), ...(p.fields || [])];
