// The lessons app: the front page, one page per lesson, the free board and the final challenge.
// Addresses look like /student/#slope. There is no framework and nothing to build.

import { Graph, drawLine } from "./graph.js";
import { S, eqLine, eqStandard, isVertical, pt, relation, standard, through, xCut, yCut } from "./math.js";
import { best, last, saveLast } from "./progress.js";
import { finalQuestions, lessonQuestions } from "./questions.js";
import { $, btn, el, icon, practice, say } from "./ui.js";
import { UNIT1, legs } from "./unit1.js";
import { UNIT2 } from "./unit2.js";

const LESSONS = [...UNIT1, ...UNIT2];
const main = $("#main");
const student = decodeURIComponent((document.cookie.split("; ").find((c) => c.startsWith("student=")) || "=").split("=")[1] || "");
const link = (href, cls, ...inside) => { const a = el(`a${cls ? `.${cls}` : ""}`, ...inside); a.href = href; return a; };
const isDone = (id) => Boolean(best(id));
const samePlace = (a, b) => a[0] === b[0] && a[1] === b[1];

/* ------------------------------------------------------------ front page */

// A small picture for each lesson, drawn by the same graphs
const ART = {
  slope: (g) => { g.line(0.75, -0.5, { width: 3 }); legs(g, [-2, -2], [2, 1], false); },
  parallel: (g) => { g.line(0.6, 1.6, { width: 3 }); g.line(0.6, -1.6, { width: 3, color: "2" }); },
  perpendicular: (g) => { g.line(0.5, 0, { width: 3 }); g.line(-2, 0, { width: 3, color: "2" }); g.corner([0, 0], [2, 1], [-1, 2], "y"); },
  intercepts: (g) => { g.line(-0.75, 1.8, { width: 3 }); g.dot([2.4, 0], { color: "x", r: 6 }); g.dot([0, 1.8], { color: "y", r: 6 }); },
  equation: (g) => { g.line(1, -1, { width: 3 }); g.dot([0, -1], { color: "y", r: 6 }); g.dot([2, 1], { r: 5 }); },
  point: (g) => { for (const m of [-3, -1, -0.3, 0.2, 1.6, 5]) g.line(m, 0.8 + m, { width: 1.4, opacity: 0.25 }); g.line(0.6, 1.4, { width: 3 }); g.dot([-1, 0.8], { color: "y", r: 6 }); },
  standard: (g) => { g.through([-3, 2.5], [3, -1.5], { width: 3 }); for (const x of [-3, 0, 3]) g.dot([x, 0.5 - (2 * x) / 3], { color: "2", r: 5.5 }); },
  drawing: (g) => { g.through([-3, -2], [2.5, 1.7], { width: 2.5, dash: "7 7" }); g.dot([-3, -2], { r: 6 }); g.dot([2.5, 1.7], { r: 6 }); },
  board: (g) => { g.line(1.4, 1, { width: 3 }); g.line(-0.5, 0.5, { width: 3, color: "2" }); g.line(0, -1.6, { width: 3, color: "y" }); },
  final: (g) => { g.path(`M${g.px(-2.4)} ${g.py(0.2)}L${g.px(-0.6)} ${g.py(-1.7)}L${g.px(2.8)} ${g.py(2)}`, { color: "2", width: 6 }); },
};
const art = (id) => { const box = el("span.art"); new Graph(box, { x: [-4, 4], y: [-3, 3], mini: true }).draw(ART[id]); return box; };

const row = (id, name, lead, state) => el("li", link(`#${id}`, `row${isDone(id) ? ".is-done" : ""}`, art(id), el("span.row-text", el("b", name), el("span", lead)), state));
const state = (id) => { const s = best(id); return s ? el("span.state", icon("yes"), el("span", `$${s.good} / ${s.of}$`)) : null; };

const home = () => {
  const next = LESSONS.find((l) => l.id === last() && !isDone(l.id)) || LESSONS.find((l) => !isDone(l.id));
  const started = Boolean(last()) || LESSONS.some((l) => isDone(l.id));
  let [a, b] = [[-3, -3], [2, 2]];
  const show = el("p.hero-eq");
  const said = el("p.hero-said");
  const stage = el("div.hero-stage");
  main.append(el("section.hero",
    el("div.hero-text",
      el("h1", `أهلًا ${student}.`, el("br"), "اسحب النقطتين وشاهد المعادلة تتغيّر."),
      el("p", "ثمانية دروس قصيرة عن الخط المستقيم. في كل درس فكرة، وقاعدة، ومعمل تجرّب فيه بنفسك، وأسئلة بأرقام جديدة كل مرة."),
      link(next ? `#${next.id}` : "#final", "btn.main.is-large", next ? (started ? `تابع: ${next.name}` : "ابدأ الدرس الأول") : "ادخل التحدي النهائي")),
    el("div.hero-graph", stage, el("div.hero-read", show, said))));
  const g = new Graph(stage, { x: [-7, 7], y: [-5, 5], label: "حرّك النقطتين" });
  const update = () => {
    if (samePlace(a, b)) { say(show, "$y = ?$"); say(said, "باعد بين النقطتين."); return; }
    const l = through(a, b);
    say(show, `$${eqLine(l, true)}$`);
    say(said, isVertical(l) ? "مستقيم رأسي، ميله غير معرّف." : l.m.n === 0 ? "مستقيم أفقي، ميله $0$." : `الميل $${S(l.m)}$، ويقطع محور $y$ عند $[y:${S(l.c)}]$.`);
  };
  g.handle({ name: "A", at: () => a, move: (x, y) => { a = [x, y]; update(); } });
  g.handle({ name: "B", at: () => b, move: (x, y) => { b = [x, y]; update(); } });
  g.draw(() => { if (!samePlace(a, b)) { g.through(a, b, { width: 3.5 }); legs(g, a, b, false); } });
  update();

  const list = (lessons) => el("ol.rows", lessons.map((l) => row(l.id, l.name, l.lead, state(l.id))));
  main.append(el("div.map",
    el("section.map-1", el("h2", "ميل المستقيم"), list(UNIT1)),
    el("section.map-2", el("h2", "معادلة المستقيم"), list(UNIT2)),
    el("section.map-3", el("h2", "بعد الدروس"), el("ul.rows",
      row("board", "السبورة الحرة", "ارسم حتى ثلاثة مستقيمات، وقارن بينها.", null),
      row("final", "التحدي النهائي", "اثنا عشر سؤالًا من كل الدروس، من الأسهل إلى الأصعب.", state("final"))))));
  const out = btn("تسجيل الخروج", async () => { await fetch("/api/student/session", { method: "DELETE" }); location.reload(); }, "quiet");
  main.append(el("footer.foot", el("p", "تقدّمك محفوظ في هذا المتصفح."), out));
};

/* ---------------------------------------------------------------- lesson */

let spy;
const head = (title, lead) => {
  const h1 = el("h1", title);
  h1.tabIndex = -1;
  main.append(el("div.page-head", link("#", "back", icon("back"), "كل الدروس"), h1, el("p", lead)));
};
const lesson = (l) => {
  saveLast(l.id);
  head(l.name, l.lead);
  const after = LESSONS[LESSONS.indexOf(l) + 1];
  const parts = [...l.parts, ["تدريب", "اختبر فهمك", (host) => {
    host.append(el("p", "ابدأ من الأسهل. إذا أخطأت ستعرف السبب ويمكنك أن تحاول من جديد."));
    practice(host, { id: l.id, make: lessonQuestions(l.id) });
  }]];
  const nav = el("nav.parts");
  nav.setAttribute("aria-label", "أجزاء الدرس");
  const inner = el("div.parts-in");
  nav.append(inner);
  main.append(nav);
  const sections = parts.map(([name, title, build], i) => {
    const h2 = el("h2", title);
    h2.tabIndex = -1;
    const section = el("section.part", h2);
    section.setAttribute("aria-label", name);
    main.append(section);
    build(section);
    const b = btn(name, () => { section.scrollIntoView(); h2.focus({ preventScroll: true }); });
    inner.append(b);
    return { section, b, i };
  });
  // The part that is on the screen is marked in the menu
  spy = new IntersectionObserver((seen) => {
    for (const s of seen) if (s.isIntersecting) {
      const now = sections.find((x) => x.section === s.target);
      sections.forEach((x) => x.b.toggleAttribute("aria-current", x === now));
      const box = inner.getBoundingClientRect();
      const r = now.b.getBoundingClientRect();
      if (r.left < box.left || r.right > box.right) inner.scrollBy({ left: r.left + r.width / 2 - box.left - box.width / 2, behavior: "smooth" });
    }
  }, { rootMargin: "-25% 0px -70% 0px" });
  sections.forEach((x) => spy.observe(x.section));
  main.append(after
    ? link(`#${after.id}`, "next", art(after.id), el("span", el("span", "الدرس التالي"), el("b", after.name)), icon("next"))
    : link("#final", "next", art("final"), el("span", el("span", "أنهيت كل الدروس"), el("b", "التحدي النهائي")), icon("next")));
};

/* ----------------------------------------------------------------- board */

const board = () => {
  head("السبورة الحرة", "ارسم مستقيمات بسحب النقاط، واقرأ معادلة كل واحد وعلاقته بالآخر.");
  const COLORS = ["ink", "2", "y"];
  const START = [[[-5, -3], [1, 1]], [[-3, 4], [1, -2]], [[2, -4], [6, 2]]];
  const lines = [START[0].map((q) => [...q]), START[1].map((q) => [...q])];
  const stage = el("div.lab-stage");
  const side = el("div.lab-side");
  const list = el("div.board-list");
  const links = el("div.calc");
  const more = btn("أضف مستقيمًا", () => { lines.push(START[lines.length].map((q) => [...q])); update(); g.paint(); }, "main");
  const less = btn("احذف الأخير", () => { lines.pop(); update(); g.paint(); }, "quiet");
  side.append(list, links, el("div.row", more, less));
  const section = el("section.part", el("div.lab.is-board", stage, side));
  main.append(section);
  const g = new Graph(stage, { x: [-9, 9], y: [-7, 7], label: "سبورة حرة" });
  const get = (i) => (samePlace(...lines[i]) ? null : through(...lines[i]));
  const WORD = { parallel: "$//$ متوازيان", perpendicular: "$⊥$ متعامدان", same: "منطبقان", neither: "متقاطعان" };
  const update = () => {
    list.replaceChildren(...lines.map((_, i) => {
      const l = get(i);
      if (!l) return el(`div.board-line.is-${COLORS[i]}`, el("p", "باعد بين النقطتين."));
      const cuts = [["المقطع $x$", xCut(l)], ["المقطع $y$", yCut(l)]].map(([n, v]) => el("span", `${n}: `, v ? `$${S(v)}$` : "لا يوجد"));
      return el(`div.board-line.is-${COLORS[i]}`, el("p.big", `$L_${i + 1}:  ${eqLine(l)}$`), el("p", `$${eqStandard(...standard(l))}$`), el("p.small", el("span", "الميل: ", l.m ? `$${S(l.m)}$` : "غير معرّف"), ...cuts));
    }));
    const both = [];
    for (let i = 0; i < lines.length; i += 1) for (let j = i + 1; j < lines.length; j += 1) if (get(i) && get(j)) both.push(el("p.pairs", el("span", `$L_${i + 1}$ و$L_${j + 1}$`), el("b", WORD[relation(get(i), get(j))])));
    links.replaceChildren(...both);
    more.hidden = lines.length === 3;
    less.hidden = lines.length === 1;
  };
  for (let i = 0; i < 3; i += 1) for (const k of [0, 1]) g.handle({ name: "ABCDEF"[2 * i + k], color: COLORS[i], hidden: () => !lines[i], at: () => lines[i]?.[k] || [0, 0], move: (x, y) => { lines[i][k] = [x, y]; update(); } });
  g.draw(() => lines.forEach((two, i) => {
    const l = get(i);
    if (l) drawLine(g, l, { color: COLORS[i], name: `$L_${i + 1}$`, along: 0.95 });
    two.forEach((q, k) => g.tag(q, `$${"ABCDEF"[2 * i + k]}${pt(...q)}$`, { at: "nw", gap: 17, color: COLORS[i] }));
  }));
  update();
};

/* ----------------------------------------------------------------- final */

const final = () => {
  head("التحدي النهائي", "اثنا عشر سؤالًا من كل الدروس. في النهاية ستعرف أي درس يحتاج إلى مراجعة.");
  const section = el("section.part");
  main.append(section);
  practice(section, {
    id: "final", make: finalQuestions,
    after: (results, foot) => {
      const weak = [...new Set(results.filter((r) => !r.first).map((r) => r.q.lesson))].map((id) => LESSONS.find((l) => l.id === id));
      foot.append(weak.length
        ? el("div.weak", el("p", "راجع هذه الدروس، ثم عد إلى هنا:"), el("ul", weak.map((l) => el("li", link(`#${l.id}`, "", l.name)))))
        : el("div.weak", el("p", "لا يوجد درس يحتاج إلى مراجعة. أحسنت.")));
    },
  });
};

/* ---------------------------------------------------------------- routes */

const show = (first) => {
  const id = location.hash.slice(1);
  const found = LESSONS.find((l) => l.id === id);
  spy?.disconnect();
  main.replaceChildren();
  main.className = found ? "is-lesson" : id === "board" || id === "final" ? "is-lesson" : "is-home";
  if (found) lesson(found);
  else if (id === "board") board();
  else if (id === "final") final();
  else home();
  const name = found?.name.replace(/\$/g, "") || { board: "السبورة الحرة", final: "التحدي النهائي" }[id];
  document.title = name ? `${name} | معمل الخط المستقيم` : "معمل الخط المستقيم";
  if (first === true) return;
  scrollTo({ top: 0, behavior: "instant" });
  $("h1", main)?.focus({ preventScroll: true });
};
addEventListener("hashchange", show);
show(true);
