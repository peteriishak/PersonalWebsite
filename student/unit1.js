// Unit 1: the slope, parallel lines and perpendicular lines.
// A lesson is a list of parts: [name in the menu, title, build(host)]. The exercises are added by app.js.

import { Graph, drawLine } from "./graph.js";
import { P, S, crossing, div, eq, eqLine, fr, line, mul, neg, p, pt, relation, slope, through, val, withSlope } from "./math.js";
import { btn, choose, el, lab, missions, note, rule, say, slider, split, spot, tween, whole, worked } from "./ui.js";

export const SLOPES = [fr(-4), fr(-3), fr(-2), fr(-3, 2), fr(-1), fr(-2, 3), fr(-1, 2), fr(-1, 3), fr(0), fr(1, 3), fr(1, 2), fr(2, 3), fr(1), fr(3, 2), fr(2), fr(3), fr(4)];
export const showSlope = (m) => `$${S(m)}$`;

/** The two legs from A to B, blue across and orange up */
export const legs = (g, [x1, y1], [x2, y2], text = true) => {
  if (x1 !== x2) g.arrow([x1, y1], [x2, y1], { color: "x" });
  if (y1 !== y2) g.arrow([x2, y1], [x2, y2], { color: "y" });
  if (!text) return;
  if (x1 !== x2) g.tag([(x1 + x2) / 2, y1], `$${x2 - x1}$`, { color: "x", at: y2 >= y1 ? "s" : "n", cls: "is-big" });
  if (y1 !== y2) g.tag([x2, (y1 + y2) / 2], `$${y2 - y1}$`, { color: "y", at: x2 >= x1 ? "e" : "w", cls: "is-big" });
};
/** m = (y2 - y1)/(x2 - x1), with the numbers in */
const slopeLine = ([x1, y1], [x2, y2]) => {
  const [dx, dy] = [x2 - x1, y2 - y1];
  const m = slope([x1, y1], [x2, y2]);
  return [`m = {[y:${y2} - ${p(y1)}]|[x:${x2} - ${p(x1)}]}`, `m = {[y:${dy}]|[x:${dx}]}${m && (m.n !== dy || m.d !== dx) ? ` = ${S(m)}` : ""}`];
};
const samePlace = (a, b) => a[0] === b[0] && a[1] === b[1];

/* ----------------------------------------------------------------- slope */

const rampPart = (host) => {
  let [rise, run, ball, stop] = [2, 6, 1, null];
  const found = new Set();
  const m = () => fr(rise, run);
  const big = el("p.big");
  const said = el("p.live");
  const goals = missions([
    ["اجعل الميل أكبر من $1$", () => val(m()) > 1],
    ["اصنع ميلًا يساوي ${1|2}$ بمقاسين مختلفين", () => { if (eq(m(), fr(1, 2))) found.add(run); return found.size > 1; }],
  ]);
  const update = () => {
    stop?.();
    ball = 1;
    say(big, `$m = {[y:${rise}]|[x:${run}]}${m().n !== rise ? ` = ${S(m())}` : ""}$`);
    say(said, rise > run ? "المطلع شديد الانحدار. الارتفاع أكبر من المسافة الأفقية." : rise === run ? "ترتفع خطوة مقابل كل خطوة أفقية." : "المطلع هادئ. الارتفاع أصغر من المسافة الأفقية.");
    g?.paint();
    goals.check();
  };
  const roll = btn("اترك الكرة", () => {
    stop?.();
    const size = Math.hypot(rise, run);
    const seconds = size * Math.sqrt(2 / (12.5 * rise));
    const start = performance.now();
    let id;
    const tick = (now) => {
      const at = (now - start) / 1000;
      ball = Math.max(0, 1 - (at / seconds) ** 2);
      g.paint();
      if (ball > 0) id = requestAnimationFrame(tick);
      else say(said, `وصلت الكرة بعد $${seconds.toFixed(1)}$ ثانية. غيّر المطلع وقارن.`);
    };
    id = requestAnimationFrame(tick);
    stop = () => cancelAnimationFrame(id);
  }, "main");
  let g;
  g = lab(host, {
    graph: { x: [0, 11.5], y: [-0.9, 6.4], bare: true, label: "مطلع وكرة" },
    side: [
      el("p", "الميل يقيس شدة الانحدار. غيّر الارتفاع والمسافة، ثم اترك الكرة. متى تنزل أسرع؟"),
      slider({ label: "الارتفاع", values: whole(1, 5), value: rise, color: "y", on: (v) => { rise = v; update(); } }).root,
      slider({ label: "المسافة الأفقية", values: whole(2, 9), value: run, color: "x", on: (v) => { run = v; update(); } }).root,
      big, said, el("div.row", roll), goals.root,
    ],
  });
  g.draw(() => {
    const [a, b, c] = [[1.1, 0.3], [1.1 + run, 0.3], [1.1 + run, 0.3 + rise]];
    g.seg([0, 0.3], [11.5, 0.3], { width: 1.5, opacity: 0.35 });
    g.area([a, b, c], { color: "ink", opacity: 0.09 });
    g.seg(a, c, { width: 4 });
    g.arrow(a, b, { color: "x" });
    g.arrow(b, c, { color: "y" });
    g.tag([(a[0] + b[0]) / 2, 0.3], `$${run}$`, { color: "x", at: "s", cls: "is-big", gap: 5 });
    g.tag([b[0], 0.3 + rise / 2], `$${rise}$`, { color: "y", at: "e", cls: "is-big" });
    const size = Math.hypot(rise, run);
    const lift = 11 / g.ux;
    g.dot([a[0] + run * ball - (rise / size) * lift, a[1] + rise * ball + (run / size) * lift], { r: 9.5 });
  });
  update();
};

const slopeRule = (host) => {
  let [at, size] = [-2, 1];
  const live = el("p.big");
  const pic = el("div");
  const show = () => { say(live, `$m = {[y:${2 * size}]|[x:${size}]} = 2$`); g.paint(); };
  split(host, [
    el("p", "الميل عدد واحد يخبرك كم يتغيّر $y$ كلما زاد $x$ بمقدار $1$. نرمز له بالحرف $m$."),
    rule("m = {[y:y_2 - y_1]|[x:x_2 - x_1]}", ["فوق: **التغيّر الرأسي**، أي فرق $[y:y]$", "تحت: **التغيّر الأفقي**، أي فرق $[x:x]$"]),
    note("في كل الدروس، **الأزرق** للحركة الأفقية $[x:x]$ و**البرتقالي** للحركة الرأسية $[y:y]$."),
    el("p", "حرّك المثلث على المستقيم وغيّر حجمه. تتغيّر الأرقام، ولا يتغيّر الميل. لهذا يمكنك أن تختار أي نقطتين على المستقيم."),
  ], [pic, el("div.under", live,
    slider({ label: "مكان المثلث", values: whole(-2, 1), value: at, on: (v) => { at = v; show(); } }).root,
    slider({ label: "حجم المثلث", values: whole(1, 3), value: size, on: (v) => { size = v; show(); } }).root)]);
  const g = new Graph(pic, { x: [-5, 6], y: [-5, 7], ratio: 0.82, label: "مستقيم ميله 2" });
  g.draw(() => {
    const y = (x) => 2 * x - 0;
    const [a, b] = [[at, y(at)], [at + size, y(at + size)]];
    g.line(2, 0, { width: 3 });
    g.area([a, [b[0], a[1]], b], { color: "ink", opacity: 0.07 });
    legs(g, a, b);
    g.dot(a);
    g.dot(b);
  });
  show();

  const kinds = [["ميل موجب", "يصعد نحو اليمين", [-4, -2], [4, 2]], ["ميل سالب", "ينزل نحو اليمين", [-4, 2], [4, -2]], ["ميل يساوي $0$", "أفقي، لا يصعد ولا ينزل", [-4, 1.5], [4, 1.5]], ["ميل غير معرّف", "رأسي، والقسمة على $0$ غير ممكنة", [1.5, -3], [1.5, 3]]];
  const four = el("div.four");
  host.append(el("h4", "أربعة أنواع من الميل"), four);
  for (const [name, text, a, b] of kinds) {
    const card = el("figure");
    four.append(card);
    new Graph(card, { x: [-4, 4], y: [-3, 3], mini: true }).draw((v) => v.through(a, b, { width: 3 }));
    card.append(el("figcaption", el("b", name), el("span", text)));
  }
};

const slopeExample = (host) => {
  const [a, b] = [[-1, 4], [2, -2]];
  worked(host, {
    task: "أوجد ميل المستقيم المار بالنقطتين $A(-1, 4)$ و$B(2, -2)$.",
    graph: { x: [-5, 6], y: [-4, 6], ratio: 0.85, label: "المستقيم AB" },
    steps: [
      ["نسمّي إحداثيات النقطتين. أي واحدة منهما يمكن أن تكون الأولى.", ["[x:x_1] = -1,  [y:y_1] = 4", "[x:x_2] = 2,  [y:y_2] = -2"], (g) => { g.dot(a); g.dot(b); g.tag(a, "$A(-1, 4)$", { at: "ne" }); g.tag(b, "$B(2, -2)$", { at: "se" }); }],
      ["نحسب التغيّر الرأسي.", "[y:y_2 - y_1] = -2 - 4 = [y:-6]", (g) => { g.arrow([2, 4], [2, -2], { color: "y" }); g.tag([2, 1], "$-6$", { color: "y", at: "e", cls: "is-big" }); }],
      ["نحسب التغيّر الأفقي. طرح عدد سالب يصبح جمعًا.", "[x:x_2 - x_1] = 2 - (-1) = [x:3]", (g) => { g.arrow([-1, 4], [2, 4], { color: "x" }); g.tag([0.9, 4], "$3$", { color: "x", at: "s", cls: "is-big" }); }],
      ["نقسم: الرأسي على الأفقي.", "m = {[y:-6]|[x:3]} = -2", (g) => g.through(a, b, { width: 3 })],
      ["نتأكد من الرسم. المستقيم ينزل نحو اليمين، فالميل سالب كما وجدنا. وكل خطوة يمينًا تنزل خطوتين."],
    ],
  });
};

const slopeLab = (host) => {
  let [a, b] = [[-3, -1], [2, 2]];
  const goal = (f) => () => !samePlace(a, b) && f(slope(a, b));
  const goals = missions([
    ["اجعل الميل يساوي $2$", goal((m) => m && eq(m, fr(2)))],
    ["اجعل الميل يساوي $-{1|2}$", goal((m) => m && eq(m, fr(-1, 2)))],
    ["اجعل الميل يساوي $0$", goal((m) => m && m.n === 0)],
    ["اجعل الميل غير معرّف", goal((m) => !m)],
  ]);
  const calc = el("div.calc");
  const said = el("p.live");
  const g = lab(host, { graph: { label: "حرّك النقطتين A وB" }, side: [el("p", "اسحب $A$ أو $B$ وراقب كيف يُحسب الميل."), calc, said, goals.root] });
  const update = () => {
    const m = slope(a, b);
    if (samePlace(a, b)) { calc.replaceChildren(el("p.big", "$m = ?$")); say(said, "النقطتان في مكان واحد. نحتاج إلى نقطتين مختلفتين."); return; }
    calc.replaceChildren(el("p.eq", `$${slopeLine(a, b)[0]}$`), el("p.big", `$${slopeLine(a, b)[1]}$`));
    say(said, !m ? "المستقيم رأسي. فرق $x$ يساوي $0$، ولا يمكن القسمة على $0$، فالميل غير معرّف." : m.n === 0 ? "المستقيم أفقي. $y$ لا يتغيّر، فالميل $0$." : `المستقيم ${m.n > 0 ? "يصعد" : "ينزل"} نحو اليمين. كلما تحرّكت $${m.d}$ يمينًا ${m.n > 0 ? "صعدت" : "نزلت"} $${Math.abs(m.n)}$.`);
    goals.check();
  };
  g.handle({ name: "A", at: () => a, move: (x, y) => { a = [x, y]; update(); } });
  g.handle({ name: "B", at: () => b, move: (x, y) => { b = [x, y]; update(); } });
  g.draw(() => {
    if (!samePlace(a, b)) { g.through(a, b, { width: 3 }); legs(g, a, b); }
    g.tag(a, `$A${pt(...a)}$`, { at: a[1] <= b[1] ? "sw" : "nw", gap: 17 });
    g.tag(b, `$B${pt(...b)}$`, { at: b[1] >= a[1] ? "ne" : "se", gap: 17 });
  });
  update();
};

const slope1 = {
  id: "slope", name: "ميل الخط المستقيم", lead: "كم نصعد أو ننزل كلما تحرّكنا خطوة إلى اليمين؟ رقم واحد يجيب.",
  parts: [
    ["الفكرة", "أي مطلع أشد انحدارًا؟", rampPart],
    ["القاعدة", "الرأسي على الأفقي", slopeRule],
    ["مثال محلول", "من نقطتين إلى الميل", slopeExample],
    ["المعمل", "اصنع الميل الذي تريده", slopeLab],
    ["أخطاء شائعة", "أين الخطأ؟", (host) => host.append(el("div.spots",
      spot({ task: "ميل المستقيم المار بالنقطتين $A(2, 1)$ و$B(5, 7)$:", lines: ["m = {5 - 2|7 - 1}", "m = {3|6}", "m = {1|2}"], wrong: 0, why: "وُضع فرق $[x:x]$ فوق. نقرأ النقطة $(x, y)$ فيأتي $x$ أولًا، لذلك يسهل أن نبدأ به. لكن الميل يسأل: كم صعدنا؟ فيكون فرق $[y:y]$ فوق.", fix: "m = {[y:7 - 1]|[x:5 - 2]} = {6|3} = 2" }),
      spot({ task: "ميل المستقيم المار بالنقطتين $A(3, -2)$ و$B(1, 4)$:", lines: ["m = {4 - (-2)|1 - 3}", "m = {4 - 2|1 - 3}", "m = {2|-2} = -1"], wrong: 1, why: "ضاعت إشارة العدد السالب. طرح $-2$ يعني أن نضيف $2$. اكتب القوسين دائمًا حول العدد السالب.", fix: "m = {4 + 2|1 - 3} = {6|-2} = -3" })))],
  ],
};

/* -------------------------------------------------------------- parallel */

const rails = (host) => {
  let [m2, c2] = [fr(1), fr(-2)];
  const l1 = line(fr(1, 2), fr(2));
  const values = [fr(0), fr(1, 4), fr(1, 3), fr(2, 5), fr(1, 2), fr(3, 5), fr(2, 3), fr(3, 4), fr(1)];
  const said = el("p.live.is-strong");
  const goals = missions([["اجعل القضيبين لا يلتقيان أبدًا", () => relation(l1, line(m2, c2)) === "parallel"], ["اجعلهما يلتقيان خارج الرسم", () => { const c = crossing(l1, line(m2, c2)); return c && Math.abs(val(c[0])) > 10; }]]);
  const g = lab(host, {
    graph: { x: [-10, 10], y: [-6, 8], ratio: 0.7, label: "مستقيمان" },
    side: [
      el("p", "قضيبا القطار لهما الانحدار نفسه، فتبقى المسافة بينهما ثابتة. غيّر ميل القضيب الثاني وابحث عن مكان التقائه بالأول."),
      el("p.eq", "$m_1 = {1|2}$"),
      slider({ label: "ميل القضيب الثاني $m_2$", values, value: m2, color: "2", show: showSlope, on: (v) => { m2 = v; update(); } }).root,
      slider({ label: "ارتفاع القضيب الثاني", values: whole(-4, 1), value: -2, color: "2", on: (v) => { c2 = fr(v); update(); } }).root,
      said, goals.root,
    ],
  });
  const update = () => {
    const at = crossing(l1, line(m2, c2));
    const inside = at && Math.abs(val(at[0])) <= 10 && val(at[1]) <= 8 && val(at[1]) >= -6;
    say(said, !at ? "الميلان متساويان. لا يلتقيان مهما امتدّا." : inside ? `يلتقيان عند $(${S(at[0])}, ${S(at[1])})$.` : `سيلتقيان خارج الرسم، عندما $x = ${S(at[0])}$.`);
    g.paint();
    goals.check();
  };
  g.draw(() => {
    const l2 = line(m2, c2);
    drawLine(g, l1, { name: "$L_1$", along: 0.06, side: "nw" });
    drawLine(g, l2, { name: "$L_2$", color: "2", along: 0.12, side: "se" });
    const at = crossing(l1, l2);
    if (at) g.dot(at.map(val), { color: "y", r: 7 });
    else for (const x of [-7, -3, 1, 5]) { g.seg([x, x / 2 + 2], [x, x / 2 + c2.n], { color: "x", width: 1.8, dash: "4 4" }); }
  });
  update();
};

const parallelRule = (host) => {
  const pic = el("div");
  let up = 3;
  split(host, [
    el("p", "المستقيمان المتوازيان لا يلتقيان، لأنهما يصعدان أو ينزلان بالمعدّل نفسه. وهذا المعدّل هو الميل."),
    rule("L_1 // L_2  ⇔  m_1 = m_2", ["إذا توازى المستقيمان، فميلاهما متساويان", "وإذا تساوى الميلان، فالمستقيمان متوازيان"]),
    note("كل المستقيمات الرأسية متوازية أيضًا، مع أن ميلها غير معرّف."),
    note("إذا تساوى الميلان وكانت بين المستقيمين نقطة مشتركة، فهما مستقيم واحد. نقول إنهما **منطبقان**."),
  ], [pic, el("div.under", slider({ label: "حرّك المستقيم الثاني لأعلى ولأسفل", values: whole(-4, 4), value: up, color: "2", on: (v) => { up = v; g.paint(); } }).root)]);
  const g = new Graph(pic, { x: [-6, 6], y: [-6, 6], ratio: 0.86, label: "مستقيمان متوازيان" });
  g.draw(() => {
    const y = (x) => (2 * x) / 3;
    g.line(2 / 3, 0, { width: 3 });
    legs(g, [-3, -2], [0, 0]);
    if (up) { g.line(2 / 3, up, { width: 3, color: "2" }); legs(g, [0, up], [3, up + 2]); }
    g.tag([4.6, y(4.6)], up ? "$L_1$" : "منطبقان", { at: "se" });
    if (up) g.tag([-4.6, y(-4.6) + up], "$L_2$", { at: "nw", color: "2" });
  });
};

const parallelExample = (host) => {
  const [a, b, c, d] = [[-3, -1], [1, 1], [-2, 2], [4, 5]];
  worked(host, {
    task: "$A(-3, -1)$، $B(1, 1)$، $C(-2, 2)$، $D(4, 5)$. أثبت أن $AB // CD$.",
    graph: { x: [-6, 6], y: [-3, 7], ratio: 0.8, label: "المستقيمان AB وCD" },
    base: (g) => { [[a, "A", "se"], [b, "B", "se"], [c, "C", "nw"], [d, "D", "nw"]].forEach(([q, n, at]) => { g.dot(q); g.tag(q, `$${n}$`, { at }); }); },
    steps: [
      ["نوجد ميل $AB$.", "m_1 = {[y:1 - (-1)]|[x:1 - (-3)]} = {2|4} = {1|2}", (g) => g.through(a, b, { width: 3 })],
      ["نوجد ميل $CD$.", "m_2 = {[y:5 - 2]|[x:4 - (-2)]} = {3|6} = {1|2}", (g) => g.through(c, d, { width: 3, color: "2" })],
      ["نقارن الميلين. هما متساويان مع أن طول $AB$ يختلف عن طول $CD$.", "m_1 = m_2 = {1|2}"],
      ["المستقيمان متوازيان.", "AB // CD"],
    ],
  });
};

/** Four points, two lines, and what they are to each other */
const parallelLab = (host) => {
  const q = { A: [-5, -3], B: [-1, -1], C: [1, -3], D: [4, 3] };
  const ok = () => !samePlace(q.A, q.B) && !samePlace(q.C, q.D);
  const kind = () => (ok() ? relation(through(q.A, q.B), through(q.C, q.D)) : "");
  const goals = missions([
    ["اجعل $AB // CD$ بتحريك $D$ فقط أو $C$ فقط", () => kind() === "parallel"],
    ["اجعلهما متوازيين وميلهما سالب", () => kind() === "parallel" && slope(q.A, q.B)?.n < 0],
    ["ضع النقاط الأربع على مستقيم واحد", () => kind() === "same"],
  ]);
  const calc = el("div.calc");
  const said = el("p.live.is-strong");
  const g = lab(host, { graph: { label: "أربع نقاط ومستقيمان" }, side: [el("p", "كل النقاط تتحرّك. غيّر أي نقطة، ثم أصلح التوازي بنقطة أخرى."), calc, said, goals.root] });
  const update = () => {
    const [m1, m2] = [slope(q.A, q.B), slope(q.C, q.D)];
    const show = (m) => (m ? `$${S(m)}$` : "غير معرّف");
    calc.replaceChildren(el("p.pairs", el("span", "ميل $AB$"), el("b", show(m1))), el("p.pairs.is-2", el("span", "ميل $CD$"), el("b", show(m2))));
    say(said, { parallel: "الميلان متساويان. $AB // CD$", same: "الميلان متساويان، والمستقيمان منطبقان.", "": "نقطتان في مكان واحد. باعد بينهما." }[kind()] || "الميلان مختلفان، فالمستقيمان يتقاطعان.");
    said.classList.toggle("is-good", ["parallel", "same"].includes(kind()));
    goals.check();
  };
  for (const n of "ABCD") g.handle({ name: n, color: "AB".includes(n) ? "ink" : "2", at: () => q[n], move: (x, y) => { q[n] = [x, y]; update(); } });
  g.draw(() => {
    g.through(q.A, q.B, { width: 3 });
    g.through(q.C, q.D, { width: 3, color: "2" });
    for (const n of "ABCD") g.tag(q[n], `$${n}$`, { at: "nw", gap: 17, color: "AB".includes(n) ? "ink" : "2" });
  });
  update();
};

const threePoints = (host) => {
  const [a, b] = [[-6, -3], [-2, -1]];
  let c = [3, 4];
  const seen = new Set();
  const good = () => { const m = slope(b, c); return m && eq(m, fr(1, 2)); };
  const goals = missions([["ضع $C$ على استقامة $A$ و$B$", good], ["جد مكانًا آخر لها على المستقيم نفسه", () => { if (good()) seen.add(c.join()); return seen.size > 1; }]]);
  const calc = el("div.calc");
  const said = el("p.live.is-strong");
  const g = lab(host, {
    graph: { label: "ثلاث نقاط" },
    side: [el("p", "كيف تعرف أن ثلاث نقاط تقع على مستقيم واحد دون أن ترسم؟ قارن ميل $AB$ بميل $BC$. إذا تساويا، والنقطة $B$ مشتركة، فالنقاط على استقامة واحدة."), calc, said, goals.root],
  });
  const update = () => {
    const m = samePlace(b, c) ? null : slope(b, c);
    calc.replaceChildren(el("p.pairs", el("span", "ميل $AB$"), el("b", "${1|2}$")), el("p.pairs.is-2", el("span", "ميل $BC$"), el("b", m ? `$${S(m)}$` : samePlace(b, c) ? "؟" : "غير معرّف")));
    say(said, good() ? "النقاط الثلاث على استقامة واحدة." : "المسار ينكسر عند $B$، فالنقاط ليست على استقامة واحدة.");
    said.classList.toggle("is-good", Boolean(good()));
    goals.check();
  };
  g.handle({ name: "C", color: "2", at: () => c, move: (x, y) => { c = [x, y]; update(); } });
  g.draw(() => {
    g.through(a, b, { width: 1.5, dash: "5 6", opacity: 0.4 });
    g.seg(a, b, { width: 3.5 });
    g.seg(b, c, { width: 3.5, color: "2" });
    g.dot(a); g.dot(b);
    g.tag(a, "$A$", { at: "nw" }); g.tag(b, "$B$", { at: "nw" }); g.tag(c, `$C${pt(...c)}$`, { at: "ne", gap: 17, color: "2" });
  });
  update();
};

const parallel = {
  id: "parallel", name: "المستقيمان المتوازيان", lead: "قضيبا القطار لا يلتقيان أبدًا. السر في رقم واحد مشترك بينهما.",
  parts: [
    ["الفكرة", "متى لا يلتقي مستقيمان؟", rails],
    ["القاعدة", "الميل نفسه", parallelRule],
    ["مثال محلول", "إثبات التوازي", parallelExample],
    ["المعمل", "أصلح التوازي", parallelLab],
    ["تطبيق", "ثلاث نقاط على استقامة واحدة", threePoints],
    ["أخطاء شائعة", "أين الخطأ؟", (host) => host.append(el("div.spots",
      spot({ task: "هل $AB // CD$؟ حيث $A(0, 1)$، $B(2, 5)$، $C(1, 6)$، $D(3, 2)$:", lines: ["m_1 = {5 - 1|2 - 0} = 2", "m_2 = {2 - 6|3 - 1} = -2", "m_1 = m_2", "AB // CD"], wrong: 2, why: "$2$ و$-2$ ليسا متساويين. العددان متشابهان، لكن الإشارة تغيّر الاتجاه: الأول يصعد والثاني ينزل، فيتقاطعان.", fix: "2 ≠ -2" }),
      spot({ task: "المستقيمان متوازيان، والثاني يمر بالنقطتين $(1, 2)$ و$(4, k)$، و$m_1 = 2$. أوجد $k$:", lines: ["{k - 2|4 - 1} = 2", "k - 2 = 2 * 3", "k = 6 - 2", "k = 4"], wrong: 2, why: "عند نقل $-2$ إلى الطرف الآخر تتغيّر إشارته. نضيف $2$ إلى الطرفين.", fix: "k = 6 + 2 = 8" })))],
  ],
};

/* --------------------------------------------------------- perpendicular */

const turnPart = (host) => {
  let [rise, run, angle, stop] = [2, 3, 0, null];
  const big = el("div.turn");
  const said = el("p.live");
  const turn = btn("أدر المثلث ربع دورة", () => {
    stop?.();
    const [from, to] = [angle, angle > 45 ? 0 : 90];
    stop = tween(900, (k) => { angle = Math.round(from + (to - from) * k); knob.set(5 * Math.round(angle / 5)); update(); });
  }, "main");
  const knob = slider({ label: "زاوية الدوران", values: whole(0, 90, 5), value: 0, show: (v) => `$${v}°$`, on: (v) => { stop?.(); angle = v; update(); } });
  const g = lab(host, {
    graph: { x: [-6, 6], y: [-1.2, 6.2], label: "مثلث يدور ربع دورة" },
    side: [
      el("p", "هذا مستقيم معه مثلث الميل. أدره ربع دورة لتحصل على مستقيم عمودي عليه، وراقب الضلعين الأزرق والبرتقالي."),
      big, said, el("div.row", turn), knob.root,
      slider({ label: "الضلع البرتقالي", values: whole(1, 5), value: rise, color: "y", on: (v) => { rise = v; update(); } }).root,
      slider({ label: "الضلع الأزرق", values: whole(1, 5), value: run, color: "x", on: (v) => { run = v; update(); } }).root,
    ],
  });
  const update = () => {
    const done = angle === 90;
    const tidy = (top, low) => { const m = fr(top, low); return m.n === top && m.d === low ? "" : ` = ${S(m)}`; };
    big.replaceChildren(el("p.eq", `$m_1 = {[y:${rise}]|[x:${run}]}${tidy(rise, run)}$`), el("p.eq.is-2", done ? `$m_2 = {[x:${run}]|[y:-${rise}]}${tidy(run, -rise)}$` : "$m_2 = ?$"));
    say(said, done ? "الضلع الأزرق صار رأسيًا، فانتقل إلى البسط. والبرتقالي صار أفقيًا واتجه يسارًا، فانتقل إلى المقام وأصبح سالبًا." : angle ? "أكمل الدوران حتى $90°$." : "الأزرق أفقي والبرتقالي رأسي.");
    turn.textContent = angle > 45 ? "أرجع المثلث" : "أدر المثلث ربع دورة";
    g.paint();
  };
  g.draw(() => {
    const k = (angle * Math.PI) / 180;
    const spin = ([x, y]) => [x * Math.cos(k) - y * Math.sin(k), x * Math.sin(k) + y * Math.cos(k)];
    const [o, b, c] = [[0, 0], spin([run, 0]), spin([run, rise])];
    g.through([0, 0], [run, rise], { width: 3 });
    g.area([[0, 0], [run, 0], [run, rise]], { opacity: 0.07 });
    if (!angle) { g.arrow(o, b, { color: "x" }); g.arrow(b, c, { color: "y" }); return; }
    g.seg([0, 0], [run, 0], { color: "x", width: 1.6, dash: "4 4" });
    g.seg([run, 0], [run, rise], { color: "y", width: 1.6, dash: "4 4" });
    g.through(o, c, { width: 3, color: "2" });
    g.area([o, b, c], { color: "2", opacity: 0.12 });
    g.arrow(o, b, { color: "x" });
    g.arrow(b, c, { color: "y" });
    if (angle === 90) g.corner([0, 0], [run, rise], [-rise, run]);
  });
  update();
};

const perpRule = (host) => {
  const flow = el("div.flow");
  const check = el("p.eq");
  const update = (m) => {
    const f = fr(m.d, m.n);
    flow.replaceChildren(el("div", el("span", "الميل"), el("b", `$${S(m)}$`)), el("i", "$→$"), el("div", el("span", "اقلب"), el("b", `$${S(f)}$`)), el("i", "$→$"), el("div.is-2", el("span", "غيّر الإشارة"), el("b", `$${S(neg(f))}$`)));
    say(check, `$${P(m)} * ${P(neg(f))} = -1$`);
  };
  split(host, [
    el("p", "عندما يدور المستقيم ربع دورة، يتبادل فرق $y$ وفرق $x$ مكانيهما، وتتغيّر إشارة واحد منهما."),
    rule("m_1 * m_2 = -1", ["إذا كان $L_1 ⊥ L_2$، فناتج ضرب الميلين $-1$", "وإذا كان ناتج ضرب الميلين $-1$، فالمستقيمان متعامدان", "ميل العمودي هو $m_2 = -{1|m_1}$"]),
  ], [el("div.pane", el("h4", "اقلب، ثم غيّر الإشارة"), flow, check, slider({ label: "اختر الميل الأول", values: SLOPES.filter((m) => m.n), value: fr(2, 3), show: showSlope, on: update }).root),
    note("القاعدة لا تصلح إذا كان أحد المستقيمين رأسيًا، لأن ميله غير معرّف. لكن المستقيم الأفقي والمستقيم الرأسي متعامدان دائمًا.")]);
  update(fr(2, 3));
};

const perpExample = (host) => {
  const [a, b, c] = [[1, 5], [-1, 1], [3, -1]];
  worked(host, {
    task: "أثبت أن المثلث الذي رؤوسه $A(1, 5)$ و$B(-1, 1)$ و$C(3, -1)$ قائم الزاوية في $B$.",
    graph: { x: [-5, 6], y: [-3, 7], ratio: 0.86, label: "المثلث ABC" },
    base: (g) => { g.area([a, b, c], { opacity: 0.06 }); [[a, b], [b, c], [c, a]].forEach(([s, e]) => g.seg(s, e, { width: 1.6, opacity: 0.5 })); [[a, "A", "ne"], [b, "B", "w"], [c, "C", "se"]].forEach(([q, n, at]) => { g.dot(q); g.tag(q, `$${n}$`, { at }); }); },
    steps: [
      ["الزاوية $B$ بين الضلعين $AB$ و$BC$، فنحتاج إلى ميليهما. نبدأ بـ $AB$.", "m_1 = {[y:5 - 1]|[x:1 - (-1)]} = {4|2} = 2", (g) => g.seg(a, b, { width: 4 })],
      ["ثم $BC$.", "m_2 = {[y:-1 - 1]|[x:3 - (-1)]} = {-2|4} = -{1|2}", (g) => g.seg(b, c, { width: 4, color: "2" })],
      ["نضرب الميلين.", "m_1 * m_2 = 2 * (-{1|2}) = -1"],
      ["الناتج $-1$، فالضلعان متعامدان، والمثلث قائم الزاوية في $B$.", "AB ⊥ BC", (g) => g.corner(b, [2, 4], [4, -2], "y")],
    ],
  });
};

const relationLab = (host) => {
  let [kind, m, q, w] = ["perpendicular", fr(2, 3), [-3, -1], [2, -2]];
  const l1 = () => withSlope(m, q);
  const l2 = () => {
    if (kind === "parallel") return withSlope(m, w);
    return m.n ? withSlope(neg(div(fr(1), m)), w) : { x: fr(w[0]) };
  };
  const goals = missions([
    ["اجعلهما متعامدين وميل $L_2$ يساوي $3$", () => kind === "perpendicular" && l2().m && eq(l2().m, fr(3))],
    ["اجعل $L_1$ أفقيًا وانظر إلى العمودي عليه", () => kind === "perpendicular" && m.n === 0],
    ["اختر التوازي واجعل المستقيمين ينطبقان", () => kind === "parallel" && relation(l1(), l2()) === "same"],
  ]);
  const calc = el("div.calc");
  const said = el("p.live.is-strong.is-good");
  const g = lab(host, {
    graph: { label: "مستقيمان متوازيان أو متعامدان" },
    side: [
      choose([["perpendicular", "متعامدان"], ["parallel", "متوازيان"]], kind, (v) => { kind = v; update(); }, "العلاقة").root,
      slider({ label: "ميل المستقيم الأول $m_1$", values: SLOPES, value: m, show: showSlope, on: (v) => { m = v; update(); } }).root,
      calc, said, el("p.hint", "اسحب $P$ أو $Q$ لتنقل كل مستقيم من مكانه."), goals.root,
    ],
  });
  const update = () => {
    const two = l2();
    calc.replaceChildren(el("p.pairs", el("span", "$L_1$"), el("b", `$m_1 = ${S(m)}$`)), el("p.pairs.is-2", el("span", "$L_2$"), el("b", two.m ? `$m_2 = ${S(two.m)}$` : "غير معرّف")));
    say(said, relation(l1(), two) === "same" ? "الميل واحد والنقاط مشتركة: مستقيمان منطبقان." : kind === "parallel" ? `$m_1 = m_2 = ${S(m)}$` : two.m ? `$${P(m)} * ${P(two.m)} = ${S(mul(m, two.m))}$` : "أفقي ورأسي: متعامدان، ولا نستخدم قاعدة الضرب.");
    g.paint();
    goals.check();
  };
  g.handle({ name: "P", at: () => q, move: (x, y) => { q = [x, y]; update(); } });
  g.handle({ name: "Q", color: "2", at: () => w, move: (x, y) => { w = [x, y]; update(); } });
  g.draw(() => {
    const [one, two] = [l1(), l2()];
    drawLine(g, one, { name: "$L_1$", along: 0.95 });
    drawLine(g, two, { name: "$L_2$", along: 0.95, color: "2" });
    const at = crossing(one, two);
    if (at) g.corner(at.map(val), [m.d, m.n], [-m.n, m.d], "y");
    g.tag(q, "$P$", { at: "nw", gap: 17 });
    g.tag(w, "$Q$", { at: "nw", gap: 17, color: "2" });
  });
  update();
};

const perpendicular = {
  id: "perpendicular", name: "المستقيمان المتعامدان", lead: "أدر مستقيمًا ربع دورة، وانظر ماذا يحدث لميله.",
  parts: [
    ["الفكرة", "ربع دورة", turnPart],
    ["القاعدة", "ناتج الضرب $-1$", perpRule],
    ["مثال محلول", "مثلث قائم الزاوية", perpExample],
    ["المعمل", "التوازي والتعامد معًا", relationLab],
    ["أخطاء شائعة", "أين الخطأ؟", (host) => host.append(el("div.spots",
      spot({ task: "$m_1 = -{3|4}$. أوجد ميل المستقيم العمودي عليه:", lines: ["L_1 ⊥ L_2", "m_1 * m_2 = -1", "m_2 = -{4|3}"], wrong: 2, why: "انقلب الكسر وبقيت الإشارة كما هي. الميل الأول سالب، فيجب أن يكون الثاني موجبًا. جرّب الضرب: $(-{3|4}) * (-{4|3}) = 1$.", fix: "m_2 = {4|3}" }),
      spot({ task: "هل المستقيمان متعامدان؟ $m_1 = {2|5}$ و$m_2 = {5|2}$:", lines: ["m_1 * m_2 = {2|5} * {5|2}", "m_1 * m_2 = 1", "L_1 ⊥ L_2"], wrong: 2, why: "المطلوب أن يكون الناتج $-1$ وليس $1$. المستقيمان يصعدان كلاهما نحو اليمين، فلا يمكن أن يتعامدا.", fix: "1 ≠ -1" })))],
  ],
};

export const UNIT1 = [slope1, parallel, perpendicular];
