// Unit 2: where a line cuts the axes, and the ways to write and draw its equation.

import { Graph, drawLine } from "./graph.js";
import {
  S, add, eq, eqLine, eqPoint, eqStandard, fr, fromStandard, isVertical, line, mul, neg, onLine, p, plus, pt, standard, times, val,
  vertical, withSlope, xCut, yAt, yCut,
} from "./math.js";
import { SLOPES, legs, showSlope } from "./unit1.js";
import { ask, btn, choose, el, lab, missions, note, rule, say, slider, split, spot, whole, worked } from "./ui.js";
import { plotQuestions } from "./questions.js";

const pairs = (rows) => rows.map(([name, value, cls = ""]) => el(`p.pairs${cls}`, el("span", name), el("b", value)));
const cutX = (g, x, at = "se") => { g.dot([x, 0], { color: "x", r: 7 }); g.tag([x, 0], `$${pt(Number.isInteger(x) ? x : fr(Math.round(x * 60), 60), 0)}$`, { color: "x", at }); };
const cutY = (g, y, at = "ne") => { g.dot([0, y], { color: "y", r: 7 }); g.tag([0, y], `$${pt(0, Number.isInteger(y) ? y : fr(Math.round(y * 60), 60))}$`, { color: "y", at }); };
/** Steps along a line from its y-intercept: across by the bottom of the slope, up by the top */
const stairs = (g, l, from = 0, count = 1, text = true) => {
  for (let i = 0; i < count; i += 1) {
    const x = from + i * l.m.d;
    const a = [x, val(yAt(l, x))];
    const b = [x + l.m.d, val(yAt(l, x + l.m.d))];
    if (b[0] <= g.x[1] && b[1] <= g.y[1] && b[1] >= g.y[0]) legs(g, a, b, text && i === 0);
  }
};

/* ------------------------------------------------------------ intercepts */

const candle = (host) => {
  let [tall, burn, hour] = [8, 2, 1];
  const calc = el("p.big");
  const said = el("p.live");
  const goals = missions([
    ["حرّك الوقت حتى تنطفئ الشمعة", () => tall - burn * hour === 0],
    ["اصنع شمعة تنطفئ بعد $3$ ساعات", () => tall / burn === 3],
  ]);
  const g = lab(host, {
    graph: { x: [-0.9, 8.7], y: [-1.4, 11], ratio: 0.86, names: ["x", "y"], label: "طول الشمعة مع مرور الوقت" },
    side: [
      el("p", "شمعة تقصر بالمعدّل نفسه كل ساعة. $[x:x]$ هو عدد الساعات، و$[y:y]$ هو طول الشمعة بالسنتيمتر."),
      calc,
      slider({ label: "الوقت بالساعات", values: whole(0, 8, 0.5), value: hour, color: "x", show: (v) => `$${v}$`, on: (v) => { hour = v; update(); } }).root,
      slider({ label: "الطول في البداية", values: whole(4, 10), value: tall, color: "y", on: (v) => { tall = v; update(); } }).root,
      slider({ label: "كم تقصر كل ساعة", values: whole(1, 4), value: burn, on: (v) => { burn = v; update(); } }).root,
      said, goals.root,
    ],
  });
  const left = () => Math.max(0, tall - burn * hour);
  const update = () => {
    say(calc, `$${eqLine(line(fr(-burn), fr(tall)), true)}$`);
    say(said, left() ? `عند $x = ${hour}$ يبقى $${left()}$ سم. المستقيم يبدأ من محور $y$ عند $${tall}$، وهو طول الشمعة قبل أن تشتعل.` : `انطفأت. يصل المستقيم إلى محور $x$ عند $${S(fr(tall, burn))}$، وهو وقت انتهاء الشمعة.`);
    g.paint();
    goals.check();
  };
  g.draw(() => {
    const end = tall / burn;
    g.seg([0, tall], [end, 0], { width: 3 });
    cutY(g, tall);
    cutX(g, end, "ne");
    const x = Math.min(hour, end);
    const y = left();
    if (y) {
      g.path(`M${g.px(x)} ${g.py(0)}V${g.py(y)}`, { color: "y", width: 17, opacity: 0.32, cap: "butt" });
      g.path(`M${g.px(x)} ${g.py(y) - 22}q9 11 0 19q-9 -8 0 -19Z`, { color: "y", fill: "yes", width: 1 });
    }
    g.dot([x, y], { r: 6 });
  });
  update();
};

const cutsRule = (host) => {
  const pic = el("div");
  split(host, [
    el("p", "المستقيم المائل يعبر المحورين. مكان عبوره لكل محور له اسم."),
    el("div.duo",
      el("div.is-x", el("h4", "المقطع $x$"), el("p", "حيث يقطع المستقيم محور $x$. هناك لا نرتفع ولا ننزل."), el("p.big", "$[y:y] = 0$"), el("p", "ضع $0$ مكان $y$، ثم أوجد $x$.")),
      el("div.is-y", el("h4", "المقطع $y$"), el("p", "حيث يقطع المستقيم محور $y$. هناك لا نتحرّك يمينًا ولا يسارًا."), el("p.big", "$[x:x] = 0$"), el("p", "ضع $0$ مكان $x$، ثم أوجد $y$."))),
    note("المستقيم المار بنقطة الأصل $(0, 0)$ يقطع المحورين في النقطة نفسها، فكل مقطع منهما $0$."),
  ], pic);
  new Graph(pic, { x: [-4, 6], y: [-3, 5], ratio: 0.85, label: "مستقيم ومقطعاه" }).draw((g) => {
    g.seg([-4, 0], [6, 0], { color: "x", width: 5, opacity: 0.22 });
    g.seg([0, -3], [0, 5], { color: "y", width: 5, opacity: 0.22 });
    g.through([4, 0], [0, 3], { width: 3 });
    cutX(g, 4, "ne");
    cutY(g, 3);
  });
};

const cutsExample = (host) => worked(host, {
  task: "أوجد نقطتي تقاطع المستقيم $3x + 4y = 12$ مع المحورين، ثم ارسمه.",
  graph: { x: [-3, 7], y: [-3, 6], ratio: 0.82, label: "المستقيم 3x + 4y = 12" },
  steps: [
    ["لإيجاد المقطع $x$ نضع $y = 0$، فيختفي حد $y$.", ["3x + 4 * 0 = 12", "3x = 12", "[x:x = 4]"], (g) => cutX(g, 4, "ne")],
    ["لإيجاد المقطع $y$ نضع $x = 0$، فيختفي حد $x$.", ["3 * 0 + 4y = 12", "4y = 12", "[y:y = 3]"], (g) => cutY(g, 3)],
    ["النقطتان $(4, 0)$ و$(0, 3)$ على المستقيم، فنصل بينهما ونمد الخط.", undefined, (g) => g.through([4, 0], [0, 3], { width: 3 })],
    ["نتأكد بنقطة ثالثة. عند $x = 8$ نجد $y = -3$، والتعويض يعطي ناتجًا صحيحًا.", "3 * 8 + 4 * (-3) = 24 - 12 = 12"],
  ],
});

const cutsLab = (host) => {
  let [a, b, c, cover] = [2, 3, 6, ""];
  const l = () => fromStandard(a, b, c);
  const real = () => a !== 0 || b !== 0;
  const is = (x, y) => real() && !isVertical(l()) && xCut(l()) && eq(xCut(l()), fr(x)) && eq(yCut(l()), fr(y));
  const goals = missions([
    ["اجعل المقطع $x$ يساوي $4$ والمقطع $y$ يساوي $2$", () => is(4, 2)],
    ["اجعل المستقيم يمر بنقطة الأصل", () => real() && c === 0],
    ["اجعل المستقيم لا يقطع محور $x$ أبدًا", () => a === 0 && b !== 0 && c !== 0],
  ]);
  const show = el("p.big");
  const work = el("div.calc");
  const turn = choose([["", "المعادلة كاملة"], ["y", "غطِّ حد $y$"], ["x", "غطِّ حد $x$"]], "", (v) => { cover = v; update(); }, "تغطية حد");
  const set = (f) => (v) => { f(v); update(); };
  const g = lab(host, {
    graph: { label: "مستقيم ومقطعاه" },
    side: [
      el("p", "وضع $0$ مكان متغيّر يشبه أن تغطي حدّه بإصبعك. جرّب."), show, turn.root, work,
      slider({ label: "معامل $x$", values: whole(-6, 6), value: a, color: "x", on: set((v) => { a = v; }) }).root,
      slider({ label: "معامل $y$", values: whole(-6, 6), value: b, color: "y", on: set((v) => { b = v; }) }).root,
      slider({ label: "الطرف الآخر", values: whole(-12, 12), value: c, on: set((v) => { c = v; }) }).root,
      goals.root,
    ],
  });
  const update = () => {
    const X = a ? times(fr(a)) : "";
    const Y = b ? (a ? plus(fr(b), (v) => times(v, "y")) : times(fr(b), "y")) : "";
    say(show, `$${cover === "x" && X ? `[h:${X}]` : X}${cover === "y" && Y ? `[h:${Y}]` : Y}${real() ? "" : "0"} = ${c}$`);
    work.replaceChildren();
    if (!real()) work.append(el("p", "بدون $x$ وبدون $y$ لا توجد معادلة مستقيم."));
    else if (cover) {
      const [k, name, col] = cover === "y" ? [a, "x", "x"] : [b, "y", "y"];
      if (!k) work.append(el("p", c ? `لم يبقَ شيء يحتوي على $${name}$، فالمستقيم لا يقطع محور $${name}$.` : `المستقيم هو محور $${name}$ نفسه.`));
      else work.append(el("p.eq", `$${times(fr(k), name)} = ${c}$`), el("p.eq", `$[${col}:${name} = ${S(fr(c, k))}]$`));
    } else work.append(...pairs([["المقطع $x$", a ? `$[x:${S(fr(c, a))}]$` : "لا يوجد"], ["المقطع $y$", b ? `$[y:${S(fr(c, b))}]$` : "لا يوجد"]]));
    g.paint();
    goals.check();
  };
  g.draw(() => {
    if (!real()) return;
    drawLine(g, l());
    if (a && b && c === 0) { g.dot([0, 0], { r: 7 }); g.tag([0, 0], "$(0, 0)$", { at: "ne" }); return; }
    if (a && cover !== "x") cutX(g, c / a, c / a > 0 === c / (b || 1) > 0 ? "ne" : "se");
    if (b && cover !== "y") cutY(g, c / b);
  });
  update();
};

const intercepts = {
  id: "intercepts", name: "المقطع $x$ والمقطع $y$", lead: "أين يعبر المستقيم كل محور؟ نقطتان تكفيان لتعرف المستقيم كله.",
  parts: [
    ["الفكرة", "شمعة تحترق", candle],
    ["القاعدة", "ضع صفرًا", cutsRule],
    ["مثال محلول", "من المعادلة إلى المقطعين", cutsExample],
    ["المعمل", "غطِّ حدًّا وحل الباقي", cutsLab],
    ["أخطاء شائعة", "أين الخطأ؟", (host) => host.append(el("div.spots",
      spot({ task: "أوجد المقطع $y$ للمستقيم $2x - 5y = 10$:", lines: ["x = 0", "-5y = 10", "y = 2"], wrong: 2, why: "ضاعت الإشارة السالبة عند القسمة. نقسم على $-5$ لا على $5$.", fix: "y = {10|-5} = -2" }),
      spot({ task: "أين يقطع المستقيم $x + 2y = 6$ محور $x$؟", lines: ["y = 0", "x = 6", "(0, 6)"], wrong: 2, why: "الحساب صحيح، لكن النقطة كُتبت بالعكس. النقطة على محور $x$ يكون إحداثيها الثاني $0$.", fix: "(6, 0)" })))],
  ],
};

/* ---------------------------------------------------------- y = mx + c */

const taxi = (host) => {
  let [start, price, km] = [10, 6, 4];
  const show = el("p.big");
  const said = el("p.live");
  const goals = missions([
    ["اجعل أجرة $5$ كيلومترات تساوي $50$ جنيهًا", () => start + price * 5 === 50],
    ["اجعل المستقيم يمر بنقطة الأصل", () => start === 0],
  ]);
  const g = lab(host, {
    graph: { x: [-0.9, 10.6], y: [-10, 112], ratio: 0.84, ticks: [1, 10], label: "أجرة التاكسي" },
    side: [
      el("p", "في التاكسي تدفع مبلغًا ثابتًا عند الركوب، ثم مبلغًا عن كل كيلومتر. $[x:x]$ هو عدد الكيلومترات، و$[y:y]$ هو الأجرة بالجنيه."),
      show,
      slider({ label: "فتح العدّاد $c$", values: whole(0, 40, 5), value: start, color: "y", on: (v) => { start = v; update(); } }).root,
      slider({ label: "سعر الكيلومتر $m$", values: whole(2, 10), value: price, on: (v) => { price = v; update(); } }).root,
      slider({ label: "المسافة $x$", values: whole(0, 10), value: km, color: "x", on: (v) => { km = v; update(); } }).root,
      said, goals.root,
    ],
  });
  const update = () => {
    say(show, `$${eqLine(line(fr(price), fr(start)), true)}$`);
    say(said, `عند $x = ${km}$ تدفع $${price} * ${km} + ${start} = ${price * km + start}$ جنيهًا. فتح العدّاد يحدد من أين يبدأ المستقيم، وسعر الكيلومتر يحدد انحداره.`);
    g.paint();
    goals.check();
  };
  g.draw(() => {
    const y = price * km + start;
    g.seg([0, start], [10.6, price * 10.6 + start], { width: 3 });
    g.seg([km, 0], [km, y], { color: "x", width: 2, dash: "4 4" });
    g.seg([0, y], [km, y], { color: "y", width: 2, dash: "4 4" });
    g.dot([0, start], { color: "y", r: 7 });
    g.tag([0, start], `$${start}$`, { color: "y", at: "nw", cls: "is-big", gap: 12 });
    g.dot([km, y], { r: 7 });
    g.tag([km, y], `$(${km}, ${y})$`, { at: y > 90 ? "sw" : "nw", gap: 12 });
  });
  update();
};

const mcRule = (host) => {
  let walk = 1;
  const l = line(fr(2, 3), fr(-2));
  const pic = el("div");
  split(host, [
    el("p", "كل مستقيم غير رأسي نصفه بعددين فقط: من أين يبدأ على محور $y$، وكم ينحدر."),
    rule("y = mx + [y:c]", ["$m$ هو **الميل**، وهو العدد المضروب في $x$", "$[y:c]$ هو **المقطع** $[y:y]$، وهو العدد الذي يقف وحده"]),
    el("ul.facts",
      el("li", el("span", "إذا كان $c = 0$"), el("b", "$y = mx$"), el("span", "يمر بنقطة الأصل")),
      el("li", el("span", "إذا كان $m = 0$"), el("b", "$y = c$"), el("span", "مستقيم أفقي")),
      el("li", el("span", "المستقيم الرأسي"), el("b", "$x = a$"), el("span", "ليس له ميل، فلا يُكتب بهذه الصورة"))),
  ], [pic, el("div.under", el("p.big", "$y = {[y:2]|[x:3]}x - 2$"), slider({ label: "ابدأ من $c$ وامشِ بالميل", values: whole(0, 2), value: walk, on: (v) => { walk = v; g.paint(); } }).root)]);
  const g = new Graph(pic, { x: [-4, 8], y: [-5, 5], ratio: 0.8, label: "رسم المعادلة من الميل والمقطع" });
  g.draw(() => {
    if (walk) g.line(2 / 3, -2, { width: 3 });
    g.dot([0, -2], { color: "y", r: 7 });
    g.tag([0, -2], "$c = -2$", { color: "y", at: "w", gap: 14 });
    stairs(g, l, 0, walk);
    for (let i = 1; i <= walk; i += 1) g.dot([3 * i, 2 * i - 2]);
  });
};

const mcExample = (host) => worked(host, {
  task: "أوجد ميل المستقيم $2y - 3x = 4$ والمقطع $y$، ثم ارسمه.",
  graph: { x: [-5, 6], y: [-3, 7], ratio: 0.85, label: "المستقيم 2y - 3x = 4" },
  steps: [
    ["لا نقرأ الميل قبل أن يصبح $y$ وحده. ننقل حد $x$ إلى الطرف الآخر.", "2y = 3x + 4"],
    ["نقسم **كل** الحدود على $2$.", "y = {3|2}x + 2"],
    ["الآن نقرأ: الميل هو معامل $x$، والمقطع $y$ هو العدد الذي يقف وحده.", "m = {3|2},   [y:c = 2]", (g) => cutY(g, 2, "nw")],
    ["نبدأ من $(0, 2)$. نتحرك $2$ يمينًا و$3$ لأعلى، فنصل إلى نقطة ثانية.", "(0 + [x:2], 2 + [y:3]) = (2, 5)", (g) => { legs(g, [0, 2], [2, 5]); g.dot([2, 5]); g.tag([2, 5], "$(2, 5)$", { at: "nw" }); }],
    ["نصل بين النقطتين ونمد المستقيم.", undefined, (g) => g.line(1.5, 2, { width: 3 })],
  ],
});

const starLab = (host) => {
  let [m, c, steps, target, won, wins] = [fr(1), 0, true, null, false, 0];
  const NICE = SLOPES.filter((s) => s.n && Math.abs(val(s)) <= 3);
  const stars = () => { const d = target.m.d; const xs = [-2, -1, 0, 1, 2].map((k) => k * d).filter((x) => Math.abs(val(yAt(target, x))) <= 5 && Math.abs(x) <= 7 && x); return [xs[0], xs.at(-1)].map((x) => [x, val(yAt(target, x))]); };
  const fresh = () => {
    let next;
    do { next = line(NICE[Math.floor(Math.random() * NICE.length)], fr(Math.floor(Math.random() * 7) - 3)); target = next; } while (stars().some((s) => s[0] === undefined || !Number.isFinite(s[1])) || stars()[0][0] === stars()[1][0] || (eq(next.m, m) && next.c.n === c));
    won = false;
  };
  fresh();
  const show = el("p.big");
  const said = el("p.live.is-strong");
  const more = btn("نجمتان جديدتان", () => { fresh(); update(); }, "main");
  const set = (f) => (v) => { f(v); update(); };
  const g = lab(host, {
    graph: { label: "وصل المستقيم بالنجمتين" },
    side: [
      el("p", "غيّر الميل والمقطع حتى يمر المستقيم بالنجمتين."), show,
      slider({ label: "الميل $m$", values: SLOPES, value: m, show: showSlope, on: set((v) => { m = v; }) }).root,
      slider({ label: "المقطع $c$", values: whole(-5, 5), value: c, color: "y", on: set((v) => { c = v; }) }).root,
      said, el("div.row", more, btn("أظهر الخطوات أو أخفِها", () => { steps = !steps; g.paint(); }, "quiet")),
    ],
  });
  const update = () => {
    const l = line(m, fr(c));
    say(show, `$${eqLine(l, true)}$`);
    const hits = stars().filter((s) => onLine(l, s)).length;
    if (hits === 2 && !won) { won = true; wins += 1; }
    say(said, hits === 2 ? `وصلت. معادلة المستقيم المار بالنجمتين هي $${eqLine(l)}$.${wins > 1 ? ` جمعت $${wins}$ من المستقيمات.` : ""}` : hits === 1 ? "نجمة واحدة على المستقيم. هل تغيّر الميل أم المقطع؟" : eq(m, target.m) ? "الانحدار صحيح. حرّك المستقيم لأعلى أو لأسفل." : "ابدأ بالميل: من النجمة اليسرى، كم مربعًا يمينًا وكم مربعًا رأسيًا إلى النجمة الأخرى؟");
    said.classList.toggle("is-good", hits === 2);
    more.classList.toggle("is-ready", hits === 2);
    g.paint();
  };
  g.draw(() => {
    const l = line(m, fr(c));
    drawLine(g, l);
    if (steps && m.n) stairs(g, l);
    cutY(g, c, "nw");
    for (const s of stars()) g.star(s, onLine(l, s) ? "2" : "star");
  });
  update();
};

const equation = {
  id: "equation", name: "المعادلة $y = mx + c$", lead: "عددان يكفيان لوصف أي مستقيم مائل: من أين يبدأ، وكم ينحدر.",
  parts: [
    ["الفكرة", "أجرة التاكسي", taxi],
    ["القاعدة", "الميل والمقطع $y$", mcRule],
    ["مثال محلول", "اعزل $y$ أولًا", mcExample],
    ["المعمل", "صِل النجمتين", starLab],
    ["أخطاء شائعة", "أين الخطأ؟", (host) => host.append(el("div.spots",
      spot({ task: "أوجد ميل المستقيم $y = 5 - 2x$ والمقطع $y$:", lines: ["y = 5 - 2x", "m = 5", "c = -2"], wrong: 1, why: "الميل ليس أول عدد نراه. هو العدد المضروب في $x$، ومعه إشارته.", fix: ["y = -2x + 5", "m = -2,   c = 5"] }),
      spot({ task: "أوجد ميل المستقيم $3y = 6x + 9$ والمقطع $y$:", lines: ["y = {6|3}x + 9", "y = 2x + 9", "m = 2,   c = 9"], wrong: 0, why: "قُسم حد $x$ على $3$ وبقي العدد $9$ كما هو. القسمة تشمل كل الحدود.", fix: ["y = 2x + 3", "m = 2,   c = 3"] })))],
  ],
};

/* --------------------------------------------------------- point and slope */

const fan = (host) => {
  let m = fr(-1);
  const at = [-2, 1];
  const star = [4, 4];
  const said = el("p.live");
  const goals = missions([["اجعل المستقيم يمر بالنجمة $(4, 4)$", () => onLine(withSlope(m, at), star)], ["اجعله يوازي محور $x$", () => m.n === 0]]);
  const g = lab(host, {
    graph: { label: "مستقيمات تمر بنقطة واحدة" },
    side: [
      el("p", "كم مستقيمًا يمر بالنقطة $P$؟ عدد لا ينتهي. لكن عندما تختار ميلًا، يبقى مستقيم واحد فقط."),
      slider({ label: "الميل $m$", values: SLOPES, value: m, show: showSlope, on: (v) => { m = v; update(); } }).root,
      said, goals.root,
    ],
  });
  const update = () => { say(said, `من بين كل هذه المستقيمات، واحد فقط ميله $${S(m)}$. النقطة والميل معًا يحددان المستقيم.`); g.paint(); goals.check(); };
  g.draw(() => {
    for (const s of SLOPES) g.line(val(s), val(withSlope(s, at).c), { width: 1.3, opacity: 0.17 });
    drawLine(g, withSlope(m, at));
    g.star(star);
    g.tag(star, "$(4, 4)$", { at: "ne" });
    g.dot(at, { color: "y", r: 7.5 });
    g.tag(at, "$P(-2, 1)$", { at: "nw", gap: 13 });
  });
  update();
};

const pointRule = (host) => {
  const [m, at] = [fr(1, 2), [1, 1]];
  const l = withSlope(m, at);
  let x = 5;
  const live = el("div");
  const pic = el("div");
  const show = () => {
    const y = yAt(l, x);
    const [dx, dy] = [fr(x - at[0]), add(y, fr(-at[1]))];
    live.replaceChildren(el("p.big", x === at[0] ? "$(x, y) = (1, 1)$" : `$m = {[y:${S(y)} - 1]|[x:${x} - 1]} = {[y:${S(dy)}]|[x:${S(dx)}]} = {1|2}$`));
    g.paint();
  };
  split(host, [
    el("p", "نعرف نقطة على المستقيم $(x_1, y_1)$ ونعرف الميل $m$. خذ أي نقطة أخرى $(x, y)$ على المستقيم. الميل بينهما يساوي $m$ دائمًا:"),
    el("p.eq", "${[y:y - y_1]|[x:x - x_1]} = m$"),
    el("p", "نضرب الطرفين في $[x:x - x_1]$ فنحصل على المعادلة:"),
    rule("[y:y - y_1] = m([x:x - x_1])", ["$(x_1, y_1)$ هي النقطة المعروفة، ونضع إحداثييها مكان $x_1$ و$y_1$", "$x$ و$y$ يبقيان حرفين، لأنهما يمثلان أي نقطة على المستقيم"]),
  ], [pic, el("div.under", live, slider({ label: "حرّك النقطة $(x, y)$ على المستقيم", values: whole(-5, 7), value: x, on: (v) => { x = v; show(); } }).root)]);
  const g = new Graph(pic, { x: [-6, 8], y: [-4, 6], ratio: 0.74, label: "نقطة تتحرك على مستقيم" });
  g.draw(() => {
    const q = [x, val(yAt(l, x))];
    drawLine(g, l);
    if (x !== at[0]) legs(g, at, q, false);
    g.dot(at, { color: "y", r: 7 });
    g.tag(at, "$(1, 1)$", { at: "nw" });
    g.dot(q);
    if (x !== at[0]) g.tag(q, "$(x, y)$", { at: "nw" });
  });
  show();
};

const pointExample = (host) => {
  worked(host, {
    task: "أوجد معادلة المستقيم المار بالنقطتين $(-1, 5)$ و$(3, -3)$.",
    graph: { x: [-5, 7], y: [-5, 7], ratio: 0.86, label: "مستقيم يمر بنقطتين" },
    steps: [
      ["معنا نقطتان، فنوجد الميل أولًا.", "m = {[y:-3 - 5]|[x:3 - (-1)]} = {-8|4} = -2", (g) => { g.dot([-1, 5]); g.dot([3, -3]); g.tag([-1, 5], "$(-1, 5)$", { at: "ne" }); g.tag([3, -3], "$(3, -3)$", { at: "ne" }); }],
      ["نختار إحدى النقطتين. نأخذ $(3, -3)$ ونعوّض.", ["y - (-3) = -2(x - 3)", "y + 3 = -2(x - 3)"], (g) => g.dot([3, -3], { color: "y", r: 7 })],
      ["نفك القوس، ثم نعزل $y$.", ["y + 3 = -2x + 6", "y = -2x + 3"], (g) => g.line(-2, 3, { width: 3 })],
      ["نتأكد بالنقطة الأخرى $(-1, 5)$.", "-2 * (-1) + 3 = 5"],
    ],
  });
  host.append(el("h4.gap", "مثال ثانٍ: مستقيم عمودي"));
  worked(host, {
    task: "أوجد معادلة المستقيم المار بالنقطة $(4, 1)$ والعمودي على $y = 2x + 1$.",
    graph: { x: [-5, 8], y: [-4, 7], ratio: 0.86, label: "مستقيمان متعامدان" },
    base: (g) => { g.line(2, 1, { width: 2.5, opacity: 0.55 }); g.tag([-1.7, -2.4], "$y = 2x + 1$", { at: "w" }); g.dot([4, 1], { color: "2", r: 7 }); g.tag([4, 1], "$(4, 1)$", { at: "ne", color: "2" }); },
    steps: [
      ["ميل المستقيم المعطى $2$. نقلبه ونغيّر إشارته.", "m = -{1|2}"],
      ["نعوّض بالنقطة والميل الجديد.", "y - 1 = -{1|2}(x - 4)", (g) => g.line(-0.5, 3, { width: 3, color: "2" })],
      ["نبسّط.", ["y - 1 = -{1|2}x + 2", "y = -{1|2}x + 3"], (g) => g.corner([0.8, 2.6], [1, 2], [2, -1], "y")],
    ],
  });
};

const buildLab = (host) => {
  let [m, q, stage] = [fr(-2, 3), [3, 1], 0];
  const names = ["النقطة", "الميل", "المستقيم", "المعادلة", "التبسيط"];
  const list = el("ol.build");
  const next = btn("الخطوة التالية", () => { stage = Math.min(stage + 1, 4); update(); }, "main");
  const back = btn("من البداية", () => { stage = 0; update(); }, "quiet");
  const g = lab(host, {
    graph: { label: "بناء المستقيم من نقطة وميل" },
    side: [
      el("p", "اسحب النقطة واختر الميل، ثم ابنِ المستقيم خطوة خطوة. يمكنك أن تغيّرهما في أي وقت."),
      slider({ label: "الميل $m$", values: SLOPES, value: m, show: showSlope, on: (v) => { m = v; update(); } }).root,
      list, el("div.row", next, back),
    ],
  });
  const update = () => {
    const l = withSlope(m, q);
    const raw = `y - ${p(q[1])} = ${S(m)}(x - ${p(q[0])})`;
    const open = `y${plus(fr(-q[1]))} = ${m.n ? `${times(m)}${plus(neg(mul(m, fr(q[0]))))}` : "0"}`;
    const lines = [
      ["نضع النقطة المعروفة.", [`(x_1, y_1) = ${pt(...q)}`]],
      [m.n ? `من النقطة نتحرك $[x:${m.d}]$ يمينًا، ثم $[y:${Math.abs(m.n)}]$ ${m.n > 0 ? "لأعلى" : "لأسفل"}.` : "الميل $0$، فنتحرك أفقيًا فقط.", [`m = ${m.d === 1 ? S(m) : `${m.n < 0 ? "-" : ""}{[y:${Math.abs(m.n)}]|[x:${m.d}]}`}`]],
      ["نصل بين النقطتين ونمد المستقيم.", []],
      ["نعوّض في القانون $y - y_1 = m(x - x_1)$.", [...new Set([raw, eqPoint(m, q)])]],
      ["نفك القوس ونعزل $y$.", [...new Set([open, eqLine(l, true)])]],
    ];
    list.replaceChildren(...lines.map(([text, maths], i) => { const li = el("li", el("b", names[i]), ...(i <= stage ? [el("p", text), ...maths.map((s) => el("p.eq", `$${s}$`))] : [])); li.classList.toggle("is-off", i > stage); return li; }));
    next.hidden = stage === 4;
    back.hidden = stage === 0;
    g.paint();
  };
  g.handle({ name: "P", color: "y", at: () => q, move: (x, y) => { q = [x, y]; update(); } });
  g.draw(() => {
    const l = withSlope(m, q);
    if (stage >= 2) drawLine(g, l);
    if (stage >= 1) {
      const b = [q[0] + m.d, q[1] + m.n];
      if (m.n) legs(g, q, b); else g.arrow(q, b, { color: "x" });
      g.dot(b);
    }
    if (stage >= 4) cutY(g, val(l.c), "nw");
    g.tag(q, `$P${pt(...q)}$`, { at: m.n >= 0 ? "nw" : "sw", gap: 17 });
  });
  update();
};

const point = {
  id: "point", name: "المعادلة من ميل ونقطة", lead: "عدد لا ينتهي من المستقيمات يمر بنقطة واحدة. الميل يختار واحدًا منها.",
  parts: [
    ["الفكرة", "أي مستقيم منها؟", fan],
    ["القاعدة", "من قانون الميل إلى المعادلة", pointRule],
    ["مثال محلول", "مستقيم يمر بنقطتين", pointExample],
    ["المعمل", "ابنِ المعادلة خطوة خطوة", buildLab],
    ["أخطاء شائعة", "أين الخطأ؟", (host) => host.append(el("div.spots",
      spot({ task: "معادلة المستقيم الذي ميله $3$ ويمر بالنقطة $(-2, 4)$:", lines: ["y - 4 = 3(x - 2)", "y - 4 = 3x - 6", "y = 3x - 2"], wrong: 0, why: "القانون يطرح $x_1$، و$x_1$ هنا سالب. طرح $-2$ يعطي $+ 2$.", fix: ["y - 4 = 3(x + 2)", "y = 3x + 10"] }),
      spot({ task: "معادلة المستقيم الذي ميله $-2$ ويمر بالنقطة $(1, 5)$:", lines: ["y - 5 = -2(x - 1)", "y - 5 = -2x - 2", "y = -2x + 3"], wrong: 1, why: "الميل يُضرب في كل ما داخل القوس، ومعه الإشارة: $-2 * (-1) = +2$.", fix: ["y - 5 = -2x + 2", "y = -2x + 7"] })))],
  ],
};

/* --------------------------------------------------------- standard form */

const shop = (host) => {
  let q = [2, 2];
  const found = new Set();
  const bar = el("div.bar");
  const said = el("p.live.is-strong");
  const goals = missions([["أنفق $24$ جنيهًا بالضبط", () => found.size >= 1], ["جد كل الطرق الثلاث", () => found.size >= 3]]);
  const g = lab(host, {
    graph: { x: [-0.9, 8.6], y: [-0.9, 9.6], ratio: 0.95, label: "عدد العصائر وعدد البسكويت" },
    side: [
      el("p", "معك $24$ جنيهًا. علبة العصير بـ $4$ جنيهات، والبسكويت بـ $3$. اسحب النقطة: $[x:x]$ عدد العصائر، و$[y:y]$ عدد البسكويت."),
      bar, said, goals.root,
    ],
  });
  const update = () => {
    const [x, y] = q;
    const sum = 4 * x + 3 * y;
    if (sum === 24) found.add(q.join());
    bar.replaceChildren(...Array.from({ length: Math.max(24, sum) }, (_, i) => { const s = document.createElement("i"); s.className = `${i < 4 * x ? "is-x" : i < sum ? "is-y" : ""}${i >= 24 ? " is-over" : ""}${(i < 4 * x ? i % 4 === 3 : i < sum && (i - 4 * x) % 3 === 2) ? " is-end" : ""}`; return s; }));
    say(said, `$4 * [x:${x}] + 3 * [y:${y}] = ${sum}$. ${sum === 24 ? (found.size === 3 ? "كل الطرق تقع على مستقيم واحد، ومعادلته $4x + 3y = 24$." : "أنفقت كل نقودك. هل توجد طريقة أخرى؟") : sum < 24 ? `باقي معك $${24 - sum}$.` : `ينقصك $${sum - 24}$.`}`);
    said.classList.toggle("is-good", sum === 24);
    goals.check();
  };
  g.handle({ name: "P", at: () => q, move: (x, y) => { q = [x, y]; update(); } });
  g.draw(() => {
    if (found.size === 3) g.through([0, 8], [6, 0], { width: 3 });
    for (const f of found) g.dot(f.split(",").map(Number), { color: "2", r: 7 });
    g.tag(q, `$(${q[0]}, ${q[1]})$`, { at: "ne", gap: 17 });
  });
  update();
};

const standardRule = (host) => {
  let [m, c] = [fr(-2, 3), 4];
  const list = el("ol.steps.is-flat");
  const update = () => {
    const l = line(m, fr(c));
    const d = m.d;
    const [A, B, C] = standard(l);
    const mid = eqLine(line(fr(m.n), fr(c * d))).slice(4);
    const moved = eqStandard(-m.n, d, c * d);
    list.replaceChildren(...[
      ["نبدأ من", eqLine(l)],
      ...(d > 1 ? [[`نضرب كل الحدود في $${d}$`, `${d}y = ${mid}`]] : []),
      ...(m.n ? [["ننقل حد $x$ إلى طرف $y$", moved]] : []),
      ...(m.n && moved !== eqStandard(A, B, C) ? [["نقسم على العامل المشترك أو نضرب في $-1$ ليبدأ بعدد موجب", eqStandard(A, B, C)]] : []),
    ].map(([text, s]) => el("li", el("p", text), el("p.eq", `$${s}$`))));
  };
  split(host, [
    el("p", "في الصورة القياسية يجتمع $x$ و$y$ في طرف، والعدد الثابت في الطرف الآخر. ونكتبها عادةً بأعداد صحيحة دون كسور."),
    rule("Ax + By = C", ["الميل: $m = -{A|B}$", "المقطع $[x:x]$ يساوي $[x:{C|A}]$، والمقطع $[y:y]$ يساوي $[y:{C|B}]$"]),
    el("p", "من أين جاءت الإشارة السالبة؟ اعزل $y$:"),
    el("p.eq", "$By = -Ax + C$"),
    el("p.eq", "$y = -{A|B}x + {C|B}$"),
    note("إذا رأيت المعادلة على الصورة $ax + by + c = 0$، فالميل أيضًا $-{a|b}$. لكن المقطع $y$ يصبح $-{c|b}$، لأن $c$ في الطرف نفسه."),
  ], el("div.pane", el("h4", "حوّل بنفسك"),
    slider({ label: "الميل $m$", values: SLOPES, value: m, show: showSlope, on: (v) => { m = v; update(); } }).root,
    slider({ label: "المقطع $c$", values: whole(-6, 6), value: c, color: "y", on: (v) => { c = v; update(); } }).root, list));
  update();
};

const standardExample = (host) => worked(host, {
  task: "أوجد ميل المستقيم $3x - 2y = 6$ ومقطعيه، ثم ارسمه.",
  graph: { x: [-4, 6], y: [-5, 4], ratio: 0.85, label: "المستقيم 3x - 2y = 6" },
  steps: [
    ["نحدد $A$ و$B$ و$C$، ومعها إشاراتها.", "A = 3,   B = -2,   C = 6"],
    ["نوجد الميل. سالب على سالب يعطي موجبًا.", "m = -{A|B} = -{3|-2} = {3|2}"],
    ["المقطع $x$: نضع $y = 0$.", ["3x = 6", "[x:x = 2]"], (g) => cutX(g, 2, "se")],
    ["المقطع $y$: نضع $x = 0$.", ["-2y = 6", "[y:y = -3]"], (g) => cutY(g, -3, "se")],
    ["نصل بين المقطعين. من $(0, -3)$ إلى $(2, 0)$ نتحرك $2$ يمينًا و$3$ لأعلى، وهذا هو الميل الذي حسبناه.", undefined, (g) => { legs(g, [0, -3], [2, 0], false); g.line(1.5, -3, { width: 3 }); }],
  ],
});

const standardLab = (host) => {
  let [a, b, c] = [2, 3, 6];
  const real = () => a !== 0 || b !== 0;
  const l = () => fromStandard(a, b, c);
  const goals = missions([
    ["اجعل الميل يساوي $-{3|2}$ والمقطع $y$ يساوي $3$", () => real() && b && eq(l().m, fr(-3, 2)) && eq(l().c, fr(3))],
    ["اجعل الميل موجبًا", () => real() && b && l().m.n > 0],
    ["اصنع مستقيمًا رأسيًا", () => a !== 0 && b === 0],
  ]);
  const show = el("p.big");
  const calc = el("div.calc");
  const said = el("p.live");
  const set = (f) => (v) => { f(v); update(); };
  const sliders = {
    a: slider({ label: "$A$", values: whole(-12, 12), value: a, color: "x", on: set((v) => { a = v; }) }),
    b: slider({ label: "$B$", values: whole(-12, 12), value: b, color: "y", on: set((v) => { b = v; }) }),
    c: slider({ label: "$C$", values: whole(-24, 24), value: c, on: set((v) => { c = v; }) }),
  };
  const double = btn("اضرب كل الأعداد في $2$", () => { a *= 2; b *= 2; c *= 2; sliders.a.set(a); sliders.b.set(b); sliders.c.set(c); update(); say(said, "تغيّرت الأعداد كلها والمستقيم لم يتحرّك. ضرب الطرفين في العدد نفسه يعطي المعادلة نفسها."); }, "quiet");
  const g = lab(host, {
    graph: { label: "الصورة القياسية" },
    side: [el("p", "غيّر الأعداد الثلاثة. ماذا يحدث للمستقيم إذا غيّرت $C$ وحده؟"), show, sliders.a.root, sliders.b.root, sliders.c.root, calc, el("div.row", double), said, goals.root],
  });
  const update = () => {
    double.disabled = Math.abs(a) > 6 || Math.abs(b) > 6 || Math.abs(c) > 12;
    say(said, !b && real() ? "اختفى $y$ من المعادلة، فالمستقيم رأسي." : !a && real() ? "اختفى $x$ من المعادلة، فالمستقيم أفقي." : "");
    if (!real()) { say(show, `$0 = ${c}$`); calc.replaceChildren(el("p", "لا بد من وجود $x$ أو $y$ ليكون عندنا مستقيم.")); g.paint(); return; }
    say(show, `$${eqStandard(a, b, c)}$`);
    calc.replaceChildren(...pairs([
      ["الميل", b ? `$-{${a}|${b}}${S(l().m) === `-{${a}|${b}}` ? "" : ` = ${S(l().m)}`}$` : "غير معرّف"],
      ["المقطع $x$", a ? `$[x:${S(fr(c, a))}]$` : "لا يوجد"], ["المقطع $y$", b ? `$[y:${S(fr(c, b))}]$` : "لا يوجد"],
      ["الصورة الأخرى", `$${eqLine(l())}$`],
    ]));
    g.paint();
    goals.check();
  };
  g.draw(() => {
    if (!real()) return;
    drawLine(g, l());
    if (a) g.dot([c / a, 0], { color: "x", r: 7 });
    if (b) g.dot([0, c / b], { color: "y", r: 7 });
  });
  update();
};

const standardLesson = {
  id: "standard", name: "الصورة القياسية", lead: "المستقيم نفسه يمكن أن تُكتب معادلته بأكثر من شكل. تعلّم أن تنتقل بينها.",
  parts: [
    ["الفكرة", "معك $24$ جنيهًا", shop],
    ["القاعدة", "$x$ و$y$ في طرف واحد", standardRule],
    ["مثال محلول", "الميل والمقطعان", standardExample],
    ["المعمل", "ثلاثة أعداد ومستقيم", standardLab],
    ["أخطاء شائعة", "أين الخطأ؟", (host) => host.append(el("div.spots",
      spot({ task: "أوجد ميل المستقيم $5x + 2y = 8$:", lines: ["A = 5,   B = 2", "m = {A|B}", "m = {5|2}"], wrong: 1, why: "عندما ننقل $Ax$ إلى الطرف الآخر تتغيّر إشارته، ومن هنا تأتي الإشارة السالبة.", fix: "m = -{A|B} = -{5|2}" }),
      spot({ task: "اكتب $4x - 2y = 10$ على الصورة $y = mx + c$:", lines: ["-2y = -4x + 10", "y = 2x + 10", "m = 2,   c = 10"], wrong: 1, why: "قُسم حد $x$ على $-2$ ولم يُقسم العدد $10$.", fix: "y = 2x - 5" })))],
  ],
};

/* --------------------------------------------------------------- drawing */

const nails = (host) => {
  let [a, b] = [[-4, -2], [3, 2]];
  const said = el("p.live.is-strong");
  const goals = missions([["مرّر الخيط بالنجمتين معًا", () => !(a[0] === b[0] && a[1] === b[1]) && [[-3, 4], [6, -2]].every((s) => Math.abs((b[0] - a[0]) * (s[1] - a[1]) - (b[1] - a[1]) * (s[0] - a[0])) < 1e-9)]]);
  const g = lab(host, {
    graph: { label: "خيط مشدود بين مسمارين" },
    side: [el("p", "شد خيطًا بين مسمارين. لا يوجد إلا وضع واحد للخيط. لهذا تكفي نقطتان لرسم أي مستقيم."), el("p", "حرّك المسمارين حتى يمر الخيط بالنجمتين. لا تضعهما على النجمتين فقط، فهناك أماكن أخرى كثيرة."), said, goals.root],
  });
  const update = () => { say(said, a[0] === b[0] && a[1] === b[1] ? "مسمار واحد لا يكفي. الخيط يمكن أن يدور حوله." : `$A${pt(...a)}$  و  $B${pt(...b)}$`); goals.check(); };
  g.handle({ name: "A", at: () => a, move: (x, y) => { a = [x, y]; update(); } });
  g.handle({ name: "B", at: () => b, move: (x, y) => { b = [x, y]; update(); } });
  g.draw(() => {
    g.through(a, b, { width: 1.8, opacity: 0.4, dash: "5 6" });
    g.seg(a, b, { width: 3 });
    g.star([-3, 4]);
    g.star([6, -2]);
    g.tag(a, "$A$", { at: "nw", gap: 17 });
    g.tag(b, "$B$", { at: "nw", gap: 17 });
  });
  update();
};

const waysPart = (host) => {
  const LINES = [["y = 2x - 3", line(fr(2), fr(-3))], ["y = -{1|2}x + 2", line(fr(-1, 2), fr(2))], ["2x + 3y = 6", line(fr(-2, 3), fr(2))]];
  let [which, way, shown] = [0, "table", 0];
  const list = el("ol.steps");
  const next = btn("الخطوة التالية", () => { shown += 1; update(); }, "main");
  const again = btn("من البداية", () => { shown = 0; update(); }, "quiet");
  const words = el("p.hint");
  const TIPS = { table: "تصلح لأي معادلة. اختر قيم $x$ التي تعطي أعدادًا صحيحة.", slope: "الأسرع عندما تكون المعادلة على الصورة $y = mx + c$.", cuts: "الأسرع عندما تكون المعادلة على الصورة $Ax + By = C$." };
  const steps = () => {
    const [src, l] = LINES[which];
    const d = l.m.d;
    const all = (g) => drawLine(g, l);
    const dot = (x, color = "ink") => (g) => { const q = [x, val(yAt(l, x))]; g.dot(q, { color, r: 6.5 }); g.tag(q, `$${pt(...q)}$`, { at: l.m.n > 0 ? "se" : "ne" }); };
    if (way === "table") {
      return [...[0, d, -d].map((x, i) => [i === 2 ? "نقطة ثالثة نتأكد بها." : `نختار $x = ${x}$.`, `x = [x:${x}]  ⇒  y = [y:${S(yAt(l, x))}]`, dot(x)]), ["النقاط الثلاث على استقامة واحدة، فنرسم المستقيم.", undefined, all]];
    }
    if (way === "slope") {
      const b = [d, val(yAt(l, d))];
      return [...(which === 2 ? [["نعزل $y$ أولًا.", eqLine(l)]] : []), ["نضع المقطع $y$.", `(0, [y:${l.c.n}])`, (g) => cutY(g, l.c.n, "nw")],
        [`الميل $${S(l.m)}$: نتحرك $${d}$ يمينًا و$${Math.abs(l.m.n)}$ ${l.m.n > 0 ? "لأعلى" : "لأسفل"}.`, pt(...b), (g) => { legs(g, [0, l.c.n], b); g.dot(b); }], ["نصل بين النقطتين ونمد المستقيم.", undefined, all]];
    }
    const x = xCut(l);
    return [["نضع $y = 0$ لنجد المقطع $x$.", `[x:x = ${S(x)}]`, (g) => cutX(g, val(x))], ["نضع $x = 0$ لنجد المقطع $y$.", `[y:y = ${l.c.n}]`, (g) => cutY(g, l.c.n, "nw")], [`نصل بين المقطعين. هذا هو المستقيم $${src}$.`, undefined, all]];
  };
  const g = lab(host, {
    graph: { x: [-7, 7], y: [-6, 6], label: "طرق رسم المستقيم" },
    side: [
      choose(LINES.map(([s], i) => [i, `$${s}$`]), 0, (v) => { which = Number(v); shown = 0; update(); }, "المعادلة").root,
      choose([["table", "جدول قيم"], ["slope", "الميل والمقطع"], ["cuts", "المقطعان"]], way, (v) => { way = v; shown = 0; update(); }, "الطريقة").root,
      words, list, el("div.row", next, again),
    ],
  });
  const update = () => {
    const s = steps();
    say(words, TIPS[way]);
    list.replaceChildren(...s.slice(0, shown + 1).map(([text, maths], i) => { const li = el("li", el("p", text), maths ? el("p.eq", `$${maths}$`) : null); li.classList.toggle("is-now", i === shown); return li; }));
    next.hidden = shown === s.length - 1;
    again.hidden = shown === 0;
    g.paint();
  };
  g.draw(() => steps().slice(0, shown + 1).forEach(([, , draw]) => draw?.(g)));
  update();
};

const specials = (host) => {
  let [up, k] = [false, 3];
  const pic = el("div");
  const show = el("p.big");
  const said = el("p.live");
  const pts = [-4, 0, 2, 5];
  const update = () => {
    say(show, up ? `$x = [x:${k}]$` : `$y = [y:${k}]$`);
    say(said, up ? `كل النقاط إحداثيها $x$ يساوي $${k}$. الميل غير معرّف.${k ? "" : " وهذا هو محور $y$ نفسه."}` : `كل النقاط إحداثيها $y$ يساوي $${k}$. الميل $0$.${k ? "" : " وهذا هو محور $x$ نفسه."}`);
    g.paint();
  };
  split(host, [
    el("p", "إذا ظهر في المعادلة متغيّر واحد فقط، فالمستقيم أفقي أو رأسي. لا تحتاج إلى حساب، اسأل فقط: أي إحداثي ثابت؟"),
    el("ul.facts", el("li", el("b", "$y = b$"), el("span", "أفقي ويوازي محور $x$")), el("li", el("b", "$x = a$"), el("span", "رأسي ويوازي محور $y$"))),
    note("الاسم يخدع: المستقيم $x = 3$ ليس موازيًا لمحور $x$، بل يقطعه عند $3$."),
  ], [pic, el("div.under", show, choose([["", "$y = b$"], ["up", "$x = a$"]], "", (v) => { up = Boolean(v); update(); }, "نوع المستقيم").root,
    slider({ label: "العدد", values: whole(-4, 4), value: k, on: (v) => { k = v; update(); } }).root, said)]);
  const g = new Graph(pic, { x: [-6, 6], y: [-5, 5], label: "مستقيم أفقي أو رأسي" });
  g.draw(() => {
    drawLine(g, up ? vertical(fr(k)) : line(fr(0), fr(k)));
    for (const v of up ? [-3, 1, 4] : pts) { const q = up ? [k, v] : [v, k]; g.dot(q); g.tag(q, `$${pt(...q)}$`, { at: up ? "e" : "n" }); }
  });
  update();
};

const drawLab = (host) => {
  const box = el("div.practice.is-plain");
  host.append(el("p", "معادلة جديدة كل مرة. اختر أسهل طريقة لك، وضع $A$ و$B$ على المستقيم."), box);
  let k = 0;
  const fresh = () => {
    const more = btn("معادلة جديدة", () => { k += 1; fresh(); }, "main");
    more.hidden = true;
    const body = el("div");
    box.replaceChildren(body, el("div.row.practice-foot", more));
    ask(body, plotQuestions[k % plotQuestions.length](), () => { more.hidden = false; });
  };
  fresh();
};

const drawing = {
  id: "drawing", name: "رسم المستقيم من معادلته", lead: "ثلاث طرق للرسم. كلها تعطي المستقيم نفسه، فاختر أسهلها.",
  parts: [
    ["الفكرة", "خيط ومسماران", nails],
    ["الطرق", "ثلاث طرق للرسم", waysPart],
    ["حالات خاصة", "المستقيم الأفقي والرأسي", specials],
    ["المعمل", "ارسم أنت", drawLab],
    ["أخطاء شائعة", "أين الخطأ؟", (host) => host.append(el("div.spots",
      spot({ task: "جدول قيم للمستقيم $y = -2x + 1$:", lines: ["x = 0  ⇒  y = 1", "x = 1  ⇒  y = -1", "x = -1  ⇒  y = -1"], wrong: 2, why: "سالب في سالب يعطي موجبًا. لو رسمت النقاط الثلاث لما وقعت على استقامة واحدة، ولهذا نأخذ نقطة ثالثة.", fix: "y = -2 * (-1) + 1 = 3" }),
      spot({ task: "ارسم $y = {2|3}x + 1$ من المقطع والميل:", lines: ["(0, 1)", "(0 + 2, 1 + 3)", "(2, 4)"], wrong: 1, why: "المقام هو الحركة الأفقية، والبسط هو الحركة الرأسية. نتحرك $3$ يمينًا و$2$ لأعلى.", fix: "(0 + [x:3], 1 + [y:2]) = (3, 3)" })))],
  ],
};

export const UNIT2 = [intercepts, equation, point, standardLesson, drawing];
