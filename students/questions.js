// The seven questions from the EEC 222 sheets, and nothing else.
//   learn   one idea at a time, each with its picture: fig is [drawing, state]
//   recall  names from formulas.js
//   verify  parts to answer: numbers (fields), written answers (points), or who conducts when (intervals)

import { BOOST, BUCK, buck, buckBoost, inverter } from "./values.js";
import { num } from "./maths.js";

const r = String.raw;
export const TOPICS = { choppers: "AC choppers", regulators: "Buck and buck-boost", inverters: "Bridge inverters" };

/* ------------------------------------------------------------ Q1.A */

const chopper = {
  id: "ac-choppers", code: "Q1.A", topic: "choppers", title: "On-off and phase control",
  sheet: "Discuss, with illustrative curves and equations, the principles of operation of: (i) integral cycle control (on-off control), (ii) phase delay angle control.",
  defs: ["d-onoff", "d-onoff-use", "d-zero", "d-phase", "d-alpha"],
  recall: ["ac-k", "ac-onoff-int", "ac-onoff-vo", "ac-onoff-pf", "ac-ph-int", "ac-ph-vo", "ac-half-vo", "ac-half-dc"],
  learn: [
    { title: "On-off control: whole cycles, on or off", fig: ["onoff", { n: 3, m: 2 }],
      body: ["Two thyristors back to back work as a switch between the AC supply and the load. They are kept on for $n$ whole cycles and off for $m$ whole cycles.", "Move $n$ and $m$. The shape of each cycle never changes, only how many get through."],
      tex: [r`k = \frac{n}{n+m}`] },
    { title: "Why the output follows the root of k", fig: ["onoff", { n: 1, m: 3 }],
      body: ["A resistor gets full power for a share $k$ of the time, so $P_o$ is $k$ times full power. Power goes with $V_o^2$, so $V_o$ goes with $\\sqrt{k}$.", "With 1 cycle in 4, $k = 0.25$ and $V_o = 0.5\\,V_s$, not $0.25\\,V_s$."],
      tex: [r`\begin{aligned} V_o &= \left[ \frac{n}{2\pi(n+m)} \int_0^{2\pi} 2V_s^2 \sin^2\omega t \, d(\omega t) \right]^{1/2} \\[4pt] &= V_s\sqrt{\frac{n}{n+m}} = V_s\sqrt{k} \end{aligned}`, r`\mathrm{PF} = \sqrt{k}`] },
    { title: "Phase control: cut into every half-cycle", fig: ["phase", { alpha: 60, half: false }],
      body: ["$T_1$ is fired at $\\alpha$ in the positive half-cycle and $T_2$ at $\\pi + \\alpha$ in the negative one. Before that the load sees nothing.", "With a resistive load the current reaches zero together with the voltage, so each thyristor turns off by itself at $\\pi$ and $2\\pi$."],
      tex: [r`\begin{aligned} V_o &= \left[ \frac{2}{2\pi} \int_{\alpha}^{\pi} 2V_s^2 \sin^2\omega t \, d(\omega t) \right]^{1/2} \\[4pt] &= V_s\left[ \frac{1}{\pi}\left( \pi - \alpha + \frac{\sin 2\alpha}{2} \right) \right]^{1/2} \end{aligned}`] },
    { title: "The half-wave version", fig: ["phase", { alpha: 60, half: true }],
      body: ["Swap $T_2$ for a diode and only the positive half-cycle is controlled. The two halves are no longer equal, so the output has a DC part.", "If the sheet doesn't say which circuit, draw full-wave and add one line on half-wave."],
      tex: [r`V_o = V_s\left[ \frac{1}{2\pi}\left( 2\pi - \alpha + \frac{\sin 2\alpha}{2} \right) \right]^{1/2}`, r`V_{dc} = \frac{\sqrt{2}\,V_s}{2\pi}\left( \cos\alpha - 1 \right)`] },
  ],
  verify: [
    { id: "i", label: "(i)", title: "Integral cycle control", fig: ["onoff", { n: 3, m: 2 }],
      ask: "Write your answer on paper as you would in the exam: principle, curves, equations. Then open the points one by one and tick those you had.",
      points: ["Thyristors connect the load for $n$ whole cycles and disconnect it for $m$ whole cycles.", "Curves: $v_s$, the gate signal, and $v_o$ with $n$ full cycles followed by $m$ empty ones, all on one time axis.", "$k = n/(n+m)$ is defined before it is used.", "The rms integral, then $V_o = V_s\\sqrt{k}$.", "Power factor $\\mathrm{PF} = \\sqrt{k}$, poor at low $k$.", "Switching at zero crossings keeps switching harmonics low. Suits heating and large inertia."] },
    { id: "ii", label: "(ii)", title: "Phase delay angle control", fig: ["phase", { alpha: 60, half: false }],
      ask: "Same again for phase control. Mark $\\alpha$ on the curves before you write any equation.",
      points: ["Power is controlled by delaying the firing of the thyristor in each half-cycle by $\\alpha$.", "Curves: $v_s$, gate pulses at $\\alpha$ and $\\pi + \\alpha$, and $v_o$ starting at those angles. $i_o$ has the shape of $v_o$.", "Each thyristor turns off naturally when the current reaches zero, at $\\pi$ and $2\\pi$.", "The rms integral from $\\alpha$ to $\\pi$, with $v_s = \\sqrt{2}\\,V_s\\sin\\omega t$.", "$V_o = V_s\\left[\\frac{1}{\\pi}\\left(\\pi - \\alpha + \\frac{\\sin 2\\alpha}{2}\\right)\\right]^{1/2}$", "Range: $\\alpha = 0$ gives $V_s$ and $\\alpha = \\pi$ gives 0. The cut waveform adds harmonics."] },
  ],
};

/* ------------------------------------------------------------ Q1.B */

const bridge = {
  id: "bridge-resistive", code: "Q1.B", topic: "inverters", title: "Single-phase bridge inverter, resistive load",
  sheet: "Discuss, with illustrative curves, the principles of operation of the single-phase bridge inverter for a resistive load.",
  defs: ["d-bridge", "d-shoot"],
  recall: ["br-rms", "br-series", "br-v1", "br-io", "br-po"],
  learn: [
    { title: "First half-cycle: Q1 and Q2", fig: ["bridge", { at: "Q1Q2" }],
      body: ["From 0 to $T_0/2$, $Q_1$ and $Q_2$ are on. The left end of the load sits on the plus rail and the right end on the minus rail.", "The load sees $+V_s$ and the current is $V_s/R$ from left to right."], tex: [r`v_o = +V_s, \qquad i_o = +\frac{V_s}{R}`] },
    { title: "Second half-cycle: Q3 and Q4", fig: ["bridge", { at: "Q3Q4" }],
      body: ["From $T_0/2$ to $T_0$ the other pair is on. The load is now connected the other way round, so its voltage and current reverse. That is how DC becomes AC.", "$Q_1$ and $Q_4$ share a leg. If both were on, they would short the supply."], tex: [r`v_o = -V_s, \qquad i_o = -\frac{V_s}{R}`] },
    { title: "What the square wave contains", fig: ["bridge", { at: "Q1Q2" }],
      body: ["The output is a square wave. Its rms value is $V_s$, and its Fourier series has only odd sine terms.", "With a resistive load the current is a copy of the voltage. They never have opposite signs, so the feedback diodes never conduct."],
      tex: [r`v_o(t) = \sum_{n=1,3,5,\ldots}^{\infty} \frac{4V_s}{n\pi} \sin n\omega t`, r`V_{o1} = \frac{4V_s}{\sqrt{2}\,\pi} = 0.90\,V_s`] },
  ],
  verify: [
    { id: "i", label: "Operation", title: "Circuit and switching", fig: ["bridge", { at: "Q1Q2" }],
      ask: "Draw the circuit and explain one full cycle from memory. Then open the points.",
      points: ["Four transistors in two legs, each with its own feedback diode, and the load between the two midpoints.", "$Q_1$ and $Q_2$ on for $0 < t < T_0/2$: the load voltage is $+V_s$.", "$Q_3$ and $Q_4$ on for $T_0/2 < t < T_0$: the load voltage is $-V_s$.", "The two transistors of one leg are never on together, or they short the supply."] },
    { id: "ii", label: "Curves", title: "Waveforms and what they give", fig: ["bridge", { at: "Q3Q4" }],
      ask: "Sketch the gate signals, $v_o$ and $i_o$ under each other. Label the heights and times.",
      points: ["Gate signals of $Q_1, Q_2$ and $Q_3, Q_4$: each on for half of $T_0$, one after the other.", "$v_o$: a square wave between $+V_s$ and $-V_s$ with period $T_0$.", "$i_o$: the same square wave between $+V_s/R$ and $-V_s/R$, in phase with $v_o$.", "The diodes carry no current, because the load stores no energy.", "$V_o = V_s$ rms, and $V_{o1} = 0.90\\,V_s$ from the Fourier series."] },
  ],
};

/* ------------------------------------------------------------ Q1.C */

const buckTheory = {
  id: "buck-theory", code: "Q1.C", topic: "regulators", title: "DC buck regulator",
  sheet: "Discuss, with illustrative curves and equations, the principles of operation of the DC buck regulator.",
  defs: ["d-buck1", "d-buck2"],
  recall: ["bk-m1", "bk-m2", "bk-va", "bk-is", "bk-di", "bk-dv"],
  learn: [
    { title: "Mode 1: Q1 is on, from 0 to kT", fig: ["buck", { mode: 1, k: 0.42 }],
      body: ["$Q_1$ connects the supply. $D_m$ has $V_s$ across it backwards, so it blocks. Current flows through $L$ into $C$ and the load.", "The inductor sees $V_s - V_a$, which is positive and constant, so its current climbs in a straight line from $I_1$ to $I_2$."],
      tex: [r`V_s - V_a = L\frac{\Delta I}{t_1} \;\Rightarrow\; t_1 = \frac{L\,\Delta I}{V_s - V_a}`] },
    { title: "Mode 2: Q1 is off, from kT to T", fig: ["buck", { mode: 2, k: 0.42 }],
      body: ["The inductor current can't stop at once. It pulls $D_m$ on and keeps going through $L$, $C$, the load and $D_m$.", "The inductor now sees $-V_a$, so its current falls in a straight line from $I_2$ back to $I_1$."],
      tex: [r`-V_a = -L\frac{\Delta I}{t_2} \;\Rightarrow\; t_2 = \frac{L\,\Delta I}{V_a}`] },
    { title: "The two modes give the output voltage", fig: ["buck", { mode: 1, k: 0.42 }],
      body: ["In steady state the rise equals the fall. Put $t_1 = kT$ and $t_2 = (1-k)T$ in and $V_a$ comes out.", "Add the two times to get $T$ and you have the ripple current."],
      tex: [r`\begin{aligned} \Delta I &= \frac{(V_s - V_a)\,kT}{L} = \frac{V_a(1-k)T}{L} \\[4pt] V_a &= kV_s \end{aligned}`, r`\Delta I = \frac{V_a(V_s - V_a)}{fLV_s} = \frac{V_s k(1-k)}{fL}`] },
    { title: "Where the 8 in the voltage ripple comes from", fig: ["buck", { mode: 2, k: 0.42 }],
      body: ["The load takes the steady part of $i_L$ and the capacitor takes the ripple. Look at $i_C$: it is above zero for half the period.", "That triangle has a base of $T/2$ and a height of $\\Delta I/2$. Its area is the charge that lifts $v_C$ by $\\Delta V_c$."],
      tex: [r`\begin{aligned} \Delta V_c &= \frac{1}{C}\cdot\frac{1}{2}\cdot\frac{T}{2}\cdot\frac{\Delta I}{2} = \frac{\Delta I}{8fC} \\[4pt] &= \frac{V_s k(1-k)}{8LCf^2} \end{aligned}`] },
  ],
  verify: [
    { id: "i", label: "Modes", title: "Mode 1 and Mode 2", fig: ["buck", { mode: 1, k: 0.42 }],
      ask: "Draw the equivalent circuit of each mode and write its inductor equation. Then open the points.",
      points: ["Circuit: $V_s$, $Q_1$, $D_m$, $L$, $C$ and the load. The output is below the input.", "Mode 1, $0 < t < kT$: $Q_1$ on, $D_m$ off, path $V_s$, $Q_1$, $L$, $C$ and load.", "Mode 1 equation: $V_s - V_a = L\\,\\Delta I/t_1$. Current rises from $I_1$ to $I_2$.", "Mode 2, $kT < t < T$: $Q_1$ off, $D_m$ freewheels, path $L$, $C$ and load, $D_m$.", "Mode 2 equation: $-V_a = -L\\,\\Delta I/t_2$. Current falls from $I_2$ to $I_1$."] },
    { id: "ii", label: "Curves", title: "Waveforms and results", fig: ["buck", { mode: 2, k: 0.42 }],
      ask: "Sketch $v_D$, $i_L$, $i_C$ and $v_C$ on one time axis with $kT$ and $T$ marked. Then write the four results.",
      points: ["$v_D$: $V_s$ during $kT$, then 0. Its average is $V_a$.", "$i_L$: a triangle between $I_1$ and $I_2$ around $I_a$.", "$i_C = i_L - I_a$: the same triangle around zero. $v_C$ is a smooth ripple around $V_a$.", "$V_a = kV_s$ and $I_s = kI_a$", "$\\Delta I = \\dfrac{V_s k(1-k)}{fL}$", "$\\Delta V_c = \\dfrac{\\Delta I}{8fC} = \\dfrac{V_s k(1-k)}{8LCf^2}$"] },
  ],
};

/* ------------------------------------------------- buck-boost problem */

const bb = buckBoost(BOOST);
const boost = {
  id: "buck-boost", code: "Q1.D", topic: "regulators", title: "Buck-boost regulator problem", marks: "10 marks, 5 on the other sheet",
  sheet: "A buck-boost regulator has the values below. Determine: (i) the average output voltage $V_a$, (ii) the output voltage ripple $\\Delta V_c$, (iii) the inductor ripple current $\\Delta I$, (iv) the peak transistor current $I_p$, (v) the critical values $L_c$ and $C_c$.",
  given: [r`V_s = 12\u{V}`, r`k = 0.25`, r`f_s = 25\u{kHz}`, r`L = 150\uH`, r`C = 220\uF`, r`I_a = 1.25\u{A}`],
  quirks: ["The sheet prints $k = 0.25\\u{V}$. That is a typo. A duty cycle is a ratio of times and has no unit, so use $k = 0.25$."],
  defs: ["d-bb1", "d-bb2", "d-crit"],
  recall: ["bb-va", "bb-dv", "bb-di", "bb-is", "bb-ip", "bb-lc", "bb-cc"],
  learn: [
    { title: "Mode 1: the inductor fills up", fig: ["boost", { mode: 1 }],
      body: ["$Q_1$ is on. All of $V_s$ sits across $L$ and its current climbs. $D_m$ blocks, so the load is cut off from the supply.", "The capacitor feeds the load alone for this whole time. That is why $\\Delta V_c$ depends on $I_a$ and $k$."],
      tex: [r`V_s = L\frac{\Delta I}{t_1} \;\Rightarrow\; \Delta I = \frac{V_s k}{fL}`, r`\Delta V_c = \frac{1}{C}\int_0^{kT} I_a\,dt = \frac{I_a k}{fC}`] },
    { title: "Mode 2: it empties into the output", fig: ["boost", { mode: 2 }],
      body: ["$Q_1$ is off. The inductor keeps its current going the same way, down through $L$, up through the load and back through $D_m$.", "Current goes up through the load, so its lower end is positive. This is the minus sign in $V_a$."],
      tex: [r`V_a = -L\frac{\Delta I}{t_2}`, r`V_a = -\frac{V_s k}{1-k}`] },
    { title: "Building the peak current", fig: ["boost", { mode: 1 }],
      body: ["The supply current flows only during $kT$ and averages $I_s$ over $T$. While $Q_1$ is on, its average is therefore $I_s/k$.", "The peak is that plus half the ripple. Using $I_s$ without dividing by $k$ is the usual slip."],
      tex: [r`I_s = \frac{I_a k}{1-k}`, r`I_p = \frac{I_s}{k} + \frac{\Delta I}{2}`] },
    { title: "Critical values", fig: ["boost", { mode: 2 }],
      body: ["$L_c$ is the inductance where the current just touches zero. $C_c$ is the capacitance where the output voltage just touches zero.", "You need the load resistance for both. The sheet gives $I_a$, so get it from $R = -V_a/I_a$."],
      tex: [r`L_c = \frac{(1-k)R}{2f}, \qquad C_c = \frac{k}{2fR}`] },
  ],
  verify: [
    { id: "i", label: "(i)", title: r`Average output voltage $V_a$`, uses: r`V_a = -\frac{V_s k}{1-k}`, fig: ["boost", { mode: 2 }],
      fields: [{ tex: "V_a", dim: "volt", answer: bb.Va, signHint: "Right size, but this regulator turns the output upside down. The minus sign carries a mark.", traps: [[3, "That is $kV_s$, the buck formula. Buck-boost also divides by $1-k$."], [16, "That is $V_s/(1-k)$, the boost formula. Multiply by $k$ on top."]], hint: "Work out $V_s k = 3\\u{V}$ first, then divide by $1-k$." }],
      steps: [r`\begin{aligned} V_a &= -\frac{V_s k}{1-k} = -\frac{12 \times 0.25}{1-0.25} \\[4pt] &= -\frac{3}{0.75} = -4\u{V} \end{aligned}`] },
    { id: "ii", label: "(ii)", title: r`Output voltage ripple $\Delta V_c$`, uses: r`\Delta V_c = \frac{I_a k}{f C}`, fig: ["boost", { mode: 1 }],
      convert: [r`25\u{kHz} = 25 \times 10^{3}\u{Hz}`, r`220\uF = 220 \times 10^{-6}\u{F}`],
      fields: [{ tex: r`\Delta V_c`, dim: "volt", answer: bb.dVc, traps: [[bb.dVc / 0.25, "You left out $k$. The capacitor feeds the load only during $kT$."], [bb.dI / (8 * 25e3 * 220e-6), "That is the buck formula, $\\Delta I/8fC$. Here the capacitor supplies all of $I_a$ during $kT$."], [bb.dVc * 3, "That uses $1-k$. The capacitor discharges while $Q_1$ is on, so it is $k$."]], hint: "The bottom, $fC$, is $25\\times10^{3} \\times 220\\times10^{-6} = 5.5$." }],
      steps: [r`\begin{aligned} \Delta V_c &= \frac{I_a k}{fC} = \frac{1.25 \times 0.25}{25\times10^{3} \times 220\times10^{-6}} \\[4pt] &= \frac{0.3125}{5.5} = 0.0568\u{V} = 56.8\u{mV} \end{aligned}`] },
    { id: "iii", label: "(iii)", title: r`Inductor ripple current $\Delta I$`, uses: r`\Delta I = \frac{V_s k}{f L}`, fig: ["boost", { mode: 1 }],
      convert: [r`150\uH = 150 \times 10^{-6}\u{H}`],
      fields: [{ tex: r`\Delta I`, dim: "amp", answer: bb.dI, traps: [[0.6, "That has $k(1-k)$ in it, from the buck formula. Here $L$ sees all of $V_s$, so it is only $k$."], [3.2, "You left out $k$."]], hint: "The bottom, $fL$, is $25\\times10^{3} \\times 150\\times10^{-6} = 3.75$." }],
      steps: [r`\begin{aligned} \Delta I &= \frac{V_s k}{fL} = \frac{12 \times 0.25}{25\times10^{3} \times 150\times10^{-6}} \\[4pt] &= \frac{3}{3.75} = 0.8\u{A} \end{aligned}`] },
    { id: "iv", label: "(iv)", title: r`Peak transistor current $I_p$`, uses: r`I_p = \frac{I_s}{k} + \frac{\Delta I}{2}`, fig: ["boost", { mode: 1 }],
      fields: [
        { tex: "I_s", dim: "amp", answer: bb.Is, traps: [[1.25 * 0.25, "That is $kI_a$, for the buck. Divide by $1-k$ as well."], [bb.IL, "That is $I_s/k$, the next step. The average over the whole period is smaller."]], hint: "$I_s = I_a k/(1-k)$" },
        { tex: "I_p", dim: "amp", answer: bb.Ip, tol: 0.015, traps: [[bb.Is + 0.4, "You added the ripple to $I_s$. Divide $I_s$ by $k$ first."], [bb.IL + 0.8, "You added all of $\\Delta I$. Only half of it sits above the average."], [1.65, "You started from $I_a$. The transistor carries the inductor current, $I_s/k$."], [bb.IL, "That is the average while $Q_1$ is on. Add half the ripple."]], hint: "Take $I_s/k$, then add $\\Delta I/2 = 0.4\\u{A}$." }],
      steps: [r`\begin{aligned} I_s &= \frac{I_a k}{1-k} = \frac{1.25 \times 0.25}{0.75} = 0.4167\u{A} \end{aligned}`, r`\begin{aligned} I_p &= \frac{I_s}{k} + \frac{\Delta I}{2} = \frac{0.4167}{0.25} + \frac{0.8}{2} \\[4pt] &= 1.667 + 0.4 = 2.067\u{A} \end{aligned}`] },
    { id: "v", label: "(v)", title: r`Critical values $L_c$ and $C_c$`, uses: r`L_c = \frac{(1-k)R}{2f}, \quad C_c = \frac{k}{2fR}`, fig: ["boost", { mode: 2 }],
      fields: [
        { tex: "R", dim: "ohm", answer: bb.R, anySign: true, traps: [[9.6, "That is $V_s/I_a$. The load sees $V_a$, so use 4 V."]], hint: "$R = -V_a/I_a$, with the answer of part (i)." },
        { tex: "L_c", dim: "henry", answer: bb.Lc, traps: [[bb.LcExact, "That is $(1-k)^2R/2f$, the exact boundary, and your reasoning is good. The course formula has $(1-k)$ once, and the marking most likely follows it."], [96e-6, "You left out the 2 below the line."]], hint: "$L_c = (1-k)R/2f$" },
        { tex: "C_c", dim: "farad", answer: bb.Cc, traps: [[bb.Cc * 2, "You left out the 2 below the line."], [bb.Cc * 3, "That uses $1-k$ on top. For the buck-boost $C_c$ has $k$."]], hint: "$C_c = k/2fR$" }],
      steps: [r`R = \frac{-V_a}{I_a} = \frac{4}{1.25} = 3.2\,\Omega`, r`\begin{aligned} L_c &= \frac{(1-k)R}{2f} = \frac{0.75 \times 3.2}{2 \times 25\times10^{3}} \\[4pt] &= 48\times10^{-6}\u{H} = 48\uH \end{aligned}`, r`\begin{aligned} C_c &= \frac{k}{2fR} = \frac{0.25}{2 \times 25\times10^{3} \times 3.2} \\[4pt] &= 1.56\times10^{-6}\u{F} = 1.56\uF \end{aligned}`],
      after: ["Check: the real $L = 150\\uH$ and $C = 220\\uF$ are both above critical, so the current is continuous and the formulas above hold.", "The course formula for $L_c$ takes the average inductor current as $I_a$. It is really $I_a/(1-k)$, which gives $(1-k)^2R/2f = 36\\uH$. Write $48\\uH$ unless your lecturer derived it with the square."] },
  ],
};

/* -------------------------------------------------------- buck problem */

const bk = buck(BUCK);
const buckProblem = {
  id: "buck-problem", code: "Buck", topic: "regulators", title: "Buck regulator problem", marks: "6 marks",
  sheet: "A buck regulator has the values below. Determine: (i) the duty cycle $k$, (ii) the filter inductance $L$, (iii) the filter capacitance $C$, (iv) the critical values $L_c$ and $C_c$.",
  given: [r`V_s = 12\u{V}`, r`V_a = 5\u{V}`, r`R = 500\,\Omega`, r`\Delta V_c = 20\u{mV}`, r`f_s = 25\u{kHz}`, r`\Delta I = 0.8\u{A}`],
  quirks: ["The numbers don't quite fit each other. $I_a = V_a/R = 10\\u{mA}$, but half the ripple is $400\\u{mA}$, so the real current would reach zero. You can see it in part (iv) too: $L$ comes out below $L_c$. The sheet still wants the continuous-current formulas."],
  defs: ["d-crit"],
  recall: ["bk-va", "bk-l", "bk-c", "bk-lc", "bk-cc"],
  learn: [
    { title: "The order that works", fig: ["buck", { mode: 1, k: 5 / 12 }],
      body: ["This is a design problem: the ripples are given and the parts are asked. Go $k$, then $L$ from $\\Delta I$, then $C$ from $\\Delta V_c$.", "The same two ripple formulas as in Q1.C, turned around."], tex: [r`k = \frac{V_a}{V_s}`, r`L = \frac{V_a(V_s - V_a)}{\Delta I\, f\, V_s}, \qquad C = \frac{\Delta I}{8f\,\Delta V_c}`] },
    { title: "Critical inductance", fig: ["buck", { mode: 2, k: 5 / 12 }],
      body: ["Let the ripple grow until the bottom of the triangle touches zero. Then $\\Delta I$ is exactly twice the average, $2I_a$.", "Put $I_a = kV_s/R$ in and solve for the inductance."], tex: [r`\begin{aligned} \frac{V_s k(1-k)}{fL_c} &= 2I_a = \frac{2kV_s}{R} \\[4pt] L_c &= \frac{(1-k)R}{2f} \end{aligned}`] },
    { title: "Critical capacitance", fig: ["buck", { mode: 2, k: 5 / 12 }],
      body: ["The same idea for the voltage: the ripple grows until $\\Delta V_c = 2V_a$.", "The $L$ in this formula is the filter $L$ from part (ii), not $L_c$."], tex: [r`\begin{aligned} \frac{V_s k(1-k)}{8LC_cf^2} &= 2V_a = 2kV_s \\[4pt] C_c &= \frac{1-k}{16Lf^2} \end{aligned}`] },
  ],
  verify: [
    { id: "i", label: "(i)", title: "Duty cycle $k$", uses: r`k = \frac{V_a}{V_s}`, fig: ["buck", { mode: 1, k: 5 / 12 }],
      fields: [{ tex: "k", dim: "ratio", answer: bk.k, traps: [[2.4, "Upside down. $k$ can't be above 1."], [5 / 17, "That is the buck-boost relation. For a buck, $V_a = kV_s$."], [7 / 12, "That is $1-k$."]], hint: "$V_a = kV_s$" }],
      steps: [r`k = \frac{V_a}{V_s} = \frac{5}{12} = 0.4167 = 41.67\,\%`] },
    { id: "ii", label: "(ii)", title: "Filter inductance $L$", uses: r`L = \frac{V_a(V_s - V_a)}{\Delta I\, f\, V_s}`, fig: ["buck", { mode: 2, k: 5 / 12 }],
      convert: [r`25\u{kHz} = 25\times10^{3}\u{Hz}`],
      fields: [{ tex: "L", dim: "henry", answer: bk.L, traps: [[250e-6, "You left out $V_s - V_a = 7\\u{V}$ and the division by $V_s$."], [bk.L * 12, "Divide by $V_s$ as well."]], hint: "The top is $5 \\times 7 = 35$. The bottom is $0.8 \\times 25\\times10^{3} \\times 12 = 240\\times10^{3}$." }],
      steps: [r`\begin{aligned} L &= \frac{V_a(V_s-V_a)}{\Delta I\,f\,V_s} = \frac{5(12-5)}{0.8 \times 25\times10^{3} \times 12} \\[4pt] &= 145.83\times10^{-6}\u{H} = 145.83\uH \end{aligned}`] },
    { id: "iii", label: "(iii)", title: "Filter capacitance $C$", uses: r`C = \frac{\Delta I}{8f\,\Delta V_c}`, fig: ["buck", { mode: 1, k: 5 / 12 }],
      convert: [r`20\u{mV} = 20\times10^{-3}\u{V}`],
      fields: [{ tex: "C", dim: "farad", answer: bk.C, traps: [[bk.C * 8, "You left out the 8. It comes from the area of the capacitor current triangle."]], hint: "The bottom is $8 \\times 25\\times10^{3} \\times 20\\times10^{-3} = 4000$." }],
      steps: [r`\begin{aligned} C &= \frac{\Delta I}{8f\,\Delta V_c} = \frac{0.8}{8 \times 25\times10^{3} \times 20\times10^{-3}} \\[4pt] &= 200\times10^{-6}\u{F} = 200\uF \end{aligned}`] },
    { id: "iv", label: "(iv)", title: "Critical values $L_c$ and $C_c$", uses: r`L_c = \frac{(1-k)R}{2f}, \quad C_c = \frac{1-k}{16Lf^2}`, fig: ["buck", { mode: 2, k: 5 / 12 }],
      fields: [
        { tex: "L_c", dim: "henry", answer: bk.Lc, traps: [[bk.Lc * 2, "You left out the 2 below the line."], [bk.k * 500 / 50e3, "That uses $k$ on top. It is $1-k = 0.5833$."]], hint: "$1-k = 0.5833$ and $2f = 50\\times10^{3}$." },
        { tex: "C_c", dim: "farad", answer: bk.Cc, traps: [[bk.Cc * bk.L / bk.Lc, "You used $L_c$ inside $C_c$. It is the filter $L = 145.83\\uH$."], [bk.Cc * 25e3, "Square the frequency."], [bk.Cc * bk.k / (1 - bk.k), "That uses $k$ on top. It is $1-k$."]], hint: "Use $L = 145.83\\uH$ and square the frequency: $f^2 = 6.25\\times10^{8}$." }],
      steps: [r`\begin{aligned} L_c &= \frac{(1-k)R}{2f} = \frac{0.5833 \times 500}{2 \times 25\times10^{3}} \\[4pt] &= 5.83\times10^{-3}\u{H} = 5.83\u{mH} \end{aligned}`, r`\begin{aligned} C_c &= \frac{1-k}{16Lf^2} = \frac{0.5833}{16 \times 145.83\times10^{-6} \times (25\times10^{3})^2} \\[4pt] &= 0.4\times10^{-6}\u{F} = 0.4\uF \end{aligned}`],
      after: ["$L = 145.83\\uH$ is far below $L_c = 5.83\\u{mH}$, so this regulator would really run with discontinuous current. If there is time, one line saying so shows you understand $L_c$."] },
  ],
};

/* ------------------------------------------------------ RLC bridge x 2 */

const rlc = (R) => {
  const x = inverter(R);
  const twenty = R === 20;
  const [h1, h3, h5, h7, h9] = x.n;
  const HF = twenty ? r`\mathrm{HF}` : r`\mathrm{THF}`;
  const lead = num(x.lead, 4);
  const signed = (a) => (a < 0 ? `+ ${num(-a, 4)}` : `- ${num(a, 4)}`);
  const term = (h) => r`${num(h.I)}\sin(${h.h === 1 ? "" : h.h}\omega t ${signed(h.angle)}^\circ)`;
  const label = (i) => `(${["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"][i - 1]})`;
  const fig = (at, more = {}) => ["rlc", { R, at, ...more }];
  return {
    id: `rlc-${R}`, code: `R = ${R} Ω`, topic: "inverters", title: `Bridge inverter with an RLC load, $R = ${R}\\,\\Omega$`, marks: twenty ? "20 marks" : "15 marks",
    sheet: `A single-phase bridge inverter feeds a series RLC load. Determine: (i) the load current $i_o(t)$ as a Fourier series, (ii) the fundamental rms load current $I_{01}$, (iii) the harmonic factor, (iv) the load power $P_o$, (v) the average supply current $I_s$, (vi) the rms and peak transistor currents, (vii) the fundamental current waveform with the conduction intervals of $Q$ and $D$, (viii) the transistor conduction time, (ix) the diode conduction time${twenty ? "" : ", (x) the effective load angle $\\theta$"}.`,
    given: [r`R = ${R}\,\Omega`, r`L = 31.5\u{mH}`, r`C = 112\uF`, r`f_0 = 60\u{Hz}`, r`V_s = 220\u{V}`],
    quirks: twenty
      ? ["This sheet writes $\\mathrm{HF}$. It asks for the total: all harmonics against the fundamental, also called THD. The factor of one harmonic would be $\\mathrm{HF}_3 = I_{m3}/I_{m1}$."]
      : ["This sheet prints $\\mathrm{THF}$ where the 20-mark sheet has $\\mathrm{HF}$. Both mean the total: all harmonics against the fundamental, also called THD. Write the formula next to the symbol and the marker can't misread it."],
    defs: ["d-dir", "d-lead"],
    recall: ["br-series", "rl-x", "rl-z", "rl-th", "rl-io", "rl-i1", "rl-hf", "rl-im", "rl-po", "rl-is", "rl-iq", "rl-tq", "rl-td"],
    learn: [
      { title: "One square wave, many sine waves", fig: fig("Q1Q2", { total: true }),
        body: ["The bridge puts a square wave on the load. Its Fourier series is a sum of sines, and each one drives its own current through its own impedance.", "Work out each current alone, then add them. Switch the current between fundamental and total to see how little the harmonics change."],
        tex: [r`v_o(t) = \sum_{n=1,3,5,\ldots}^{\infty} \frac{4V_s}{n\pi}\sin n\omega t`, r`|Z_n| = \sqrt{R^2 + \left( n\omega L - \frac{1}{n\omega C} \right)^2}`] },
      { title: "At 60 Hz this load is capacitive", fig: fig("Q1Q2"),
        body: [`$X_L = ${num(x.XL, 4)}\\,\\Omega$ but $X_C = ${num(x.XC, 4)}\\,\\Omega$. The capacitor wins, so the fundamental current **leads** the voltage by $${lead}^\\circ$.`, "From the 3rd harmonic on, the inductor wins and those currents lag. Watch the sign of each angle."],
        tex: [r`\theta_1 = \tan^{-1}\frac{${num(x.XL, 4)} - ${num(x.XC, 4)}}{${R}} = ${num(x.theta, 4)}^\circ`] },
      { title: "Transistors first, then diodes", fig: fig("D1D2"),
        body: [`$Q_1$ and $Q_2$ carry the current until it crosses zero at $180^\\circ - ${lead}^\\circ = ${num(x.onDeg, 4)}^\\circ$. The voltage is still $+V_s$ but the current is now negative, so it returns to the supply through $D_1$ and $D_2$.`, "The rule: same sign of $v_o$ and $i_o$ means transistors, opposite signs mean diodes."],
        tex: [r`t_Q = \frac{180^\circ - |\theta_1|}{360^\circ}\cdot\frac{1}{f_0}`, r`t_D = \frac{|\theta_1|}{360^\circ}\cdot\frac{1}{f_0}`] },
      { title: "From currents to power", fig: fig("Q3Q4", { total: true }),
        body: ["Only the resistor takes power, so $P_o = I_o^2R$ with the rms of the whole current. The inverter is lossless, so the supply gives the same power at $V_s$.", "Harmonics add as squares. A 3rd harmonic of a fifth of the fundamental adds only a few percent to the power."],
        tex: [r`I_m = \sqrt{I_{m1}^2 + I_{m3}^2 + I_{m5}^2 + \cdots}`, r`P_o = \left(\frac{I_m}{\sqrt{2}}\right)^2 R, \qquad I_s = \frac{P_o}{V_s}`] },
    ],
    verify: [
      { id: "i-a", label: "(i) a", title: "Series, step 1: reactances", uses: r`X_L = \omega L, \quad X_C = \frac{1}{\omega C}, \quad \omega = 2\pi f_0`, fig: fig("Q1Q2"),
        convert: [r`31.5\u{mH} = 31.5\times10^{-3}\u{H}`, r`112\uF = 112\times10^{-6}\u{F}`],
        fields: [
          { tex: "X_L", dim: "ohm", answer: x.XL, traps: [[60 * 31.5e-3, "You used $f_0$ in place of $\\omega$. Multiply by $2\\pi$."]], hint: "$\\omega = 2\\pi \\times 60 = 377\\u{rad/s}$" },
          { tex: "X_C", dim: "ohm", answer: x.XC, traps: [[1 / (60 * 112e-6), "You used $f_0$ in place of $\\omega$. Multiply it by $2\\pi$."], [1 / x.XC, "Upside down. $X_C$ is 1 over $\\omega C$."]], hint: "$X_C = 1/(377 \\times 112\\times10^{-6})$" }],
        steps: [r`\begin{aligned} \omega &= 2\pi \times 60 = 377\u{rad/s} \\ X_L &= 377 \times 31.5\times10^{-3} = ${num(x.XL, 4)}\,\Omega \\ X_C &= \frac{1}{377 \times 112\times10^{-6}} = ${num(x.XC, 4)}\,\Omega \end{aligned}`] },
      { id: "i-b", label: "(i) b", title: "Series, step 2: the fundamental", uses: r`I_{m1} = \frac{4V_s}{\pi|Z_1|}`, fig: fig("Q1Q2"),
        fields: [
          { tex: "|Z_1|", dim: "ohm", answer: x.n[0].Z, traps: [[Math.hypot(R, x.XL + x.XC), "You added the reactances. They subtract: $X_L - X_C$."]], hint: `$|Z_1| = \\sqrt{${R}^2 + (X_L - X_C)^2}$` },
          { tex: r`\theta_1`, dim: "angle", answer: x.theta, tol: 0.03, anySign: true, traps: [[90 - x.lead, "That is the angle from the other side. Put the reactance on top and $R$ below."]], hint: "$\\theta_1 = \\tan^{-1}\\left((X_L - X_C)/R\\right)$. Is your calculator in degrees?" },
          { tex: "I_{m1}", dim: "amp", answer: x.I1, tol: 0.015, traps: [[220 / h1.Z, "You used $V_s$. The fundamental of the square wave has a peak of $4V_s/\\pi = 280.1\\u{V}$."], [x.I01, "That is the rms value. The series needs the peak."]], hint: "The peak voltage of the fundamental is $4 \\times 220/\\pi = 280.1\\u{V}$." }],
        steps: [r`\begin{aligned} |Z_1| &= \sqrt{${R}^2 + (${num(x.XL, 4)} - ${num(x.XC, 4)})^2} = ${num(h1.Z, 4)}\,\Omega \\[4pt] \theta_1 &= \tan^{-1}\frac{${num(h1.X, 4)}}{${R}} = ${num(h1.angle, 4)}^\circ \\[4pt] I_{m1} &= \frac{4 \times 220}{\pi \times ${num(h1.Z, 4)}} = ${num(x.I1, 4)}\u{A} \end{aligned}`],
        after: ["A negative impedance angle puts a **plus** inside the sine: $\\sin(\\omega t - \\theta_1)$ with $\\theta_1 < 0$. The current leads."] },
      { id: "i-c", label: "(i) c", title: "Series, step 3: the harmonics", uses: r`I_{mn} = \frac{4V_s}{n\pi|Z_n|}, \quad |Z_n| = \sqrt{R^2 + \left(nX_L - \frac{X_C}{n}\right)^2}`, fig: fig("Q1Q2", { total: true }),
        fields: [
          { tex: "I_{m3}", dim: "amp", answer: h3.I, traps: [[x.I1 / 3, "You divided $I_{m1}$ by 3. The impedance changes too: work out $|Z_3|$."], [h3.I * 3, "You forgot the 3 below the line. The 3rd harmonic voltage is a third of the first."]], hint: `$|Z_3| = ${num(h3.Z, 4)}\\,\\Omega$ and the voltage is $280.1/3 = 93.4\\u{V}$.` },
          { tex: "I_{m5}", dim: "amp", answer: h5.I, tol: 0.03, traps: [[x.I1 / 5, "You divided $I_{m1}$ by 5. Work out $|Z_5|$."], [h5.I * 5, "You forgot the 5 below the line."]], hint: `$|Z_5| = ${num(h5.Z, 4)}\\,\\Omega$ and the voltage is $280.1/5 = 56\\u{V}$.` }],
        steps: [
          r`\begin{array}{c|cccc} n & 4V_s/n\pi\;(\mathrm{V}) & |Z_n|\;(\Omega) & \theta_n & I_{mn}\;(\mathrm{A}) \\ \hline ${x.n.map((h) => `${h.h} & ${num(h.V, 4)} & ${num(h.Z, 4)} & ${num(h.angle, 4)}^\\circ & ${num(h.I)}`).join(r` \\ `)} \end{array}`,
          r`\begin{aligned} i_o(t) ={}& ${term(h1)} \\ & + ${term(h3)} \\ & + ${term(h5)} \\ & + ${term(h7)} \\ & + ${term(h9)}\u{A} \end{aligned}`],
        after: ["Stopping at the 9th harmonic is enough. What is left changes the later answers by less than 1%."] },
      { id: "ii", label: label(2), title: "Fundamental rms current $I_{01}$", uses: r`I_{01} = \frac{I_{m1}}{\sqrt{2}}`, fig: fig("Q1Q2"),
        fields: [{ tex: "I_{01}", dim: "amp", answer: x.I01, traps: [[x.I1, "That is the peak. Divide by $\\sqrt{2}$."], [x.Io, "That is the rms of the whole current. Use only $I_{m1}$."]], hint: "Divide the peak of the fundamental by $\\sqrt{2}$.", tol: 0.012 }],
        steps: [r`I_{01} = \frac{${num(x.I1, 4)}}{\sqrt{2}} = ${num(x.I01, 4)}\u{A}`] },
      { id: "iii", label: label(3), title: `Harmonic factor, $${HF}$ on this sheet`, uses: r`${HF} = \frac{\sqrt{I_{m3}^2 + I_{m5}^2 + I_{m7}^2 + I_{m9}^2}}{I_{m1}}`, fig: fig("Q1Q2", { total: true }),
        fields: [{ tex: HF, dim: "ratio", answer: x.HF, tol: 0.02, traps: [[x.HF3, "That is the 3rd harmonic alone, $\\mathrm{HF}_3$. The question wants all of them: add the squares of the 5th, 7th and 9th too."], ...(twenty ? [[x.Ih / x.Im, "You divided by the whole current. Divide by the fundamental."]] : []), [(h3.I + h5.I + h7.I + h9.I) / x.I1, "You added the harmonics directly. Add their squares, then take the root."]], hint: `The root of the harmonic squares is $${num(x.Ih)}\\u{A}$. Divide by $I_{m1}$.` }],
        steps: [r`\begin{aligned} ${HF} &= \frac{\sqrt{${[h3, h5, h7, h9].map((h) => `${num(h.I)}^2`).join(" + ")}}}{${num(x.I1, 4)}} \\[4pt] &= \frac{${num(x.Ih)}}{${num(x.I1, 4)}} = ${num(x.HF)} = ${num(x.HF * 100)}\,\% \end{aligned}`] },
      { id: "iv", label: label(4), title: "Load power $P_o$", uses: r`P_o = I_o^2 R, \quad I_o = \frac{I_m}{\sqrt{2}}`, fig: fig("Q3Q4", { total: true }),
        fields: [
          { tex: "I_o", dim: "amp", answer: x.Io, tol: 0.012, traps: [[x.I01, "That is the fundamental alone. Add the harmonics as squares first."], [x.Im, "That is $I_m$. Divide by $\\sqrt{2}$ for the rms."]], hint: `$I_m = ${num(x.Im, 4)}\\u{A}$ with harmonics up to the 9th.` },
          { tex: "P_o", dim: "watt", answer: x.Po, traps: [[x.Po1, "That is the power of the fundamental alone. The harmonics heat $R$ as well."], [x.Po * 2, "You squared the peak. Use the rms current."], [220 * x.Io, "That is $V_s I_o$, volt-amperes. Only $I_o^2R$ is real power."]], hint: `$P_o = ${num(x.Io, 4)}^2 \\times ${R}$` }],
        steps: [r`\begin{aligned} I_m &= \sqrt{${x.n.map((h) => `${num(h.I)}^2`).join(" + ")}} = ${num(x.Im, 4)}\u{A} \\[4pt] I_o &= \frac{${num(x.Im, 4)}}{\sqrt{2}} = ${num(x.Io, 4)}\u{A} \\[4pt] P_o &= ${num(x.Io, 4)}^2 \times ${R} = ${num(x.Po, 4)}\u{W} \end{aligned}`] },
      { id: "v", label: label(5), title: "Average supply current $I_s$", uses: r`I_s = \frac{P_o}{V_s}`, fig: fig("Q1Q2"),
        fields: [{ tex: "I_s", dim: "amp", answer: x.Is, traps: [[x.Po1 / 220, "You used the power of the fundamental. Use the whole $P_o$."], [x.Io, "That is the rms load current. Get the supply current from the power."], [220 / R, "That is $V_s/R$, for a purely resistive load."]], hint: "Power in equals power out: $V_s I_s = P_o$." }],
        steps: [r`I_s = \frac{P_o}{V_s} = \frac{${num(x.Po, 4)}}{220} = ${num(x.Is)}\u{A}`] },
      { id: "vi", label: label(6), title: "Transistor peak and rms currents", uses: r`I_p = I_m, \quad I_{Q(\mathrm{rms})} = \frac{I_p}{2}`, fig: fig("Q1Q2", { total: true }),
        fields: [
          { tex: "I_p", dim: "amp", answer: x.Ip, tol: 0.01, traps: [[x.I1, "That is the peak of the fundamental alone. The course answer includes the harmonics: $I_p = I_m$."], [x.truePeak, "That is the real highest point of the plotted current. The course answer is $I_m$, the root of the squares."]], hint: `$I_m = \\sqrt{2}\\,I_o$, and $I_o = ${num(x.Io, 4)}\\u{A}$.` },
          { tex: r`I_{Q(\mathrm{rms})}`, dim: "amp", answer: x.IQ, tol: 0.012, traps: [[x.Io, "That is the rms of the load. Each transistor works only half of the time, so divide by $\\sqrt{2}$."], [x.Io / 2, "Half of the time means the rms falls by $\\sqrt{2}$, not by 2."]], hint: "$I_{Q(\\mathrm{rms})} = I_o/\\sqrt{2} = I_p/2$" }],
        steps: [r`\begin{aligned} I_p &= I_m = ${num(x.Im, 4)}\u{A} \\[4pt] I_{Q(\mathrm{rms})} &= \frac{I_o}{\sqrt{2}} = \frac{I_p}{2} = ${num(x.IQ)}\u{A} \end{aligned}`],
        after: [`These are design values. $I_m$ treats the current as one sine wave. The plotted current really peaks at about $${num(x.truePeak)}\\u{A}$, because the harmonics don't peak together. Give $${num(x.Im, 4)}\\u{A}$ unless the question says "from the waveform".`] },
      { id: "vii", label: label(7), title: "Fundamental waveform and who conducts", fig: fig("quiz"),
        ask: "Sketch $v_o$ and the fundamental current first. Then say which pair carries the current in each numbered interval.",
        intervals: ["Q1Q2", "D1D2", "Q3Q4", "D3D4"],
        fields: [{ tex: r`\omega t_1`, dim: "angle", answer: x.onDeg, tol: 0.015, traps: [[x.lead, "That is how far the current leads. It crosses zero that much **before** $180^\\circ$."], [180 + x.lead, "That is a lagging current. This one leads, so it crosses zero before $180^\\circ$."]], hint: "The end of interval 1: $180^\\circ - |\\theta_1|$." }],
        steps: [r`i_{o1}(t) = ${num(x.I1, 4)}\sin(\omega t + ${lead}^\circ)\u{A}`, r`\omega t_1 = 180^\circ - ${lead}^\circ = ${num(x.onDeg, 4)}^\circ`],
        after: [`$Q_1, Q_2$ from $0$ to $${num(x.onDeg, 4)}^\\circ$, then $D_1, D_2$ to $180^\\circ$. $Q_3, Q_4$ from $180^\\circ$ to $${num(180 + x.onDeg, 4)}^\\circ$, then $D_3, D_4$ to $360^\\circ$.`, `At $t = 0$ the current is not zero. It starts at $${num(x.I1, 4)}\\sin ${lead}^\\circ = ${num(x.I1 * Math.sin((x.lead * Math.PI) / 180))}\\u{A}$. Show that in the sketch.`] },
      { id: "viii", label: label(8), title: "Transistor conduction time $t_Q$", uses: r`t_Q = \frac{180^\circ - |\theta_1|}{360^\circ}\cdot\frac{1}{f_0}`, fig: fig("Q1Q2"),
        convert: [r`T_0 = \frac{1}{60} = 16.67\u{ms}`, r`1\u{ms} = 1000\us`],
        fields: [{ tex: "t_Q", dim: "second", answer: x.tQ, tol: 0.015, traps: [[x.tQ * 2, "You divided by $180^\\circ$. A full period is $360^\\circ$."], [x.half, "That is the whole half-cycle, $T_0/2$. The diodes take part of it."], [x.tD, "That is the diode time."]], hint: `The transistors conduct for $${num(x.onDeg, 4)}^\\circ$ of $360^\\circ$, and $360^\\circ$ lasts $16.67\\u{ms}$.` }],
        steps: [r`\begin{aligned} t_Q &= \frac{${num(x.onDeg, 4)}^\circ}{360^\circ} \times \frac{1}{60} \\[4pt] &= ${num(x.tQ * 1e3, 4)}\u{ms} = ${num(x.tQ * 1e6, 4)}\us \end{aligned}`] },
      { id: "ix", label: label(9), title: "Diode conduction time $t_D$", uses: r`t_D = \frac{T_0}{2} - t_Q`, fig: fig("D1D2"),
        fields: [{ tex: "t_D", dim: "second", answer: x.tD, tol: 0.025, traps: [[x.tQ, "That is the transistor time."], [x.tD * 2, "You divided by $180^\\circ$. A full period is $360^\\circ$."], [1 / 60 - x.tQ, "Subtract from half a period, $8.33\\u{ms}$, not from the whole one."]], hint: `The diodes conduct for $${lead}^\\circ$.` }],
        steps: [r`\begin{aligned} t_D &= \frac{${lead}^\circ}{360^\circ} \times \frac{1}{60} = ${num(x.tD * 1e3, 4)}\u{ms} \\[4pt] t_Q + t_D &= ${num(x.tQ * 1e3, 4)} + ${num(x.tD * 1e3, 4)} = 8.333\u{ms} = \frac{T_0}{2} \end{aligned}`],
        after: ["The two times must add up to half a period. Always write that check."] },
      ...(twenty ? [] : [{ id: "x", label: label(10), title: r`Effective load angle $\theta$`, uses: r`\theta = \tan^{-1}\frac{X_L - X_C}{R}`, fig: fig("D1D2"),
        fields: [{ tex: r`\theta`, dim: "angle", answer: x.theta, tol: 0.02, anySign: true, traps: [[90 - x.lead, "Put the reactance on top and $R$ below."], [x.onDeg, "That is where the current crosses zero, $180^\\circ - |\\theta|$."]], hint: "The effective angle is that of the fundamental, the one you found in part (i)." }],
        steps: [r`\theta = \tan^{-1}\frac{${num(x.XL, 4)} - ${num(x.XC, 4)}}{${R}} = ${num(x.theta, 4)}^\circ`],
        after: [`Read here as the angle of the fundamental, which sets the conduction times. Write "$${lead}^\\circ$ leading" so the sign is clear.`] }]),
    ],
  };
};

export const QUESTIONS = [chopper, bridge, buckTheory, boost, buckProblem, rlc(20), rlc(10)];
