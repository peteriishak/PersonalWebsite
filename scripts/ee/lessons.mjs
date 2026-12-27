// The text of the five built lessons. $...$ is TeX, **...** is bold. In TeX, \cv is voltage, \ci current, \cp power, \cq charge.
//
// parts:   title, text (paragraphs), fig (a figure in assets/ee/figs/<slug>.js), goals (what to try in the figure)
// problem: solved step by step, next to the figure called "problem"
// quiz:    { ask, options: [[text, why]], right } or { ask, answer, unit, slips: [[value, why]], why }

const r = String.raw;

export const CONTENT = {
  "charge-and-current": {
    lede: "Current is charge on the move. Count the charge that passes a point each second and you have it.",
    minutes: 12,
    pages: "6\u20139",
    parts: [
      { title: "Charge comes in fixed steps", fig: "balance",
        text: [r`A proton carries the charge $+e$ and an electron $-e$, where $e = 1.602\times10^{-19}$ coulombs (C). Most things hold as many of one as of the other, so they are neutral.`, r`To charge something you add or remove electrons. The protons stay where they are.`],
        goals: [r`Give the body a charge of $-4.806\times10^{-19}\,\mathrm{C}$.`] },
      { title: "Current is charge per second", fig: "gate",
        text: [r`Put a gate across a wire and count the charge that crosses it. One ampere (A) is one coulomb per second.`, r`The current points the way **positive** charge would move. In a metal it is the electrons that move, and they go the other way.`],
        goals: [r`Collect exactly 2 C every second.`, r`Make the charge on the meter go down.`] },
      { title: "Current is the slope of the charge", fig: "slope",
        text: [r`When the flow is not steady, look at one moment. The current there is the slope of the charge graph: $\ci{i} = \dfrac{d\cq{q}}{dt}$.`, r`Drag the point. The blue tangent on the left has the slope that is plotted on the right.`],
        goals: [r`On the alternating curve, find a moment when the current is zero.`] },
      { title: "Charge is the area under the current", fig: "area",
        text: [r`Going back is the opposite step. Add up the current over time and you get the charge that passed: $\cq{Q} = \displaystyle\int_{t_1}^{t_2} \ci{i}\,dt$.`, r`Drag the two edges to choose the time.`],
        goals: [r`Choose at least one second in which the charge in and the charge out cancel.`] },
    ],
    problem: { title: "Read the current off a charge graph", ask: r`The graph shows the charge that has entered a terminal. Find the current in each of the three stretches.`,
      steps: [
        [r`**0 to 2 ms.** The charge climbs in a straight line, so the slope is the same all the way.`, r`\ci{i} = \frac{\Delta \cq{q}}{\Delta t} = \frac{80\,\mathrm{\mu C}}{2\,\mathrm{ms}} = \ci{40\,\mathrm{mA}}`],
        [r`**2 to 4 ms.** The graph is flat. There is charge, but none of it is moving.`, r`\ci{i} = \ci{0}`],
        [r`**4 to 7 ms.** The slope is negative, so the charge is leaving through the terminal.`, r`\ci{i} = \frac{20 - 80}{7 - 4}\,\frac{\mathrm{\mu C}}{\mathrm{ms}} = \ci{-20\,\mathrm{mA}}`],
        [r`**Check.** The areas under the current have to give back the 20 µC that is left at the end.`, r`\cq{Q} = (40)(2) + 0 + (-20)(3) = \cq{20\,\mathrm{\mu C}}`],
      ] },
    quiz: [
      { ask: r`A battery delivers a steady 1.5 A for 2 minutes. How much charge leaves it?`, answer: 180, unit: "C", why: r`$\cq{Q} = \ci{I}t = (1.5\,\mathrm{A})(120\,\mathrm{s}) = \cq{180\,\mathrm{C}}$.`, slips: [[3, "You multiplied by minutes. An ampere is a coulomb per second, so turn 2 minutes into 120 s first."], [0.0125, "You divided. Current is charge divided by time, so charge is current times time."]] },
      { ask: r`The electrons in a wire drift to the left. Which way does the current point?`, options: [["To the left", "That's the direction of the electrons. They are negative, and the current points the way positive charge would move."], ["To the right", "Right. Negative charge moving left counts the same as positive charge moving right."], ["Both ways at once", "A current has one direction at each moment. Think about which charge the convention follows."]], right: 1 },
      { ask: r`The charge entering a terminal is $\cq{q} = 5t^2 + 2t$ mC, with $t$ in seconds. What is the current at $t = 2$ s?`, answer: 22, unit: "mA", why: r`$\ci{i} = d\cq{q}/dt = 10t + 2$, which is $\ci{22\,\mathrm{mA}}$ at $t = 2$ s.`, slips: [[24, "24 mC is the charge at that moment. The current is how fast it changes, so take the derivative first."], [12, "That's the average current since the start. The question asks for the slope at 2 s."], [20, "You're close. The derivative of 2t is 2, not 0."]] },
    ],
    sums: [[r`\ci{i} = \dfrac{d\cq{q}}{dt}`, "Current is the slope of the charge"], [r`\cq{Q} = \displaystyle\int_{t_1}^{t_2}\ci{i}\,dt`, "Charge is the area under the current"], [r`1\,\mathrm{A} = 1\,\mathrm{C/s}`, "One ampere is one coulomb per second"]],
  },

  "voltage-and-power": {
    lede: "Voltage is the energy each coulomb carries. Power is how fast that energy is handed over.",
    minutes: 12,
    pages: "9\u201316",
    parts: [
      { title: "Voltage is energy per charge", fig: "potential",
        text: [r`$\cv{v_{ab}}$ is the energy it takes to move one coulomb from $b$ to $a$: $\cv{v_{ab}} = \dfrac{d\cp{w}}{d\cq{q}}$. One volt (V) is one joule per coulomb.`, r`Voltage is always **between two points**. Swap the points and the sign changes: $\cv{v_{ab}} = -\cv{v_{ba}}$.`],
        goals: [r`Make $\cv{v_{ab}} = -5\,\mathrm{V}$ without swapping the leads.`, r`Move 3 C with exactly 24 J.`] },
      { title: "Power is voltage times current", fig: "power",
        text: [r`Each coulomb hands over $\cv{v}$ joules, and $\ci{i}$ coulombs arrive every second. So the energy per second is $\cp{p} = \cv{v}\,\ci{i}$, in watts (W).`, r`Here you can set both freely. In the next lesson Ohm's law ties them together.`],
        goals: [r`Find two different settings that both give 12 W.`] },
      { title: "The sign says who gives and who takes", fig: "signs",
        text: [r`**Passive sign convention:** if the current enters at the $+$ mark, write $\cp{p} = +\cv{v}\,\ci{i}$. If it enters at the $-$ mark, write $\cp{p} = -\cv{v}\,\ci{i}$.`, r`A positive result means the element absorbs power. A negative one means it supplies power.`],
        goals: [r`Make the element supply 12 W.`, r`Change the other switch too. Is it still supplying?`] },
      { title: "Energy adds up over time", fig: "energy",
        text: [r`Energy is power over time: $\cp{w} = \displaystyle\int \cp{p}\,dt$. When the power is constant, that's a rectangle.`, r`Electricity meters count in kilowatt-hours. $1\,\mathrm{kWh} = 3.6\,\mathrm{MJ}$.`],
        goals: [r`Use exactly 1 kWh.`] },
    ],
    problem: { title: "Check the power in a whole circuit", ask: r`Four elements are joined as shown. Find the power of each one, and check that they add up to zero.`,
      steps: [
        [r`**Element 1.** The 3 A leaves at the $+$ mark, so this one supplies.`, r`\cp{p_1} = -(24)(3) = \cp{-72\,\mathrm{W}}`],
        [r`**Element 2.** The same 3 A enters at the $+$ mark. It absorbs.`, r`\cp{p_2} = +(10)(3) = \cp{30\,\mathrm{W}}`],
        [r`**Element 3.** 4 A enters at the $+$ mark.`, r`\cp{p_3} = +(14)(4) = \cp{56\,\mathrm{W}}`],
        [r`**Element 4.** 1 A leaves at the $+$ mark, so it helps to supply.`, r`\cp{p_4} = -(14)(1) = \cp{-14\,\mathrm{W}}`],
        [r`**Check.** Energy can't appear or vanish, so the sum over the circuit is zero.`, r`\sum \cp{p} = -72 + 30 + 56 - 14 = \cp{0}`],
      ] },
    quiz: [
      { ask: r`It takes 60 J to move 12 C from $b$ to $a$. What is $\cv{v_{ab}}$?`, answer: 5, unit: "V", why: r`$\cv{v_{ab}} = \cp{w}/\cq{q} = 60/12 = \cv{5\,\mathrm{V}}$.`, slips: [[720, "You multiplied. A volt is a joule per coulomb, so divide the energy by the charge."], [0.2, "That's charge over energy. Turn it the other way up."]] },
      { ask: r`An element has 9 V across it, and 2 A leaves at its $+$ mark. What does it do?`, options: [["Supplies 18 W", "Right. The current leaves at +, so p = \u221218 W: it supplies."], ["Absorbs 18 W", "The size is right. But the current leaves at the + mark, so the sign is negative."], ["Supplies 4.5 W", "Power is voltage times current, not voltage divided by current."]], right: 0 },
      { ask: r`A 1.5 kW heater runs for 40 minutes. How much energy does it use?`, answer: 1, unit: "kWh", why: r`$\cp{w} = (1.5\,\mathrm{kW})(\tfrac{2}{3}\,\mathrm{h}) = \cp{1\,\mathrm{kWh}}$.`, slips: [[60, "You used minutes. For kilowatt-hours the time has to be in hours, and 40 minutes is 2/3 h."], [2.25, "You divided by the time. Energy is power times time."], [3.6, "That's the energy in megajoules. The question asks for kWh."]] },
    ],
    sums: [[r`\cv{v_{ab}} = \dfrac{d\cp{w}}{d\cq{q}}`, "Voltage is energy per charge"], [r`\cp{p} = \cv{v}\,\ci{i}`, "Positive when the current enters at +"], [r`\sum \cp{p} = 0`, "Over a whole circuit, at every moment"]],
  },

  "ohms-law": {
    lede: "Voltage pushes and resistance holds back. The current is what comes out of that.",
    minutes: 12,
    pages: "30\u201335",
    parts: [
      { title: "One line describes a resistor", fig: "ohm",
        text: [r`In a resistor, voltage and current go up together: $\cv{v} = \ci{i}R$. One ohm ($\Omega$) is one volt per ampere.`, r`On the graph that's a straight line with slope $1/R$. A bigger resistance makes it flatter.`],
        goals: [r`Get exactly 3 mA from 18 V.`, r`Get 6 mA with more than 3 kΩ.`] },
      { title: "What makes a resistance", fig: "shape",
        text: [r`A long wire resists more, a thick one less: $R = \rho\,\dfrac{\ell}{A}$.`, r`The resistivity $\rho$ belongs to the material. Between copper and carbon it changes by a factor of more than two thousand.`],
        goals: [r`Run 50 m of copper wire and stay below 0.2 Ω.`] },
      { title: "The curve tells you what it is", fig: "curves",
        text: [r`Ohm's law describes one kind of element. Every element has its own curve of current against voltage, and only a **linear resistor** gives a straight line through zero with a slope between flat and vertical.`],
        goals: [r`Find a point where the lamp's $\cv{v}/\ci{i}$ is above 110 Ω.`] },
      { title: "A resistor turns power into heat", fig: "heat",
        text: [r`Put $\cv{v} = \ci{i}R$ into $\cp{p} = \cv{v}\,\ci{i}$ and you get $\cp{p} = \ci{i}^2R = \cv{v}^2/R$. The square makes it a parabola: twice the voltage gives four times the heat.`, r`Every resistor has a limit. For the small ones on a breadboard it's often ¼ W.`],
        goals: [r`Find the highest voltage a 400 Ω, ¼ W resistor can take.`] },
    ],
    problem: { title: "One measurement tells you the rest", ask: r`A resistor has 10 V across it and 4 mA through it. Find $R$, the conductance $G$ and the power. Then double the voltage.`,
      steps: [
        [r`**Resistance.** Divide. Volts over milliamps gives kilohms.`, r`R = \frac{\cv{v}}{\ci{i}} = \frac{\cv{10\,\mathrm{V}}}{\ci{4\,\mathrm{mA}}} = 2.5\,\mathrm{k}\Omega`],
        [r`**Conductance** is the same fact the other way up, in siemens (S).`, r`G = \frac{1}{R} = \frac{1}{2.5\,\mathrm{k}\Omega} = 0.4\,\mathrm{mS}`],
        [r`**Power.** On the graph it's the area of the green rectangle.`, r`\cp{p} = \cv{v}\,\ci{i} = (\cv{10\,\mathrm{V}})(\ci{4\,\mathrm{mA}}) = \cp{40\,\mathrm{mW}}`],
        [r`**Double the voltage.** The current doubles along the line, so both sides of the rectangle double.`, r`\cp{p} = (\cv{20\,\mathrm{V}})(\ci{8\,\mathrm{mA}}) = \cp{160\,\mathrm{mW}} = 4\times\cp{40\,\mathrm{mW}}`],
      ] },
    quiz: [
      { ask: r`A 1.8 kΩ resistor has 9 V across it. What is the current?`, answer: 5, unit: "mA", why: r`$\ci{i} = \cv{v}/R = 9\,\mathrm{V}/1.8\,\mathrm{k}\Omega = \ci{5\,\mathrm{mA}}$.`, slips: [[0.005, "That's the answer in amperes. The box asks for milliamps."], [16.2, "You multiplied. Current is voltage divided by resistance."], [0.2, "That's R/v. Turn it the other way up."]] },
      { ask: r`Two resistors are drawn on the same graph of $\ci{i}$ against $\cv{v}$. Which one has the larger resistance?`, options: [["The flatter line", "Right. For the same voltage it lets less current through."], ["The steeper line", "On this graph the slope is 1/R, so a steep line lets more current through."], ["You can't tell", "You can. Pick one voltage and compare the two currents."]], right: 0 },
      { ask: r`You swap a wire for one of the same metal that is twice as long and has twice the cross-section area. Its resistance is now:`, options: [["Twice as large", "The length does that, but the area works against it."], ["Four times as large", "Area is underneath in \u03c1\u2113/A, so a larger area lowers the resistance."], ["The same", "Right. The length doubles it and the area halves it again."]], right: 2 },
    ],
    sums: [[r`\cv{v} = \ci{i}R`, "Ohm's law, with the current entering at +"], [r`R = \rho\,\dfrac{\ell}{A}`, "Long resists more, thick resists less"], [r`\cp{p} = \ci{i}^2R = \dfrac{\cv{v}^2}{R}`, "Always positive: a resistor only absorbs"]],
  },

  "kirchhoffs-current-law": {
    lede: "Charge can't pile up at a junction. Whatever flows in has to flow out again.",
    minutes: 10,
    pages: "35\u201339",
    parts: [
      { title: "A node is more than a dot", fig: "nodes",
        text: [r`A **branch** is one element. A **node** is everything that plain wire joins together, however many dots you see along it.`, r`Shrink the wires and each node turns into the single point that it is.`],
        goals: [r`Pick node $c$ and shrink it to one dot.`] },
      { title: "In equals out", fig: "junction",
        text: [r`**Kirchhoff's current law (KCL):** the currents entering a node add up to the currents leaving it. With signs, $\sum \ci{i} = 0$.`, r`The arrows are only reference directions. If you guess one wrong, its current comes out negative and everything still works.`],
        goals: [r`Make $\ci{i_4}$ negative.`, r`Get $\ci{i_4} = 0$ while the other three are not zero.`] },
      { title: "It works around any region", fig: "region",
        text: [r`Draw a closed boundary anywhere in a circuit. KCL holds for everything that crosses it, because nothing inside can store charge either.`, r`This is a quick check on a finished answer.`],
        goals: [r`On the right half, change the sources until no current crosses the boundary.`] },
    ],
    problem: { title: "Find the voltage at a node", ask: r`A 5 A source feeds three resistors in parallel. Find the voltage and the three currents.`,
      steps: [
        [r`**Name the unknown.** All three resistors sit between the same two nodes, so they share one voltage $\cv{v}$.`, r`\cv{v_{2\Omega}} = \cv{v_{4\Omega}} = \cv{v_{12\Omega}} = \cv{v}`],
        [r`**KCL at the top node**, with Ohm's law for each current.`, r`\ci{5} = \ci{i_1} + \ci{i_2} + \ci{i_3} = \frac{\cv{v}}{2} + \frac{\cv{v}}{4} + \frac{\cv{v}}{12}`],
        [r`**Solve** for the one unknown.`, r`5 = \frac{10}{12}\,\cv{v} \;\Rightarrow\; \cv{v} = \cv{6\,\mathrm{V}}`],
        [r`**Go back** to the currents. They add up to 5 A, and the smallest resistor takes the most.`, r`\ci{i_1} = \ci{3\,\mathrm{A}},\quad \ci{i_2} = \ci{1.5\,\mathrm{A}},\quad \ci{i_3} = \ci{0.5\,\mathrm{A}}`],
      ] },
    quiz: [
      { ask: r`At a node, 7 A and 2 A flow in. 4 A flows out through one wire. How much flows out through the last wire?`, answer: 5, unit: "A", why: r`In: $7 + 2 = 9$ A. Out: $4 + \ci{i} = 9$, so $\ci{i} = \ci{5\,\mathrm{A}}$.`, slips: [[-5, "The size is right. The question already says it flows out, so the answer is positive."], [13, "You added all three. The 4 A leaves, so it goes on the other side."], [9, "That's the total going in. 4 A of it has already left."], [1, "Check the 2 A. It flows in, together with the 7 A."]] },
      { ask: r`A drawing shows four dots joined by plain wire, with nothing in between. How many nodes is that?`, options: [["One", "Right. Without an element in between, it's all the same point."], ["Four", "Dots only show where wires join. Look for elements between them."], ["It depends on how long the wires are", "In a circuit diagram a wire is ideal. Its length means nothing."]], right: 0 },
      { ask: r`A sealed box is connected to a circuit by two wires. 40 mA enters through one. What happens in the other?`, options: [["Less than 40 mA leaves, because the box uses some", "A box can use energy, but it can't use up charge. Current isn't consumed."], ["You need to know what's inside", "KCL holds for the whole region, whatever is inside."], ["40 mA leaves", "Right. Draw a boundary around the box and use KCL."]], right: 2 },
    ],
    sums: [[r`\sum \ci{i_{\text{in}}} = \sum \ci{i_{\text{out}}}`, "At every node, at every moment"], [r`b = \ell + n - 1`, "Branches, independent loops and nodes"], [r`\ci{i} < 0`, "The current flows against its arrow"]],
  },

  "kirchhoffs-voltage-law": {
    lede: "Go around any loop and you come back to the same potential. The rises and the drops have to cancel.",
    minutes: 12,
    pages: "39\u201342",
    parts: [
      { title: "Walk around the loop", fig: "walk",
        text: [r`**Kirchhoff's voltage law (KVL):** the voltages around a closed loop add up to zero, $\sum \cv{v} = 0$.`, r`Drag the point around the circuit. The potential climbs in the source and falls in each resistor, and it always ends where it began. The direction makes no difference.`],
        goals: [r`Make $R_2$ take exactly half of the source voltage.`, r`Stop where the potential is 8 V.`] },
      { title: "Every loop closes", fig: "loops",
        text: [r`KVL holds for every loop, also in a circuit with more than one. This one has three.`, r`Write each voltage with the sign you meet first. Two of the equations are enough: the outer loop is the sum of the other two.`],
        goals: [r`Pick the loop that adds nothing new.`, r`Change the sources until $\cv{v_2}$ is zero.`] },
      { title: "Sources in series add up", fig: "cells",
        text: [r`KVL is why a torch takes its cells in a row: three times 1.5 V gives 4.5 V.`, r`It's also why the torch gets dim when you put one in the wrong way around.`],
        goals: [r`Get 1.5 V.`, r`Make the current turn around.`] },
    ],
    problem: { title: "Use all three laws at once", ask: r`A 24 V and a 6 V source sit in one loop with a 4 Ω and a 5 Ω resistor. Find the current, the voltages and the powers.`,
      steps: [
        [r`**KVL**, clockwise from the bottom left corner. The 6 V source is met at its $+$ mark, so it counts as a drop.`, r`-24 + \cv{v_1} + 6 + \cv{v_2} = 0`],
        [r`**Ohm's law.** One loop has one current, so both resistors share $\ci{i}$.`, r`\cv{v_1} = 4\ci{i},\quad \cv{v_2} = 5\ci{i}`],
        [r`**Solve.**`, r`9\,\ci{i} = 24 - 6 = 18 \;\Rightarrow\; \ci{i} = \ci{2\,\mathrm{A}}`],
        [r`**Go back** to the voltages.`, r`\cv{v_1} = \cv{8\,\mathrm{V}},\quad \cv{v_2} = \cv{10\,\mathrm{V}}`],
        [r`**Check with power.** The 6 V source absorbs, like a battery being charged.`, r`\sum\cp{p} = -48 + 12 + 16 + 20 = \cp{0}`],
      ] },
    quiz: [
      { ask: r`A 20 V source feeds three resistors in one loop. Two of them drop 5 V and 8 V. What does the third one drop?`, answer: 7, unit: "V", why: r`$-20 + 5 + 8 + \cv{v} = 0$, so $\cv{v} = \cv{7\,\mathrm{V}}$.`, slips: [[33, "You added everything. The three drops together have to equal the 20 V."], [13, "That's what the first two take together. The third gets what is left."], [-7, "The size is right. It's a drop like the other two, so it's positive."]] },
      { ask: r`You connect an ideal 10 V source directly in parallel with an ideal 6 V source. What does KVL say?`, options: [["The result is 8 V", "Ideal sources don't average. Each one insists on its own voltage."], ["The result is 16 V", "That's for sources in series."], ["This circuit can't exist", "Right. Around the loop you get 10 \u2212 6 = 0, which is false. With real batteries, their small inner resistance takes the other 4 V, at a very large current."]], right: 2 },
      { ask: r`A 9 V battery feeds an LED through a 350 Ω resistor. The LED takes 2 V. What is the current?`, answer: 20, unit: "mA", why: r`KVL leaves $9 - 2 = 7$ V for the resistor, so $\ci{i} = 7\,\mathrm{V}/350\,\Omega = \ci{20\,\mathrm{mA}}$.`, slips: [[25.7, "You gave the resistor all 9 V. The LED takes 2 V of them first."], [0.02, "That's the answer in amperes. The box asks for milliamps."], [31.4, "You added the 2 V. The LED drops voltage, so take it off."]] },
    ],
    sums: [[r`\sum \cv{v} = 0`, "Around every closed loop"], [r`\text{rises} = \text{drops}`, "The same law, without the signs"], [r`\cv{V_{ab}} = \cv{V_1} + \cv{V_2} - \cv{V_3}`, "Sources in series, the third one turned around"]],
  },
};
