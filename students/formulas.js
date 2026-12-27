// Every formula and definition Peter has to know for the seven questions. ⟦ ⟧ marks what recall mode hides.
// Each is used by the question pages and by the recall deck, and is learned once for both.

const r = String.raw;

export const FORMULAS = {
  /* Q1.A */
  "ac-k": { name: "Duty cycle of on-off control", tex: r`k = \frac{⟦n⟧}{⟦n + m⟧}`, say: "$n$ cycles on, $m$ cycles off. $k$ has no unit." },
  "ac-onoff-int": { name: "On-off control: where the rms output starts from", tex: r`V_o = \left[ \frac{n}{⟦2\pi (n+m)⟧} \int_{0}^{⟦2\pi⟧} ⟦2 V_s^2 \sin^2 \omega t⟧ \, d(\omega t) \right]^{1/2}`, say: "Square, average over the whole $n+m$ cycles, take the root." },
  "ac-onoff-vo": { name: "On-off control: rms output voltage", tex: r`V_o = V_s \sqrt{⟦\frac{n}{n+m}⟧} = V_s ⟦\sqrt{k}⟧`, say: "The root is there because power, not voltage, is shared out over the cycles." },
  "ac-onoff-pf": { name: "On-off control: input power factor", tex: r`\mathrm{PF} = \frac{P_o}{V_s I_s} = ⟦\sqrt{k}⟧`, say: "Same factor as $V_o / V_s$. It is poor when $k$ is small." },
  "ac-ph-int": { name: "Full-wave phase control: where the rms output starts from", tex: r`V_o = \left[ \frac{2}{⟦2\pi⟧} \int_{⟦\alpha⟧}^{⟦\pi⟧} 2 V_s^2 \sin^2 \omega t \, d(\omega t) \right]^{1/2}`, say: "The 2 in front counts both half-cycles." },
  "ac-ph-vo": { name: "Full-wave phase control: rms output voltage", tex: r`V_o = V_s \left[ \frac{1}{⟦\pi⟧} \left( ⟦\pi - \alpha⟧ + ⟦\frac{\sin 2\alpha}{2}⟧ \right) \right]^{1/2}`, say: "Check it: $\\alpha = 0$ gives $V_s$ and $\\alpha = \\pi$ gives 0. Use radians." },
  "ac-half-vo": { name: "Half-wave phase control: rms output voltage", tex: r`V_o = V_s \left[ \frac{1}{⟦2\pi⟧} \left( ⟦2\pi - \alpha⟧ + \frac{\sin 2\alpha}{2} \right) \right]^{1/2}`, say: "The diode half-cycle is never cut, so $V_o$ can't go below $V_s/\\sqrt{2}$." },
  "ac-half-dc": { name: "Half-wave phase control: average output voltage", tex: r`V_{dc} = \frac{\sqrt{2}\, V_s}{⟦2\pi⟧} \left( ⟦\cos\alpha - 1⟧ \right)`, say: "Negative, because only the positive half-cycle is cut. This DC part is why full-wave control is preferred." },

  /* Q1.B */
  "br-rms": { name: "Bridge inverter: rms output voltage", tex: r`V_o = \left[ \frac{2}{T_0} \int_{0}^{⟦T_0/2⟧} V_s^2 \, dt \right]^{1/2} = ⟦V_s⟧`, say: "A square wave of $\\pm V_s$ has an rms value of $V_s$." },
  "br-series": { name: "Bridge inverter: Fourier series of the output voltage", tex: r`v_o(t) = \sum_{n = ⟦1, 3, 5, \ldots⟧}^{\infty} \frac{⟦4 V_s⟧}{⟦n\pi⟧} \sin n\omega t`, say: "Odd harmonics only, no cosine terms, no DC." },
  "br-v1": { name: "Bridge inverter: rms of the fundamental voltage", tex: r`V_{o1} = \frac{⟦4 V_s⟧}{⟦\sqrt{2}\,\pi⟧} = ⟦0.90⟧ \, V_s`, say: "$4V_s/\\pi$ is the peak. Divide by $\\sqrt{2}$ for the rms." },
  "br-io": { name: "Bridge inverter, resistive load: output current", tex: r`i_o(t) = \frac{⟦v_o(t)⟧}{R}, \qquad I_{o,\mathrm{peak}} = ⟦\frac{V_s}{R}⟧`, say: "Same shape as the voltage and in phase with it, so the diodes carry nothing." },
  "br-po": { name: "Bridge inverter, resistive load: output power", tex: r`P_o = ⟦\frac{V_s^2}{R}⟧`, say: "Four times the half bridge from the same supply." },

  /* Buck */
  "bk-m1": { name: "Buck, Mode 1 (Q1 on): inductor voltage", tex: r`⟦V_s - V_a⟧ = L \frac{I_2 - I_1}{t_1} = L \frac{\Delta I}{⟦t_1⟧}`, say: "Current climbs from $I_1$ to $I_2$ during $t_1 = kT$." },
  "bk-m2": { name: "Buck, Mode 2 (Q1 off): inductor voltage", tex: r`⟦-V_a⟧ = -L \frac{\Delta I}{⟦t_2⟧}`, say: "Current falls through $D_m$ during $t_2 = (1-k)T$." },
  "bk-va": { name: "Buck: average output voltage", tex: r`V_a = V_s \frac{t_1}{T} = ⟦k V_s⟧`, say: "From making $\\Delta I$ equal in both modes. $V_a$ is never above $V_s$." },
  "bk-is": { name: "Buck: average input current", tex: r`I_s = ⟦k I_a⟧`, say: "From $V_s I_s = V_a I_a$ in a lossless circuit." },
  "bk-di": { name: "Buck: inductor ripple current", tex: r`\Delta I = \frac{V_a (⟦V_s - V_a⟧)}{⟦f L V_s⟧} = \frac{V_s \, ⟦k(1-k)⟧}{fL}`, say: "Largest at $k = 0.5$. In A." },
  "bk-dv": { name: "Buck: capacitor ripple voltage", tex: r`\Delta V_c = \frac{⟦\Delta I⟧}{⟦8 f C⟧} = \frac{V_s k (1-k)}{⟦8 L C f^2⟧}`, say: "The 8 comes from the triangle of capacitor current: half base $T/2$, height $\\Delta I/2$." },
  "bk-l": { name: "Buck: filter inductor for a given ripple", tex: r`L = \frac{⟦V_a (V_s - V_a)⟧}{⟦\Delta I \, f \, V_s⟧}`, say: "The $\\Delta I$ formula turned around. In H, usually µH." },
  "bk-c": { name: "Buck: filter capacitor for a given ripple", tex: r`C = \frac{⟦\Delta I⟧}{⟦8 f \, \Delta V_c⟧}`, say: "The $\\Delta V_c$ formula turned around. In F, usually µF." },
  "bk-lc": { name: "Buck: critical inductance", tex: r`L_c = \frac{⟦(1-k) R⟧}{⟦2 f⟧}`, say: "From $\\Delta I = 2 I_a$: the current just touches zero." },
  "bk-cc": { name: "Buck: critical capacitance", tex: r`C_c = \frac{⟦1-k⟧}{⟦16 L f^2⟧}`, say: "From $\\Delta V_c = 2 V_a$: the voltage just touches zero. $L$ here is the filter $L$." },

  /* Buck-boost */
  "bb-va": { name: "Buck-boost: average output voltage", tex: r`V_a = ⟦-⟧ \frac{⟦V_s k⟧}{⟦1-k⟧}`, say: "Negative: the output is upside down. Below $V_s$ for $k < 0.5$, above it for $k > 0.5$." },
  "bb-is": { name: "Buck-boost: average input current", tex: r`I_s = \frac{⟦I_a k⟧}{⟦1-k⟧}`, say: "From $V_s I_s = -V_a I_a$." },
  "bb-dv": { name: "Buck-boost: capacitor ripple voltage", tex: r`\Delta V_c = \frac{⟦I_a k⟧}{⟦f C⟧}`, say: "For the whole of $t_1 = kT$ the capacitor feeds the load alone." },
  "bb-di": { name: "Buck-boost: inductor ripple current", tex: r`\Delta I = \frac{⟦V_s k⟧}{⟦f L⟧}`, say: "Mode 1 puts all of $V_s$ across $L$, for $kT$." },
  "bb-ip": { name: "Buck-boost: peak transistor current", tex: r`I_p = \frac{⟦I_s⟧}{⟦k⟧} + \frac{⟦\Delta I⟧}{2}`, say: "$I_s / k$ is the average current while $Q_1$ is on. Half the ripple sits on top of it." },
  "bb-lc": { name: "Buck-boost: critical inductance", tex: r`L_c = \frac{⟦(1-k) R⟧}{⟦2 f⟧}`, say: "The course formula, with $R = -V_a / I_a$." },
  "bb-cc": { name: "Buck-boost: critical capacitance", tex: r`C_c = \frac{⟦k⟧}{⟦2 f R⟧}`, say: "From $\\Delta V_c = 2 V_a$ with $I_a = V_a / R$." },

  /* RLC bridge */
  "rl-x": { name: "Reactances at the nth harmonic", tex: r`X_{Ln} = ⟦n \omega L⟧, \qquad X_{Cn} = \frac{⟦1⟧}{⟦n \omega C⟧}`, say: "$X_L$ grows with $n$ and $X_C$ shrinks. $\\omega = 2\\pi f_0$." },
  "rl-z": { name: "Load impedance at the nth harmonic", tex: r`|Z_n| = \sqrt{⟦R^2⟧ + \left( ⟦n\omega L - \frac{1}{n\omega C}⟧ \right)^2}`, say: "In Ω." },
  "rl-th": { name: "Load angle at the nth harmonic", tex: r`\theta_n = \tan^{-1} \frac{⟦n\omega L - 1/(n\omega C)⟧}{⟦R⟧}`, say: "Negative means the current leads, as it does here for $n = 1$." },
  "rl-io": { name: "Fourier series of the load current", tex: r`i_o(t) = \sum_{n = 1,3,5,\ldots}^{\infty} \frac{⟦4 V_s⟧}{⟦n\pi \, |Z_n|⟧} \sin ( n\omega t ⟦- \theta_n⟧ )`, say: "Divide each voltage harmonic by its own impedance, then shift it by its own angle." },
  "rl-i1": { name: "Fundamental rms load current", tex: r`I_{01} = \frac{⟦I_{m1}⟧}{⟦\sqrt{2}⟧}`, say: "$I_{m1}$ is the peak of the first term of $i_o(t)$." },
  "rl-hf": { name: "Harmonic factor of the load current (total)", tex: r`\mathrm{HF} = \frac{\sqrt{⟦I_{m3}^2 + I_{m5}^2 + \cdots⟧}}{⟦I_{m1}⟧} = \frac{\sqrt{I_m^2 - I_{m1}^2}}{I_{m1}}`, say: "Peak over peak or rms over rms, the ratio is the same. No unit." },
  "rl-im": { name: "Rms load current with harmonics", tex: r`I_o = \frac{⟦I_m⟧}{\sqrt{2}}, \qquad I_m = ⟦\sqrt{I_{m1}^2 + I_{m3}^2 + I_{m5}^2 + \cdots}⟧`, say: "Harmonics add as squares, never directly." },
  "rl-po": { name: "Load power of the RLC bridge", tex: r`P_o = ⟦I_o^2⟧ R`, say: "Only $R$ takes power. Use the full rms current." },
  "rl-is": { name: "Average DC supply current", tex: r`I_s = \frac{⟦P_o⟧}{⟦V_s⟧}`, say: "Lossless inverter: what goes in comes out." },
  "rl-iq": { name: "Transistor peak and rms currents", tex: r`I_p = ⟦I_m⟧, \qquad I_{Q(\mathrm{rms})} = \frac{I_o}{⟦\sqrt{2}⟧} = \frac{I_p}{⟦2⟧}`, say: "Each transistor pair handles one half-cycle in two." },
  "rl-tq": { name: "Transistor conduction time (leading load)", tex: r`t_Q = \frac{⟦180^\circ - |\theta_1|⟧}{⟦360^\circ⟧} \cdot \frac{1}{f_0}`, say: "From the gate signal until the fundamental current crosses zero." },
  "rl-td": { name: "Diode conduction time (leading load)", tex: r`t_D = \frac{⟦|\theta_1|⟧}{360^\circ} \cdot \frac{1}{f_0} = ⟦\frac{T_0}{2} - t_Q⟧`, say: "The rest of the half-cycle." },
};

export const DEFINITIONS = {
  "d-onoff": ["What is integral cycle (on-off) control?", "Thyristors connect the load to the AC supply for $n$ whole cycles, then disconnect it for $m$ whole cycles."],
  "d-onoff-use": ["Where does on-off control suit, and why?", "Heating and motor speed control: loads with a long thermal or mechanical time constant don't notice the gaps."],
  "d-zero": ["Why does on-off control make few high-order harmonics?", "It switches at zero voltage and zero current, so no half-cycle is chopped."],
  "d-phase": ["What is phase delay angle control?", "Each half-cycle is blocked until the delay angle $\\alpha$, then a thyristor connects the load until the current reaches zero."],
  "d-alpha": ["What is the delay angle $\\alpha$ measured from?", "The zero crossing of the supply voltage. Its range with a resistive load is $0$ to $\\pi$."],
  "d-bridge": ["Which transistors give $+V_s$ and which give $-V_s$ in the single-phase bridge?", "$Q_1$ and $Q_2$ together give $+V_s$. $Q_3$ and $Q_4$ together give $-V_s$."],
  "d-shoot": ["Which pair must never be on together in a bridge inverter?", "Two on the same leg: $Q_1$ with $Q_4$, or $Q_3$ with $Q_2$. They short the supply."],
  "d-buck1": ["Buck, Mode 1: who conducts and what does $i_L$ do?", "$Q_1$ is on and $D_m$ blocks. Current flows $V_s$, $Q_1$, $L$, load, and climbs from $I_1$ to $I_2$."],
  "d-buck2": ["Buck, Mode 2: who conducts and what does $i_L$ do?", "$Q_1$ is off and $D_m$ freewheels. $L$ feeds the load and the current falls from $I_2$ to $I_1$."],
  "d-bb1": ["Buck-boost, Mode 1: where does the load get its current?", "From the capacitor alone. $Q_1$ is on, $V_s$ charges $L$, and $D_m$ blocks."],
  "d-bb2": ["Buck-boost, Mode 2: what happens to the energy in $L$?", "$D_m$ conducts and $L$ gives its energy to $C$ and the load, with the output upside down."],
  "d-crit": ["What do the critical values $L_c$ and $C_c$ mean?", "The smallest $L$ that keeps the inductor current from reaching zero, and the smallest $C$ that keeps the output voltage from reaching zero."],
  "d-dir": ["When does a feedback diode conduct in the bridge inverter?", "When $v_o$ and $i_o$ have opposite signs. The load then returns energy to the supply."],
  "d-lead": ["Leading load: which conducts first in the half-cycle, transistor or diode?", "The transistor. The current crosses zero early and the diode takes the end of the half-cycle. With a lagging load it is the other way round."],
};
