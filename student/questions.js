// Makes the exercises, with new numbers every time. Each function returns one question:
//
//   prompt     the question
//   kind       "choice" (options: s, ok, why) · "fields" (fields: before, after, answer) · "plot" · "match"
//   diagnose   for number boxes: the likely mistake behind a wrong answer, or nothing
//   hint, solution, graph
//
// Every wrong choice says why it is wrong. test/student.test.mjs works the answers out again another way.

import { drawLine } from "./graph.js";
import {
  P, S, eq, eqLine, eqPoint, eqStandard, fr, fromStandard, isInt, line, mul, n, neg, onLine, p, plain, pt, relation, slope,
  standard, through, times, val, vertical, withSlope, yAt,
} from "./math.js";

/* --------------------------------------------------------------- helpers */

const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (list) => list[r(0, list.length - 1)];
const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i -= 1) { const j = r(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const nz = (a, b) => { let v; do v = r(a, b); while (!v); return v; };
const flip = (m) => fr(m.d, m.n);
const perp = (m) => fr(-m.d, m.n);

const EASY = [fr(2), fr(3), fr(1, 2), fr(3, 2), fr(2, 3), fr(1, 3)];
const SLOPES = [...EASY, ...EASY.map(neg)];

/** Two points with whole coordinates on a line with slope m */
const pair = (m, low = -5, high = 5) => {
  for (;;) {
    const k = m.d * r(1, m.d === 1 ? 3 : 2);
    const [x, y] = [r(low, high), r(low, high)];
    const b = [x + k, y + (m.n * k) / m.d];
    if (b.every((v) => v >= low && v <= high)) return [[x, y], b];
  }
};

/** The right answer first, then [text, why it is wrong]. Repeats are dropped and the order is mixed. */
const choice = (prompt, [good, because = ""], bad, more = {}) => {
  const seen = new Set([plain(good)]);
  const wrong = bad.filter(([s]) => { const k = plain(s); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 3);
  const options = [{ s: good, ok: true, why: because }, ...wrong.map(([s, why]) => ({ s, why }))];
  return { kind: "choice", prompt, options: more.fixed ? options.sort((a, b) => more.fixed.indexOf(a.s) - more.fixed.indexOf(b.s)) : shuffle(options), ...more };
};
const $ = (s) => `$${s}$`;

/** (y2 - y1)/(x2 - x1) with the numbers in, down to the answer */
const working = ([x1, y1], [x2, y2]) => {
  const m = slope([x1, y1], [x2, y2]);
  const raw = `{[y:${y2 - y1}]|[x:${x2 - x1}]}`;
  const end = m && (m.n !== y2 - y1 || m.d !== x2 - x1) ? ` = ${S(m)}` : "";
  return `{[y:${y2} - ${p(y1)}]|[x:${x2} - ${p(x1)}]} = ${raw}${end}`;
};
const slopeMistake = (a, b) => ([given]) => {
  const m = slope(a, b);
  if (m.n && eq(given, flip(m))) return "قلبت الكسر. فرق $y$ يكون فوق، وفرق $x$ يكون تحت.";
  if (eq(given, neg(m))) return "الرقم صحيح لكن الإشارة لا. ابدأ بالنقطة نفسها فوق وتحت، وانتبه إلى طرح العدد السالب.";
  if (m.n && eq(given, neg(flip(m)))) return "الكسر مقلوب وإشارته معكوسة. ابدأ بفرق $y$ فوق.";
  if (a[0] + b[0] && eq(given, fr(a[1] + b[1], a[0] + b[0]))) return "جمعت الإحداثيات. الميل يحتاج إلى الفرق، أي الطرح.";
  return "";
};
const KINDS = { parallel: "متوازيان", perpendicular: "متعامدان", neither: "لا متوازيان ولا متعامدان" };
const kindWhy = (a, b, real) => ({
  parallel: real === "perpendicular" ? `الميلان ${$(S(a))} و${$(S(b))} غير متساويين، فالمستقيمان يتقاطعان.` : `المتوازيان لهما الميل نفسه، وهنا ${$(S(a))} لا يساوي ${$(S(b))}.`,
  perpendicular: `ناتج الضرب ${$(`${P(a)} * ${P(b)} = ${S(mul(a, b))}`)}، وليس ${$("-1")}.`,
  neither: real === "parallel" ? "انظر إلى الميلين مرة أخرى. هل هما متساويان؟" : `اضرب الميلين: ${$(`${P(a)} * ${P(b)}`)}. ماذا ينتج؟`,
});
const kindOf = (prompt, a, b, more = {}) => {
  const real = relation(line(a, fr(0)), line(b, fr(1)));
  const because = { parallel: `الميلان متساويان: ${$(`m_1 = m_2 = ${S(a)}`)}.`, perpendicular: `ناتج ضرب الميلين ${$(`${P(a)} * ${P(b)} = -1`)}.`, neither: `الميلان غير متساويين، وناتج ضربهما ${$(S(mul(a, b)))} وليس ${$("-1")}.` }[real];
  const why = kindWhy(a, b, real);
  return choice(prompt, [KINDS[real], because], Object.keys(KINDS).filter((k) => k !== real).map((k) => [KINDS[k], why[k]]), {
    fixed: Object.values(KINDS), hint: "قارن الميلين أولًا. إن لم يتساويا فاضربهما.", ...more,
  });
};
/** Two slopes that are parallel, perpendicular or neither */
const twoSlopes = () => {
  const a = pick(SLOPES);
  const kind = pick(["parallel", "perpendicular", "neither"]);
  if (kind === "parallel") return [a, a];
  if (kind === "perpendicular") return [a, perp(a)];
  return [a, pick([neg(a), flip(a)])]; // The two that are most often mistaken for perpendicular
};

/* ----------------------------------------------------------------- slope */

const signOf = () => {
  const l = pick([line(pick([fr(1), fr(2), fr(1, 2)]), fr(r(-2, 2))), line(pick([fr(-1), fr(-2), fr(-1, 2)]), fr(r(-2, 2))), line(fr(0), fr(nz(-3, 3))), vertical(fr(nz(-3, 3)))]);
  const names = ["موجب", "سالب", "صفر", "غير معرّف"];
  const real = !l.m ? 3 : l.m.n === 0 ? 2 : l.m.n > 0 ? 0 : 1;
  const because = ["من اليسار إلى اليمين المستقيم يصعد.", "من اليسار إلى اليمين المستقيم ينزل.", "المستقيم أفقي، فلا يصعد ولا ينزل.", "المستقيم رأسي، ففرق $x$ يساوي $0$، ولا يمكن القسمة على $0$."];
  const why = ["الميل الموجب معناه أن المستقيم يصعد كلما اتجهنا يمينًا.", "الميل السالب معناه أن المستقيم ينزل كلما اتجهنا يمينًا.", "الميل يساوي صفرًا في المستقيم الأفقي فقط.", "الميل غير معرّف في المستقيم الرأسي فقط."];
  return choice("ما نوع ميل هذا المستقيم؟", [names[real], because[real]], names.map((s, i) => [s, why[i]]).filter((_, i) => i !== real), {
    fixed: names, hint: "تخيّل أنك تمشي على المستقيم من اليسار إلى اليمين. هل تصعد أم تنزل؟", graph: { x: [-5, 5], y: [-4, 4], draw: (g) => drawLine(g, l) },
  });
};
const slopeFromGraph = () => {
  const m = pick(SLOPES);
  const [a, b] = pair(m, -4, 4);
  const up = m.n > 0;
  return choice("ما ميل المستقيم المار بالنقطتين $A$ و$B$؟", [$(S(m)), `نتحرك أفقيًا ${$(`[x:${b[0] - a[0]}]`)} ورأسيًا ${$(`[y:${b[1] - a[1]}]`)}.`], [
    [$(S(neg(m))), up ? "المستقيم يصعد نحو اليمين، فميله موجب." : "المستقيم ينزل نحو اليمين، فميله سالب."],
    [$(S(flip(m))), "هذا مقلوب الميل. التغيّر الرأسي فوق، والتغيّر الأفقي تحت."],
    [$(S(neg(flip(m)))), "هنا الكسر مقلوب والإشارة معكوسة."],
  ], {
    hint: "ابدأ من $A$. عُدّ المربعات يمينًا، ثم عُدّها لأعلى أو لأسفل حتى تصل إلى $B$.",
    graph: { x: [-6, 6], y: [-5, 5], draw: (g) => { g.through(a, b, { width: 3 }); g.dot(a); g.dot(b); g.tag(a, "$A$", { at: up ? "nw" : "ne" }); g.tag(b, "$B$", { at: up ? "nw" : "ne" }); } },
  });
};
const slopeOf = (low, high) => () => {
  const m = pick(SLOPES);
  let [a, b] = pair(m, low, high);
  if (r(0, 1)) [a, b] = [b, a];
  return {
    kind: "fields", prompt: `أوجد ميل المستقيم المار بالنقطتين ${$(`A${pt(...a)}`)} و${$(`B${pt(...b)}`)}.`,
    fields: [{ before: "m =", answer: m }], diagnose: slopeMistake(a, b),
    hint: "اطرح: $m = {[y:y_2 - y_1]|[x:x_2 - x_1]}$. ابدأ بالنقطة نفسها فوق وتحت.", solution: [$(`m = ${working(a, b)}`)],
  };
};
const flatOrUpright = () => {
  const up = r(0, 1);
  const [k, a, b] = [nz(-4, 4), r(-4, 0), r(1, 5)];
  const [A, B] = up ? [[k, a], [k, b]] : [[a, k], [b, k]];
  return choice(`ما ميل المستقيم المار بالنقطتين ${$(`A${pt(...A)}`)} و${$(`B${pt(...B)}`)}؟`, up
    ? ["غير معرّف", `فرق $x$ يساوي ${$("[x:0]")}، ولا يمكن القسمة على $0$. المستقيم رأسي.`]
    : ["$0$", `فرق $y$ يساوي ${$("[y:0]")}، و${$(`{[y:0]|[x:${b - a}]} = 0`)}. المستقيم أفقي.`], [
    up ? ["$0$", "الصفر هنا في المقام لا في البسط. الميل $0$ يكون للمستقيم الأفقي."] : ["غير معرّف", "الصفر هنا في البسط، والقسمة ممكنة. الميل غير المعرّف يكون للمستقيم الرأسي."],
    [$(String(b - a)), "هذا هو الفرق بين إحداثيين فقط. الميل هو فرق $y$ على فرق $x$."],
    ["$1$", "الميل $1$ معناه أن $x$ و$y$ يزيدان معًا بالمقدار نفسه، وهنا أحدهما ثابت."],
  ], { hint: "أي إحداثي لم يتغيّر بين النقطتين؟" });
};
const slopeUnknown = () => {
  const m = fr(nz(-3, 3));
  const [a, b] = pair(m, -4, 6);
  const dx = b[0] - a[0];
  return {
    kind: "fields", prompt: `ميل المستقيم المار بالنقطتين ${$(`(${a[0]}, ${a[1]})`)} و${$(`(${b[0]}, k)`)} يساوي ${$(S(m))}. أوجد قيمة $k$.`,
    fields: [{ before: "k =", answer: fr(b[1]) }],
    diagnose: ([g]) => (eq(g, fr(m.n * dx)) && a[1] ? `${$(String(m.n * dx))} هو فرق $y$ وليس $k$. أضف إليه ${$(p(a[1]))}.` : eq(g, fr(a[1] - m.n * dx)) ? "انتبه إلى الإشارة عند نقل العدد إلى الطرف الآخر." : ""),
    hint: "اكتب قانون الميل وضع فيه $k$، ثم حل المعادلة.",
    solution: [$(`{[y:k - ${p(a[1])}]|[x:${b[0]} - ${p(a[0])}]} = ${S(m)}`), $(`k - ${p(a[1])} = ${S(m)} * ${dx} = ${m.n * dx}`), $(`k = ${b[1]}`)],
  };
};

/* -------------------------------------------------------------- parallel */

const parallelSlope = () => {
  const m = pick(SLOPES);
  return choice(`${$("L_1 // L_2")} و${$(`m_1 = ${S(m)}`)}. ما قيمة ${$("m_2")}؟`, [$(S(m)), "المستقيمان المتوازيان لهما الميل نفسه."], [
    [$(S(neg(m))), "لو تغيّرت الإشارة لصعد أحدهما ونزل الآخر، فيتقاطعان."],
    [$(S(perp(m))), "هذا ميل المستقيم العمودي على $L_1$ وليس الموازي له."],
    [$(S(flip(m))), "المقلوب يعطي انحدارًا مختلفًا، فيتقاطع المستقيمان."],
  ], { hint: "المستقيمان المتوازيان لهما الانحدار نفسه." });
};
const nudge = ([x, y]) => [x, y + pick([-1, 1])];
const areParallel = () => {
  for (;;) {
    const m = pick(SLOPES);
    const [[a, b], [c, d0]] = [pair(m, -4, 6), pair(m, -4, 6)];
    const yes = r(0, 1);
    const d = yes ? d0 : nudge(d0);
    if (relation(through(a, b), through(c, d)) === "same") continue;
    const [m1, m2] = [slope(a, b), slope(c, d)];
    return choice(`${$(`A${pt(...a)}`)}، ${$(`B${pt(...b)}`)}، ${$(`C${pt(...c)}`)}، ${$(`D${pt(...d)}`)}. هل ${$("AB // CD")}؟`,
      yes ? ["نعم", `ميل كلٍّ منهما ${$(S(m1))}.`] : ["لا", `الميلان مختلفان: ${$(S(m1))} و${$(S(m2))}.`],
      [yes ? ["لا", "احسب الميلين مرة أخرى وبسّط الكسرين. هما متساويان."] : ["نعم", "الميلان غير متساويين، فالمستقيمان يلتقيان في مكان ما."]],
      { fixed: ["نعم", "لا"], hint: "أوجد ميل $AB$ ثم ميل $CD$ وقارن بينهما.", solution: [`ميل $AB$: ${$(working(a, b))}`, `ميل $CD$: ${$(working(c, d))}`] });
  }
};
const slopeOfParallel = () => {
  const [a, b] = pair(pick(SLOPES), -5, 6);
  return {
    kind: "fields", prompt: `أوجد ميل أي مستقيم يوازي $AB$، حيث ${$(`A${pt(...a)}`)} و${$(`B${pt(...b)}`)}.`,
    fields: [{ before: "m =", answer: slope(a, b) }], diagnose: slopeMistake(a, b),
    hint: "المتوازيان لهما الميل نفسه، فيكفي أن توجد ميل $AB$.", solution: [$(`m = ${working(a, b)}`), "والمستقيم الموازي له الميل نفسه."],
  };
};
const onOneLine = () => {
  for (;;) {
    const m = pick(SLOPES);
    const [a, b] = pair(m, -4, 2);
    const k = pick([1, 2]);
    const c0 = [b[0] + k * m.d, b[1] + k * m.n];
    const yes = r(0, 1);
    const c = yes ? c0 : nudge(c0);
    if (Math.abs(c[1]) > 8) continue;
    const [m1, m2] = [slope(a, b), slope(b, c)];
    return choice(`هل تقع النقاط ${$(`A${pt(...a)}`)} و${$(`B${pt(...b)}`)} و${$(`C${pt(...c)}`)} على استقامة واحدة؟`,
      yes ? ["نعم", `ميل $AB$ يساوي ميل $BC$ يساوي ${$(S(m1))}، والنقطة $B$ مشتركة.`] : ["لا", `ميل $AB$ هو ${$(S(m1))} وميل $BC$ هو ${$(S(m2))}، فالمسار ينكسر عند $B$.`],
      [yes ? ["لا", "احسب ميل $AB$ وميل $BC$ مرة أخرى. هما متساويان."] : ["نعم", "قريبة من الاستقامة لكنها ليست عليها. قارن ميل $AB$ بميل $BC$."]],
      { fixed: ["نعم", "لا"], hint: "إذا كان ميل $AB$ يساوي ميل $BC$ فالنقاط الثلاث على مستقيم واحد.", solution: [`ميل $AB$: ${$(working(a, b))}`, `ميل $BC$: ${$(working(b, c))}`] });
  }
};
const parallelUnknown = () => {
  const m = pick([fr(2), fr(3), fr(-2), fr(-3), fr(1, 2), fr(-1, 2)]);
  const [c, d] = pair(m, -3, 6);
  const [dx, dy] = [d[0] - c[0], d[1] - c[1]];
  return {
    kind: "fields", prompt: `${$("L_1 // L_2")}. ميل ${$("L_1")} يساوي ${$(S(m))}، و${$("L_2")} يمر بالنقطتين ${$(`(${c[0]}, ${c[1]})`)} و${$(`(${d[0]}, k)`)}. أوجد $k$.`,
    fields: [{ before: "k =", answer: fr(d[1]) }], diagnose: ([g]) => (c[1] && eq(g, fr(dy)) ? `هذا فرق $y$ فقط. أضف إليه ${$(p(c[1]))}.` : eq(g, fr(c[1] - dy)) ? "الإشارة معكوسة. راجع ضرب الميل في فرق $x$." : ""),
    hint: "ميل $L_2$ يساوي ميل $L_1$. اكتب قانون الميل وفيه $k$.",
    solution: [$(`{[y:k - ${p(c[1])}]|[x:${dx}]} = ${S(m)}`), $(`k - ${p(c[1])} = ${dy}`), $(`k = ${d[1]}`)],
  };
};

/* --------------------------------------------------------- perpendicular */

const perpSlope = () => {
  const m = pick(SLOPES);
  return choice(`${$("L_1 ⊥ L_2")} و${$(`m_1 = ${S(m)}`)}. ما قيمة ${$("m_2")}؟`, [$(S(perp(m))), `للتأكد: ${$(`${P(m)} * ${P(perp(m))} = -1`)}.`], [
    [$(S(flip(m))), `قلبت الكسر ولم تغيّر الإشارة. ${$(`${P(m)} * ${P(flip(m))} = 1`)} وليس ${$("-1")}.`],
    [$(S(neg(m))), `غيّرت الإشارة ولم تقلب الكسر. ${$(`${P(m)} * ${P(neg(m))} = ${S(mul(m, neg(m)))}`)}.`],
    [$(S(m)), "الميل نفسه يعني أن المستقيمين متوازيان."],
  ], { hint: "خطوتان: اقلب الكسر، ثم غيّر الإشارة." });
};
const classifySlopes = () => {
  const [a, b] = twoSlopes();
  return kindOf(`${$(`m_1 = ${S(a)}`)} و${$(`m_2 = ${S(b)}`)}. ما العلاقة بين المستقيمين؟`, a, b);
};
const slopeOfPerp = () => {
  const [a, b] = pair(pick(SLOPES), -5, 6);
  const m = slope(a, b);
  return {
    kind: "fields", prompt: `أوجد ميل المستقيم العمودي على $AB$، حيث ${$(`A${pt(...a)}`)} و${$(`B${pt(...b)}`)}.`,
    fields: [{ before: "m =", answer: perp(m) }],
    diagnose: ([g]) => (eq(g, m) ? "هذا ميل $AB$ نفسه. بقي أن تقلبه وتغيّر إشارته." : eq(g, flip(m)) ? "قلبت الكسر، وبقي أن تغيّر الإشارة." : eq(g, neg(m)) ? "غيّرت الإشارة، وبقي أن تقلب الكسر." : ""),
    hint: "أوجد ميل $AB$ أولًا، ثم اقلبه وغيّر إشارته.", solution: [`ميل $AB$: ${$(working(a, b))}`, `ميل العمودي: ${$(S(perp(m)))}`, `التأكد: ${$(`${P(m)} * ${P(perp(m))} = -1`)}`],
  };
};
const classifyPoints = () => {
  const [m1, m2] = twoSlopes();
  for (;;) {
    const [[a, b], [c, d]] = [pair(m1, -5, 6), pair(m2, -5, 6)];
    if (relation(through(a, b), through(c, d)) === "same") continue;
    return kindOf(`${$(`A${pt(...a)}`)}، ${$(`B${pt(...b)}`)}، ${$(`C${pt(...c)}`)}، ${$(`D${pt(...d)}`)}. ما العلاقة بين $AB$ و$CD$؟`, m1, m2, {
      hint: "أوجد ميل $AB$ وميل $CD$، ثم قارنهما أو اضربهما.", solution: [`ميل $AB$: ${$(working(a, b))}`, `ميل $CD$: ${$(working(c, d))}`],
    });
  }
};
const perpToAxis = () => {
  const flat = r(0, 1);
  return choice(flat ? "المستقيم $L_1$ أفقي و$L_1 ⊥ L_2$. ما ميل $L_2$؟" : "المستقيم $L_1$ رأسي و$L_1 ⊥ L_2$. ما ميل $L_2$؟",
    flat ? ["غير معرّف", "العمودي على الأفقي رأسي، والرأسي ميله غير معرّف."] : ["$0$", "العمودي على الرأسي أفقي، والأفقي ميله $0$."], [
      flat ? ["$0$", "الميل $0$ يعني أن $L_2$ أفقي أيضًا، فيكون موازيًا لا عموديًا."] : ["غير معرّف", "هذا يعني أن $L_2$ رأسي أيضًا، فيكون موازيًا لا عموديًا."],
      ["$-1$", "ناتج الضرب $-1$ قاعدة لا تصلح هنا، لأن أحد الميلين غير معرّف. ارسم المستقيمين."],
      ["$1$", "المستقيم الذي ميله $1$ مائل، والمطلوب مستقيم يصنع زاوية قائمة مع $L_1$."],
    ], { hint: "ارسم المستقيم $L_1$ بيدك، ثم ارسم عموديًا عليه." });
};
const perpUnknown = () => {
  const [k, a] = pick([[2, 3], [3, 2], [4, 3], [3, 4], [5, 2], [2, 5], [6, 3], [2, 4], [4, 2]]);
  const s = pick([1, -1]);
  const m2 = fr(-a * s, k);
  return {
    kind: "fields", prompt: `مستقيمان متعامدان ميلاهما ${$(`{k|${a}}`)} و${$(S(m2))}. أوجد قيمة $k$.`, fields: [{ before: "k =", answer: fr(k * s) }],
    diagnose: ([g]) => (eq(g, fr(-k * s)) ? "الرقم صحيح والإشارة معكوسة. ناتج الضرب يجب أن يكون $-1$ لا $1$." : ""),
    hint: "اضرب الميلين وساوِ الناتج بـ $-1$.", solution: [$(`{k|${a}} * ${P(m2)} = -1`), $(`{k|${a}} = ${S(perp(m2))}`), $(`k = ${k * s}`)],
  };
};

/* ------------------------------------------------------------ intercepts */

const cutsFromGraph = () => {
  const [a, b] = [nz(-5, 5), nz(-4, 4)];
  return {
    kind: "fields", prompt: "اقرأ المقطعين من الرسم.", fields: [{ before: "[x:x]", name: "المقطع x", answer: fr(a) }, { before: "[y:y]", name: "المقطع y", answer: fr(b) }],
    diagnose: ([g, h]) => (a !== b && eq(g, fr(b)) && eq(h, fr(a)) ? "بدّلت بينهما. المقطع $x$ على المحور الأفقي، والمقطع $y$ على المحور الرأسي." : eq(g, fr(-a)) || eq(h, fr(-b)) ? "انتبه إلى الإشارة. يسار $0$ وتحته أعداد سالبة." : ""),
    hint: "المقطع $x$ هو مكان عبور المستقيم للمحور الأفقي، والمقطع $y$ هو مكان عبوره للمحور الرأسي.",
    graph: { x: [-7, 7], y: [-5, 5], draw: (g) => { g.through([a, 0], [0, b], { width: 3 }); g.dot([a, 0], { color: "x", r: 6.5 }); g.dot([0, b], { color: "y", r: 6.5 }); } },
  };
};
const whichZero = () => {
  const x = r(0, 1);
  const [name, other] = x ? ["x", "y"] : ["y", "x"];
  return choice(`لإيجاد المقطع ${$(name)} من المعادلة، ماذا نفعل؟`, [`نضع ${$(`${other} = 0`)}`, `كل نقطة على محور ${$(name)} إحداثيها ${$(other)} يساوي $0$.`], [
    [`نضع ${$(`${name} = 0`)}`, `هذا يعطينا المقطع ${$(other)}.`],
    [`نضع ${$(`${name} = 1`)}`, "هذا يعطينا نقطة ما على المستقيم، لكنها ليست على المحور."],
    [`نضع ${$("x = y")}`, "هذا يعطينا نقطة يتساوى فيها الإحداثيان، لا نقطة على المحور."],
  ], { hint: `خذ أي نقطة على محور ${$(name)} واقرأ إحداثييها. أيهما يساوي $0$ دائمًا؟` });
};
const cutLine = () => { const [a, b] = [nz(-6, 6), nz(-6, 6)]; return standard(line(fr(-b, a), fr(b))); };
const cutsFromStandard = () => {
  const [A, B, C] = cutLine();
  return {
    kind: "fields", prompt: `أوجد المقطعين للمستقيم ${$(eqStandard(A, B, C))}.`, fields: [{ before: "[x:x]", name: "المقطع x", answer: fr(C, A) }, { before: "[y:y]", name: "المقطع y", answer: fr(C, B) }],
    diagnose: ([g, h]) => (C / A !== C / B && eq(g, fr(C, B)) && eq(h, fr(C, A)) ? "بدّلت بينهما. عندما نضع $y = 0$ نحصل على المقطع $x$." : eq(g, fr(A)) || eq(h, fr(B)) ? "هذا معامل في المعادلة وليس المقطع. ضع $0$ مكان المتغيّر الآخر وحل المعادلة." : ""),
    hint: "غطِّ حد $y$ بإصبعك وحل ما بقي، ثم غطِّ حد $x$.",
    solution: [`نضع $y = 0$: ${$(`${times(fr(A))} = ${C}`)} إذن ${$(`x = [x:${S(fr(C, A))}]`)}`, `نضع $x = 0$: ${$(`${times(fr(B), "y")} = ${C}`)} إذن ${$(`y = [y:${S(fr(C, B))}]`)}`],
  };
};
const cutPoint = () => {
  let abc; do abc = cutLine(); while (Math.abs(abc[2] / abc[0]) === Math.abs(abc[2] / abc[1]));
  const [A, B, C] = abc;
  const [a, b] = [C / A, C / B];
  return choice(`عند أي نقطة يقطع المستقيم ${$(eqStandard(A, B, C))} محور $y$؟`, [$(pt(0, b)), `نضع $x = 0$ فنجد ${$(`y = ${b}`)}.`], [
    [$(pt(b, 0)), "الرقم صحيح لكن مكانه خطأ. هذه النقطة على محور $x$."],
    [$(pt(a, 0)), "هذه نقطة التقاطع مع محور $x$."],
    [$(pt(0, a)), `ضع $x = 0$ في المعادلة. هل تحصل على ${$(String(a))}؟`],
  ], { hint: "على محور $y$ يكون $x = 0$." });
};
const cutsFromSlope = () => {
  const m = nz(-4, 4);
  const c = nz(-6, 6);
  const x = fr(-c, m);
  return {
    kind: "fields", prompt: `أوجد المقطعين للمستقيم ${$(eqLine(line(fr(m), fr(c))))}.`, fields: [{ before: "[x:x]", name: "المقطع x", answer: x }, { before: "[y:y]", name: "المقطع y", answer: fr(c) }],
    diagnose: ([g]) => (eq(g, neg(x)) ? "انتبه إلى الإشارة عند نقل العدد إلى الطرف الآخر." : eq(g, fr(m)) ? "هذا معامل $x$. لإيجاد المقطع $x$ ضع $y = 0$ ثم حل المعادلة." : eq(g, fr(-m, c)) ? "قلبت القسمة. اقسم العدد الثابت على معامل $x$." : ""),
    hint: "ضع $x = 0$ لتحصل على المقطع $y$، ثم ضع $y = 0$ لتحصل على المقطع $x$.",
    solution: [`نضع $x = 0$: ${$(`y = [y:${c}]`)}`, `نضع $y = 0$: ${$(`0 = ${eqLine(line(fr(m), fr(c))).slice(4)}`)} إذن ${$(`${times(fr(m))} = ${-c}`)} إذن ${$(`x = [x:${S(x)}]`)}`],
  };
};
const throughOrigin = () => {
  const [a, b] = [r(2, 5), r(2, 5)];
  const c = r(2, 6);
  return choice("أي مستقيم يمر بنقطة الأصل $(0, 0)$؟", [$(eqStandard(a, -b, 0)), "إذا وضعنا $x = 0$ و$y = 0$ تصبح المعادلة $0 = 0$، وهي صحيحة."], [
    [$(eqStandard(a, b, c)), `بوضع $x = 0$ و$y = 0$ نحصل على ${$(`0 = ${c}`)}، وهذا غير صحيح.`],
    [$(`y = ${a}x - ${c}`), `عند $x = 0$ يكون ${$(`y = ${-c}`)}، فالمستقيم يقطع محور $y$ تحت نقطة الأصل.`],
    [$(`x = ${c}`), "هذا مستقيم رأسي بعيد عن نقطة الأصل."],
  ], { hint: "ضع $x = 0$ و$y = 0$ في كل معادلة. أيها تبقى صحيحة؟" });
};

/* ---------------------------------------------------------- y = mx + c */

const readEquation = () => {
  const [m, c] = [pick([...SLOPES, fr(-1), fr(1), fr(4), fr(-4)]), fr(nz(-6, 6))];
  const back = r(0, 1);
  const s = back ? `y = ${S(c)}${plus1(m)}` : eqLine(line(m, c));
  return {
    kind: "fields", prompt: `اقرأ الميل والمقطع $y$ من المعادلة ${$(s)}.`, fields: [{ before: "m =", answer: m }, { before: "[y:c] =", answer: c }],
    diagnose: ([g, h]) => (!eq(m, c) && eq(g, c) && eq(h, m) ? "بدّلت بينهما. الميل هو العدد المضروب في $x$، أينما كان مكانه." : eq(g, neg(m)) || eq(h, neg(c)) ? "الإشارة التي قبل العدد جزء منه." : ""),
    hint: "الميل هو معامل $x$، والمقطع $y$ هو العدد الذي يقف وحده.", solution: [`معامل $x$ هو ${$(S(m))}، والعدد الذي يقف وحده هو ${$(`[y:${S(c)}]`)}.`],
  };
};
const plus1 = (m) => ` ${m.n < 0 ? "-" : "+"} ${times(m.n < 0 ? neg(m) : m)}`;
const writeEquation = () => {
  let m; let c;
  do { m = pick(SLOPES); c = fr(nz(-5, 5)); } while (eq(m, c) || eq(m, neg(c)));
  return choice(`ما معادلة المستقيم الذي ميله ${$(S(m))} ويقطع محور $y$ عند ${$(pt(0, c))}؟`, [$(eqLine(line(m, c))), "وضعنا الميل مع $x$، والمقطع $y$ وحده."], [
    [$(eqLine(line(c, m))), "هنا الميل والمقطع في مكانين معكوسين."],
    [$(eqLine(line(m, neg(c)))), `هذا المستقيم يقطع محور $y$ عند ${$(S(neg(c)))}.`],
    [$(eqLine(line(neg(m), c))), `ميل هذا المستقيم ${$(S(neg(m)))}.`],
  ], { hint: "ضع القيمتين في $y = mx + c$." });
};
const equationFromGraph = () => {
  const m = pick([fr(1), fr(2), fr(1, 2), fr(-1), fr(-2), fr(-1, 2), fr(3, 2), fr(-3, 2)]);
  const c = fr(nz(-3, 3));
  const l = line(m, c);
  const x = m.d * (Math.abs(val(m) * m.d + val(c)) <= 4 ? 1 : -1);
  return choice("ما معادلة هذا المستقيم؟", [$(eqLine(l)), `يقطع محور $y$ عند ${$(`[y:${S(c)}]`)} وميله ${$(S(m))}.`], [
    [$(eqLine(line(neg(m), c))), m.n > 0 ? "المستقيم يصعد نحو اليمين، فميله موجب." : "المستقيم ينزل نحو اليمين، فميله سالب."],
    [$(eqLine(line(m, neg(c)))), `انظر أين يقطع محور $y$. عند ${$(S(c))} لا عند ${$(S(neg(c)))}.`],
    [$(eqLine(line(m.d === 1 && Math.abs(m.n) === 1 ? fr(2 * m.n) : flip(m), c))), "المقطع صحيح والميل لا. تحرّك خطوة يمينًا وانظر كم يتغيّر $y$."],
  ], {
    hint: "ابدأ بالمقطع $y$، ثم عُدّ المربعات بين النقطتين لتعرف الميل.",
    graph: { x: [-6, 6], y: [-5, 5], draw: (g) => { drawLine(g, l); g.dot([0, val(c)], { color: "y", r: 6.5 }); g.dot([x, val(yAt(l, x))]); } },
  });
};
const isOnLine = () => {
  const l = line(pick([fr(2), fr(3), fr(-2), fr(-1), fr(1, 2)]), fr(nz(-5, 5)));
  const x = l.m.d * nz(-3, 3);
  const y = val(yAt(l, x));
  const yes = r(0, 1);
  const q = [x, yes ? y : y + pick([-1, 1, 2])];
  const put = `${S(l.m)} * ${p(x)}${l.c.n < 0 ? " - " : " + "}${Math.abs(l.c.n)} = ${y}`;
  return choice(`هل تقع النقطة ${$(pt(...q))} على المستقيم ${$(eqLine(l))}؟`,
    yes ? ["نعم", `بالتعويض: ${$(put)}، وهو $y$ النقطة.`] : ["لا", `بالتعويض: ${$(put)}، بينما $y$ النقطة ${$(String(q[1]))}.`],
    [yes ? ["لا", `عوّض مرة أخرى: ${$(put)}.`] : ["نعم", `عوّض عن $x$ بـ ${$(String(x))}. هل ينتج ${$(String(q[1]))}؟`]],
    { fixed: ["نعم", "لا"], hint: "ضع $x$ النقطة في المعادلة، وانظر هل ينتج $y$ النقطة." });
};
const tidyEquation = () => {
  const b = pick([2, 3, 4]);
  const [m, c] = [fr(nz(-3, 3)), fr(nz(-4, 4))];
  const [mb, cb] = [fr(m.n * b), fr(c.n * b)];
  return {
    kind: "fields", prompt: `أوجد الميل والمقطع $y$ للمستقيم ${$(`${b}y = ${eqLine(line(mb, cb)).slice(4)}`)}.`, fields: [{ before: "m =", answer: m }, { before: "[y:c] =", answer: c }],
    diagnose: ([g, h]) => (eq(g, mb) || eq(h, cb) ? `قبل أن تقرأ الميل يجب أن يكون $y$ وحده. اقسم كل الحدود على ${$(String(b))}.` : ""),
    hint: "الصورة $y = mx + c$ فيها $y$ وحده.", solution: [`نقسم على ${$(String(b))}: ${$(eqLine(line(m, c)))}`],
  };
};
const relatedEquation = () => {
  const m = pick(SLOPES);
  const c = nz(-5, 5);
  let d; do d = nz(-5, 5); while (d === c);
  const par = r(0, 1);
  const good = par ? m : perp(m);
  const make = (k) => $(eqLine(line(k, fr(d))));
  return choice(`أي مستقيم ${par ? "يوازي" : "عمودي على"} ${$(eqLine(line(m, fr(c))))}؟`, [make(good), par ? "الميل نفسه، والمقطع مختلف." : `ناتج ضرب الميلين ${$(`${P(m)} * ${P(good)} = -1`)}.`], [
    [make(par ? perp(m) : m), par ? "هذا عمودي عليه وليس موازيًا." : "هذا موازٍ له وليس عموديًا."],
    [make(neg(m)), par ? "الإشارة مختلفة، فالمستقيمان يتقاطعان." : "غيّرت الإشارة، وبقي أن تقلب الكسر."],
    [make(flip(m)), par ? "هذا مقلوب الميل، والمتوازيان لهما الميل نفسه." : "قلبت الكسر، وبقي أن تغيّر الإشارة."],
  ], { hint: par ? "ابحث عن الميل نفسه." : "اقلب الميل وغيّر إشارته، ثم ابحث عنه." });
};

/* --------------------------------------------------------- point and slope */

const pointForm = () => {
  const m = fr(pick([2, 3, 4, 5, -2, -3, -4]));
  let x; let y;
  // The wrong choices use these points, so none of them may lie on the right line
  do { x = nz(-6, 6); y = nz(-6, 6); } while (Math.abs(x) === Math.abs(y) || [[-x, -y], [y, x], [-x, y]].some((q) => onLine(withSlope(m, [x, y]), q)));
  const sign = (v) => (v > 0 ? `نطرح ${$(String(v))}` : `طرح ${$(String(v))} يصبح ${$(`+ ${-v}`)}`);
  return choice(`ما معادلة المستقيم الذي ميله ${$(S(m))} ويمر بالنقطة ${$(pt(x, y))}؟`, [$(eqPoint(m, [x, y])), `مع $x$ ${sign(x)}، ومع $y$ ${sign(y)}.`], [
    [$(eqPoint(m, [-x, -y])), `هذه تمر بالنقطة ${$(pt(-x, -y))}. القانون فيه طرح، فتنعكس الإشارة التي تراها.`],
    [$(eqPoint(m, [y, x])), "وضعت $x_1$ مكان $y_1$."],
    [$(eqPoint(m, [-x, y])), "إشارة $x$ معكوسة. القانون يطرح $x_1$."],
  ], { wide: true, hint: "القانون $y - y_1 = m(x - x_1)$. عوّض وانتبه إلى الطرح." });
};
const YMC = (l) => [{ before: "y =", after: "x", name: "m", answer: l.m }, { before: "+", name: "c", answer: l.c }];
const asYMC = " اكتبها على الصورة $y = mx + c$. إذا كان $c$ سالبًا فاكتبه بإشارته.";
const mistakeYMC = (l, [x, y]) => ([g, h]) => {
  if (eq(g, l.m) && eq(h, fr(y))) return `الميل صحيح. لكن ${$(String(y))} هو $y$ النقطة وليس المقطع، لأن $x$ النقطة ليس $0$.`;
  if (eq(g, l.m) && x && eq(h, withSlope(l.m, [-x, y]).c)) return "الميل صحيح. راجع إشارة $x_1$ عند التعويض.";
  if (eq(g, l.m)) return "الميل صحيح. عوّض بالنقطة مرة أخرى لتوجد $c$.";
  return "";
};
const fromPoint = (l, a) => [`نعوّض بالنقطة في $y = mx + c$: ${$(`${a[1]} = ${S(l.m)} * ${p(a[0])} + c`)}`, $(`${a[1]} = ${S(mul(l.m, fr(a[0])))} + c`), `إذن ${$(`c = ${S(l.c)}`)}، والمعادلة ${$(eqLine(l))}`];
const spotOn = (m) => { let a; do a = [m.d * nz(-3, 3), nz(-5, 5)]; while (!withSlope(m, a).c.n || Math.abs(withSlope(m, a).c.n) > 12); return a; };
const lineFromPoint = () => {
  const m = pick(SLOPES);
  const a = spotOn(m);
  const l = withSlope(m, a);
  return { kind: "fields", prompt: `أوجد معادلة المستقيم الذي ميله ${$(S(m))} ويمر بالنقطة ${$(pt(...a))}.${asYMC}`, fields: YMC(l), diagnose: mistakeYMC(l, a), hint: "الميل معك. ضع إحداثيي النقطة مكان $x$ و$y$ لتوجد $c$.", solution: fromPoint(l, a) };
};
const lineFromTwo = () => {
  let a; let b; let l;
  do { [a, b] = pair(pick(SLOPES), -5, 7); l = through(a, b); } while (!l.c.n || !isInt(l.c) || !a[0]);
  return {
    kind: "fields", prompt: `أوجد معادلة المستقيم المار بالنقطتين ${$(pt(...a))} و${$(pt(...b))}.${asYMC}`, fields: YMC(l),
    diagnose: (v) => slopeMistake(a, b)(v) || mistakeYMC(l, a)(v), hint: "أوجد الميل من النقطتين أولًا، ثم استخدم إحداهما.", solution: [`الميل: ${$(`m = ${working(a, b)}`)}`, ...fromPoint(l, a)],
  };
};
const lineRelated = (par) => () => {
  const m = pick(SLOPES);
  const k = par ? m : perp(m);
  const a = spotOn(k);
  const l = withSlope(k, a);
  let c; do c = nz(-6, 6); while (c === l.c.n);
  const mistake = mistakeYMC(l, a);
  return {
    kind: "fields", prompt: `أوجد معادلة المستقيم الذي يمر بالنقطة ${$(pt(...a))} و${par ? "يوازي" : "عمودي على"} المستقيم ${$(eqLine(line(m, fr(c))))}.${asYMC}`, fields: YMC(l),
    diagnose: (v) => (!par && eq(v[0], m) ? "استخدمت ميل المستقيم المعطى. العمودي ميله مقلوب ومعكوس الإشارة." : !par && eq(v[0], flip(m)) ? "قلبت الميل، وبقي أن تغيّر الإشارة." : par && eq(v[0], perp(m)) ? "هذا ميل العمودي. الموازي له الميل نفسه." : eq(v[0], l.m) && eq(v[1], fr(c)) ? "الميل صحيح. لكن $c$ يتغيّر لأن المستقيم الجديد يمر بنقطة أخرى." : mistake(v)),
    hint: par ? "خذ الميل نفسه من المستقيم المعطى." : "اقلب ميل المستقيم المعطى وغيّر إشارته.", solution: [`الميل المطلوب: ${$(`m = ${S(k)}`)}`, ...fromPoint(l, a)],
  };
};

/* --------------------------------------------------------- standard form */

const abc = () => {
  for (;;) {
    const [a, b, k] = [r(1, 5), nz(-5, 5), nz(-3, 3)];
    if (a === Math.abs(b)) continue;
    const [A, B, C] = standard(fromStandard(a, b, b * k));
    if (Math.abs(C) <= 20 && A !== Math.abs(B)) return [A, B, C];
  }
};
/** -{A|B} with the numbers in, and the tidy value after it when that looks different */
const ratio = (A, B) => { const raw = `-{${A}|${B}}`; const m = S(fr(-A, B)); return raw === m ? raw : `${raw} = ${m}`; };
const slopeOfStandard = () => {
  const [A, B, C] = abc();
  return choice(`ما ميل المستقيم ${$(eqStandard(A, B, C))}؟`, [$(S(fr(-A, B))), `${$(`m = -{A|B} = ${ratio(A, B)}`)}.`], [
    [$(S(fr(A, B))), "نسيت الإشارة السالبة في $m = -{A|B}$. جرّب أن تعزل $y$ لترى من أين جاءت."],
    [$(S(fr(-B, A))), "قلبت الكسر. معامل $x$ فوق، ومعامل $y$ تحت."],
    [$(String(A)), "هذا معامل $x$ والمعادلة ما زالت على الصورة القياسية. اعزل $y$ أولًا."],
  ], { hint: "اعزل $y$، أو استخدم $m = -{A|B}$.", solution: [$(eqStandard(A, B, C)), $(`${times(fr(B), "y")} = ${-A === -1 ? "-" : -A}x${C < 0 ? " - " : " + "}${Math.abs(C)}`), $(eqLine(fromStandard(A, B, C)))] });
};
const toStandard = () => {
  let l; do l = line(pick(SLOPES.filter((m) => m.d > 1)), fr(nz(-4, 4))); while (Math.abs(l.m.n) === 0);
  const [A, B, C] = standard(l);
  const d = l.m.d;
  return choice(`اكتب ${$(eqLine(l))} على الصورة القياسية $Ax + By = C$.`, [$(eqStandard(A, B, C)), `ضربنا في ${$(String(d))} ثم جمعنا حدي $x$ و$y$ في طرف واحد.`], [
    [$(eqStandard(A, -B, C)), "إشارة أحد الحدود لم تتغيّر عند نقله إلى الطرف الآخر."],
    [$(eqStandard(A, B, C / d)), `ضربت في ${$(String(d))} لكنك نسيت أن تضرب العدد الثابت.`],
    [$(eqStandard(Math.abs(B), Math.sign(B) * A, C)), "بدّلت بين معامل $x$ ومعامل $y$."],
  ], { hint: `اضرب كل الحدود في ${$(String(d))} لتتخلص من الكسر، ثم انقل حد $x$.`, solution: [`نضرب في ${$(String(d))}: ${$(`${d}y = ${eqLine(line(fr(l.m.n), fr(l.c.n * d))).slice(4)}`)}`, `ننقل حد $x$: ${$(eqStandard(A, B, C))}`] });
};
const readStandard = () => {
  const [A, B, C] = abc();
  const l = fromStandard(A, B, C);
  return {
    kind: "fields", prompt: `أوجد الميل والمقطع $y$ للمستقيم ${$(eqStandard(A, B, C))}.`, fields: [{ before: "m =", answer: l.m }, { before: "[y:c] =", answer: l.c }],
    diagnose: ([g, h]) => (eq(g, neg(l.m)) ? "نسيت الإشارة السالبة. $m = -{A|B}$." : eq(g, fr(-B, A)) ? "قلبت الكسر. معامل $x$ فوق ومعامل $y$ تحت." : eq(h, fr(C)) && Math.abs(B) !== 1 ? "$C$ ليس المقطع $y$. اقسمه على معامل $y$." : eq(h, fr(C, A)) ? "هذا هو المقطع $x$. لإيجاد المقطع $y$ ضع $x = 0$." : ""),
    hint: "$m = -{A|B}$ والمقطع $y$ يساوي ${C|B}$.", solution: [$(`m = ${ratio(A, B)}`), $(`[y:c] = {${C}|${B}} = ${S(l.c)}`)],
  };
};
const classifyEquations = () => {
  const [m1, m2] = twoSlopes();
  const l1 = line(m1, fr(nz(-4, 4)));
  let l2; do l2 = line(m2, fr(nz(-4, 4))); while (eq(l1.c, l2.c));
  const s = [eqStandard(...standard(l1)), r(0, 1) ? eqLine(l2) : eqStandard(...standard(l2))];
  return kindOf(`${$(s[0])} و${$(s[1])}. ما العلاقة بين المستقيمين؟`, m1, m2, { hint: "أوجد ميل كل مستقيم أولًا.", solution: [`${$("m_1")} يساوي ${$(S(m1))}، و${$("m_2")} يساوي ${$(S(m2))}.`] });
};
const standardUnknown = () => {
  const [b, m, c] = [pick([2, 3, 4]), nz(-3, 3), nz(-9, 9)];
  return {
    kind: "fields", prompt: `ميل المستقيم ${$(`kx + ${b}y = ${c}`)} يساوي ${$(String(m))}. أوجد قيمة $k$.`, fields: [{ before: "k =", answer: fr(-m * b) }],
    diagnose: ([g]) => (eq(g, fr(m * b)) ? "نسيت الإشارة السالبة في $m = -{A|B}$." : ""), hint: "هنا $A = k$. عوّض في $m = -{A|B}$.", solution: [$(`-{k|${b}} = ${m}`), $(`k = ${-m * b}`)],
  };
};

/* --------------------------------------------------------------- drawing */

const specialLine = () => {
  const [up, k] = [r(0, 1), nz(-4, 4)];
  const l = up ? vertical(fr(k)) : line(fr(0), fr(k));
  const [a, b] = up ? ["x", "y"] : ["y", "x"];
  return choice("ما معادلة هذا المستقيم؟", [$(`${a} = ${k}`), `كل نقطة عليه إحداثيها ${$(a)} يساوي ${$(String(k))}، مهما كان ${$(b)}.`], [
    [$(`${b} = ${k}`), `اختر نقطتين على المستقيم. أي إحداثي ثابت: ${$("x")} أم ${$("y")}؟`],
    [$(`y = ${k === 1 ? "" : k === -1 ? "-" : k}x`), "هذا مستقيم مائل يمر بنقطة الأصل."],
    [$(`${a} = ${-k}`), "انتبه إلى الإشارة. انظر أين يقطع المستقيم المحور."],
  ], { hint: "اكتب إحداثيي نقطتين على المستقيم. ما الذي لم يتغيّر؟", graph: { x: [-6, 6], y: [-5, 5], draw: (g) => drawLine(g, l) } });
};
const plot = (l, shown, hint) => {
  const two = [];
  for (let x = 0; two.length < 2; x = x > 0 ? -x : 1 - x) if (yAt(l, x).d === 1 && Math.abs(val(yAt(l, x))) <= 6) two.push([x, val(yAt(l, x))]);
  return {
    kind: "plot", prompt: `ارسم المستقيم ${$(shown)}. اسحب $A$ و$B$ إلى مكانين عليه.`, points: two, line: l, hint,
    check: ([a, b]) => {
      if (a[0] === b[0] && a[1] === b[1]) return "النقطتان في مكان واحد. يلزم نقطتان مختلفتان لرسم مستقيم.";
      for (const [q, name] of [[a, "A"], [b, "B"]]) if (!onLine(l, q)) return `النقطة ${$(`${name}${pt(...q)}`)} ليست على المستقيم. عندما ${$(`x = ${q[0]}`)} يكون ${$(`y = ${S(yAt(l, q[0]))}`)}.`;
      return "";
    },
  };
};
const plotWhole = () => { const l = line(fr(pick([1, 2, 3, -1, -2, -3])), fr(nz(-3, 3))); return plot(l, eqLine(l), `ابدأ من المقطع $y$، ثم تحرّك خطوة يمينًا و${$(String(Math.abs(l.m.n)))} ${l.m.n > 0 ? "لأعلى" : "لأسفل"}.`); };
const plotFraction = () => { const l = line(pick([fr(1, 2), fr(3, 2), fr(2, 3), fr(-1, 2), fr(-3, 2), fr(-2, 3)]), fr(nz(-2, 2))); return plot(l, eqLine(l), `ابدأ من المقطع $y$، ثم تحرّك ${$(String(l.m.d))} يمينًا و${$(String(Math.abs(l.m.n)))} ${l.m.n > 0 ? "لأعلى" : "لأسفل"}.`); };
const plotStandard = () => {
  const [a, b] = pick([[2, 3], [3, 2], [4, 2], [2, 4], [6, 3], [3, 6], [-3, 2], [4, -2], [-2, -4], [6, -2], [5, -5]]);
  const l = line(fr(-b, a), fr(b));
  return plot(l, eqStandard(...standard(l)), "أسهل طريقة هي المقطعان. ضع $x = 0$ ثم ضع $y = 0$.");
};
const matchGraphs = (count = 3) => () => {
  const m = pick([fr(1), fr(2), fr(1, 2)]);
  const c = pick([1, 2, 3]);
  const all = [line(m, fr(c)), line(neg(m), fr(c)), line(m, fr(-c)), line(neg(m), fr(-c))];
  const pairs = shuffle(all).slice(0, count).map((l) => ({
    l, s: eqLine(l), points: [[0, val(l.c)], [1, val(yAt(l, 1))]],
    why: (o) => (Math.sign(o.l.m.n) !== Math.sign(l.m.n)
      ? `ميل ${$(eqLine(l))} ${l.m.n > 0 ? "موجب، فالمستقيم يصعد" : "سالب، فالمستقيم ينزل"} نحو اليمين، وهذا الرسم عكس ذلك.`
      : `المستقيم ${$(eqLine(l))} يقطع محور $y$ ${l.c.n > 0 ? "فوق" : "تحت"} نقطة الأصل. انظر إلى هذا الرسم.`),
  }));
  return { kind: "match", prompt: "صِل كل معادلة برسمها.", pairs, order: shuffle(pairs.map((_, i) => i)), hint: "اسأل سؤالين: هل المستقيم صاعد أم نازل؟ وهل يقطع محور $y$ فوق نقطة الأصل أم تحتها؟" };
};

/* ------------------------------------------------------------------ sets */

/** The questions of each lesson, easy to hard */
export const SETS = {
  slope: [signOf, slopeFromGraph, slopeOf(1, 9), flatOrUpright, slopeOf(-6, 6), slopeUnknown],
  parallel: [parallelSlope, areParallel, slopeOfParallel, onOneLine, parallelUnknown],
  perpendicular: [perpSlope, classifySlopes, perpToAxis, slopeOfPerp, classifyPoints, perpUnknown],
  intercepts: [cutsFromGraph, whichZero, cutsFromStandard, cutPoint, throughOrigin, cutsFromSlope],
  equation: [readEquation, writeEquation, equationFromGraph, isOnLine, tidyEquation, relatedEquation],
  point: [pointForm, lineFromPoint, lineFromTwo, lineRelated(true), lineRelated(false)],
  standard: [slopeOfStandard, toStandard, readStandard, classifyEquations, standardUnknown],
  drawing: [specialLine, plotWhole, matchGraphs(3), plotFraction, plotStandard],
};
const FINAL = [
  ["slope", slopeFromGraph], ["parallel", parallelSlope], ["perpendicular", perpSlope], ["intercepts", cutsFromStandard], ["equation", equationFromGraph], ["drawing", matchGraphs(4)],
  ["perpendicular", classifyPoints], ["equation", tidyEquation], ["standard", readStandard], ["drawing", plotStandard], ["point", lineFromTwo], ["point", lineRelated(false)],
];
export const lessonQuestions = (id) => () => SETS[id].map((make) => make());
export const finalQuestions = () => FINAL.map(([lesson, make]) => ({ ...make(), lesson }));
/** One question that checks an idea in the middle of a lesson */
export const single = { signOf, areParallel, onOneLine, perpSlope, whichZero, readEquation, pointForm, slopeOfStandard, isOnLine };
export const plotQuestions = [plotWhole, plotFraction, plotStandard];
