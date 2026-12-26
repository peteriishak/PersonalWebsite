// The pieces that lessons are made of: sliders, labs with missions, worked examples, "find the mistake",
// and the questions with their feedback.

import { Graph } from "./graph.js";
import { S, eq, parse, t } from "./math.js";
import { saveScore } from "./progress.js";

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** el("p.note", "text with $maths$", child, ...). Strings may hold maths, so they go through t(). */
export const el = (spec, ...children) => {
  const [tag, ...classes] = spec.split(".");
  const node = document.createElement(tag || "div");
  if (classes.length) node.className = classes.join(" ");
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    if (typeof c === "string") node.insertAdjacentHTML("beforeend", t(c));
    else node.append(c);
  }
  return node;
};
export const say = (node, text) => { node.innerHTML = t(text); return node; };
export const btn = (text, on, cls = "") => {
  const b = el(`button.btn${cls ? `.${cls}` : ""}`, text);
  b.type = "button";
  b.addEventListener("click", on);
  return b;
};
export const icon = (name) => {
  const paths = {
    yes: "M5 12.500l4.500 4.500L19 7.500", no: "M7 7l10 10M17 7L7 17", next: "M14 6l-6 6 6 6", back: "M10 6l6 6-6 6",
    again: "M5 12a7 7 0 1 0 2.200-5.100M5 4v4h4", play: "M8 5.500v13l10.500-6.500z", star: "M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800L7 19l1.100-5.500L4 9.700 9.600 9z", erase: "M9 6h11v12H9l-6-6zM12 9.500l5 5M17 9.500l-5 5",
  };
  const span = document.createElement("span");
  span.className = `icon i-${name}`;
  span.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  return span;
};

const calm = matchMedia("(prefers-reduced-motion: reduce)");
/** Counts from 0 to 1. Returns a function that stops it. */
export const tween = (ms, step, done = () => {}) => {
  if (calm.matches) { step(1); done(); return () => {}; }
  const start = performance.now();
  let id = 0;
  const tick = (now) => {
    const k = Math.min(1, (now - start) / ms);
    step(k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
    if (k < 1) id = requestAnimationFrame(tick);
    else done();
  };
  id = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(id);
};

/* -------------------------------------------------------------- controls */

/** A slider with - and + buttons. `values` is a list of anything; `show` writes one of them. */
export const slider = ({ label, values, value, show = (v) => `$${v}$`, on, color = "ink" }) => {
  let i = Math.max(0, values.findIndex((v) => v === value || eq(v, value)));
  const out = el("output");
  const range = Object.assign(document.createElement("input"), { type: "range", min: 0, max: values.length - 1, step: 1 });
  range.dir = "ltr";
  const words = label.replace(/\$/g, "").replace(/\[\w:|\]/g, "");
  range.setAttribute("aria-label", words);
  const paint = () => {
    range.value = i;
    range.style.setProperty("--fill", `${(100 * i) / (values.length - 1)}%`);
    say(out, show(values[i]));
    range.setAttribute("aria-valuetext", out.querySelector(".m")?.getAttribute("aria-label") || out.textContent);
    less.disabled = i === 0;
    more.disabled = i === values.length - 1;
  };
  const go = (to) => {
    const next = Math.min(Math.max(to, 0), values.length - 1);
    if (next === i) return;
    i = next;
    paint();
    on(values[i]);
  };
  const less = btn("$-$", () => go(i - 1), "round");
  const more = btn("$+$", () => go(i + 1), "round");
  less.setAttribute("aria-label", `أقل: ${words}`);
  more.setAttribute("aria-label", `أكثر: ${words}`);
  range.addEventListener("input", () => go(Number(range.value)));
  const row = el("div.slide-row", less, range, more);
  row.dir = "ltr";
  const root = el(`div.slide.is-${color}`, el("div.slide-top", el("span", label), out), row);
  paint();
  return { root, get value() { return values[i]; }, set(v) { i = values.findIndex((w) => w === v || eq(w, v)); paint(); } };
};
export const whole = (from, to, step = 1) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, k) => from + k * step);

/** Buttons where one is chosen: options are [value, text] */
export const choose = (options, value, on, label = "") => {
  const root = el("div.choose");
  root.setAttribute("role", "group");
  if (label) root.setAttribute("aria-label", label);
  const set = (v) => { for (const b of root.children) b.setAttribute("aria-pressed", String(b.value === String(v))); };
  for (const [v, text] of options) {
    const b = btn(text, () => { set(v); on(v); });
    b.value = v;
    root.append(b);
  }
  set(value);
  return { root, set };
};

/* ------------------------------------------------------------------ labs */

/** Small goals for a lab. Each is ticked once its test has held for a moment, so passing through doesn't count. */
export const missions = (list) => {
  const items = list.map(([text, test]) => ({ test, done: false, li: el("li", el("span.tick", icon("yes")), el("span", text)) }));
  const count = el("span.count");
  const root = el("div.missions", el("div.missions-top", el("h4", "مهمّات"), count), el("ul", items.map((m) => m.li)));
  root.setAttribute("aria-live", "polite");
  const tally = () => say(count, `$${items.filter((m) => m.done).length} / ${items.length}$`);
  tally();
  let wait;
  return {
    root,
    check() {
      clearTimeout(wait);
      wait = setTimeout(() => {
        const hit = items.filter((m) => !m.done && m.test());
        for (const m of hit) { m.done = true; m.li.classList.add("is-done"); }
        if (!hit.length) return;
        tally();
        if (items.every((m) => m.done)) root.classList.add("is-all");
      }, 450);
    },
  };
};

/** Graph on one side, controls on the other. `side` holds everything beside the graph. */
export const lab = (host, { graph, side, under }) => {
  const stage = el("div.lab-stage");
  host.append(el("div.lab", stage, el("div.lab-side", side)));
  const g = new Graph(stage, graph);
  if (under) stage.append(under);
  return g;
};
/** Text beside a picture */
export const split = (host, text, picture) => host.append(el("div.split", el("div.split-text", text), el("div.split-pic", picture)));

/** The rule, set large. `parts` explains each letter. */
export const rule = (formula, parts = []) => el("div.rule", el("div.rule-main", `$${formula}$`), parts.length ? el("ul", parts.map((p) => el("li", p))) : null);
export const note = (...text) => el("div.note", text.map((s) => (typeof s === "string" ? el("p", s) : s)));

/**
 * A solved example that opens one step at a time.
 * steps: [what to do, the maths, draw(g)]. Each step's drawing stays when the next one opens.
 */
export const worked = (host, { task, graph, steps, base }) => {
  const list = el("ol.steps");
  let shown = 0;
  const stage = el("div.worked-stage");
  const next = btn("الخطوة التالية", () => open(shown + 1), "main");
  const again = btn("من البداية", () => open(1), "quiet");
  const items = steps.map(([say1, maths]) => el("li", el("p", say1), ...[maths].flat().filter(Boolean).map((m) => el("p.eq", `$${m}$`))));
  list.append(...items);
  host.append(el("div.worked", el("div.worked-text", el("p.task", task), list, el("div.row", next, again)), stage));
  const g = new Graph(stage, graph);
  const open = (k) => {
    shown = k;
    items.forEach((li, i) => { li.hidden = i >= k; li.classList.toggle("is-now", i === k - 1); });
    next.hidden = k === steps.length;
    again.hidden = k === 1;
    g.paint();
  };
  g.draw(() => { base?.(g); steps.slice(0, shown).forEach(([, , draw], i) => draw?.(g, i === shown - 1)); });
  open(1);
};

/** A solution with one wrong line. The student taps it. */
export const spot = ({ task, lines, wrong, why, fix }) => {
  const feedback = el("div.feedback");
  feedback.setAttribute("aria-live", "polite");
  feedback.hidden = true;
  const buttons = lines.map((s, i) => btn(`$${s}$`, () => {
    feedback.hidden = false;
    if (i === wrong) {
      buttons.forEach((b, k) => { b.disabled = true; b.classList.toggle("is-wrong", k === wrong); });
      feedback.className = "feedback is-yes";
      feedback.replaceChildren(icon("yes"), el("div", el("p", `**وجدته.** ${why}`), ...[fix].flat().map((f) => el("p.eq", `$${f}$`))));
    } else {
      buttons[i].disabled = true;
      feedback.className = "feedback is-no";
      feedback.replaceChildren(icon("no"), el("div", el("p", i < wrong ? "هذا السطر صحيح. انظر إلى ما بعده." : "الخطأ بدأ قبل هذا السطر.")));
    }
  }, "line"));
  return el("div.spot", el("p.task", task), el("p.hint", "سطر واحد هنا فيه خطأ. اضغط عليه."), el("div.lines", buttons), feedback);
};

/* ------------------------------------------------------------- questions */

const PRAISE = ["إجابة صحيحة.", "أحسنت.", "صحيح تمامًا.", "ممتاز."];
let praise = 0;
const touch = matchMedia("(pointer: coarse)");

/** Number boxes with a keypad under them on touch screens, where the usual keyboard hides the minus sign and the slash. */
const boxes = (fields, enter) => {
  const inputs = fields.map((f) => {
    const input = Object.assign(document.createElement("input"), { type: "text", autocomplete: "off", spellcheck: false, maxLength: 9 });
    input.dir = "ltr";
    input.setAttribute("aria-label", f.name || (f.before || "").replace(/[[\]$]|\w:/g, ""));
    if (touch.matches) input.inputMode = "none";
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); const k = inputs.indexOf(input); if (k < inputs.length - 1 && inputs[k + 1].value === "") inputs[k + 1].focus(); else enter(); } });
    return input;
  });
  const row = el("div.fields", fields.map((f, i) => {
    const label = el("label.field", f.before ? `$${f.before}$` : null, inputs[i], f.after ? `$${f.after}$` : null);
    label.dir = "ltr";
    return label;
  }));
  row.dir = "ltr";
  if (!touch.matches) return { inputs, root: row };
  let now = inputs[0];
  const mark = () => inputs.forEach((i) => i.classList.toggle("is-now", i === now));
  inputs.forEach((i) => i.addEventListener("focus", () => { now = i; mark(); }));
  mark();
  const press = (k) => {
    if (now.disabled) return;
    if (k === "del") now.value = now.value.slice(0, -1);
    else if (now.value.length < 9) now.value += k;
    now.dispatchEvent(new Event("input"));
  };
  const pad = el("div.pad", ["1", "2", "3", "4", "5", "6", "del", "7", "8", "9", "0", "-", "/", "."].map((k) => {
    const b = btn(k === "del" ? "" : `$${k}$`, () => press(k));
    if (k === "del") { b.append(icon("erase")); b.setAttribute("aria-label", "امسح"); }
    b.addEventListener("pointerdown", (e) => e.preventDefault());
    return b;
  }));
  pad.dir = "ltr";
  return { inputs, root: el("div.answer-pad", row, pad) };
};

/**
 * Shows one question. See questions.js for the kinds. done(firstTry) runs when it is answered or given up.
 * Wrong answers are explained and can be tried again; only the first try counts.
 */
export const ask = (host, q, done) => {
  const feedback = el("div.feedback");
  feedback.setAttribute("aria-live", "polite");
  feedback.hidden = true;
  const area = el("div.answer");
  const help = el("div.row");
  const root = el("div.question", el("p.prompt", q.prompt), area, feedback, help);
  host.append(root);
  let misses = 0;
  let over = false;

  if (q.graph) {
    const fig = el("div.fig");
    root.insertBefore(fig, area);
    new Graph(fig, q.graph).draw(q.graph.draw);
  }
  const why = () => [...(q.solution || [])].map((s) => el("p", s));
  const finish = (good, text) => {
    over = true;
    feedback.hidden = false;
    feedback.className = `feedback ${good ? "is-yes" : "is-shown"}`;
    feedback.replaceChildren(...(good ? [icon("yes")] : []), el("div", el("p", text), ...why()));
    help.replaceChildren();
    done(good && misses === 0);
  };
  const right = (extra = "") => finish(true, `**${PRAISE[(praise += 1) % PRAISE.length]}** ${extra}`);
  const wrong = (text) => {
    misses += 1;
    feedback.hidden = false;
    feedback.className = "feedback is-no";
    feedback.replaceChildren(icon("no"), el("div", el("p", text)));
    if (misses >= 2 && !give.isConnected) help.append(give);
  };
  const hint = btn("تلميح", () => { feedback.hidden = false; feedback.className = "feedback is-hint"; feedback.replaceChildren(el("div", el("p", q.hint))); hint.remove(); }, "quiet");
  const give = btn("أرني الحل", () => { reveal(); finish(false, (q.solution ? "**هذا هو الحل.** اقرأه خطوة خطوة." : q.kind === "plot" ? `**هذا هو الحل.** المستقيم يمر بالنقطتين $(${q.points[0].join(", ")})$ و$(${q.points[1].join(", ")})$.` : "**هذا هو الحل.** قارن كل معادلة برسمها: أين يقطع المستقيم محور $y$، وهل يصعد أم ينزل؟")); }, "quiet");
  if (q.hint) help.append(hint);
  let reveal = () => {};

  if (q.kind === "choice") {
    const buttons = q.options.map((o) => btn(o.s, () => {
      if (over) return;
      if (o.ok) { buttons.forEach((b) => { b.disabled = true; }); buttons[q.options.indexOf(o)].classList.add("is-right"); right(o.why); return; }
      const b = buttons[q.options.indexOf(o)];
      b.disabled = true;
      b.classList.add("is-wrong");
      wrong(o.why);
    }, "option"));
    reveal = () => buttons.forEach((b, i) => { b.disabled = true; b.classList.toggle("is-right", Boolean(q.options[i].ok)); });
    area.append(el(`div.options${q.wide ? ".is-wide" : ""}`, buttons));
  }

  if (q.kind === "fields") {
    const check = () => {
      if (over) return;
      const given = inputs.map((i) => parse(i.value));
      const empty = given.findIndex((v) => !v);
      if (empty >= 0) {
        feedback.hidden = false;
        feedback.className = "feedback is-hint";
        feedback.replaceChildren(el("div", el("p", inputs[empty].value.trim() ? "لم أفهم هذا الرقم. اكتبه مثل $3$ أو $-2$ أو $2/3$." : "املأ كل الخانات أولًا.")));
        inputs[empty].focus();
        return;
      }
      const good = given.map((v, i) => eq(v, q.fields[i].answer));
      inputs.forEach((i, k) => i.classList.toggle("is-bad", !good[k]));
      if (good.every(Boolean)) { inputs.forEach((i) => { i.disabled = true; i.classList.add("is-good"); }); go.remove(); right(); return; }
      wrong(q.diagnose?.(given) || (good.some(Boolean) ? "جزء من إجابتك صحيح. راجع الخانة الحمراء." : "ليست هذه الإجابة. راجع خطواتك وجرّب مرة أخرى."));
    };
    const { inputs, root: row } = boxes(q.fields, check);
    const go = btn("تحقّق", check, "main");
    reveal = () => { inputs.forEach((i, k) => { i.value = S(q.fields[k].answer).replace(/\{(\d+)\|(\d+)\}/, "$1/$2"); i.disabled = true; i.classList.remove("is-bad"); }); go.remove(); };
    area.append(row, go);
  }

  if (q.kind === "plot") {
    const pts = [[-3, -3], [3, -3]];
    const fig = el("div.fig");
    area.append(fig);
    let shown = false;
    const g = new Graph(fig, { x: [-7, 7], y: [-7, 7], label: "ارسم المستقيم" });
    ["A", "B"].forEach((name, i) => g.handle({ name, color: "ink", at: () => pts[i], move: (x, y) => { if (!over) pts[i] = [x, y]; } }));
    g.draw(() => {
      g.through(pts[0], pts[1], { color: shown ? "y" : "ink", width: 3 });
      pts.forEach((p, i) => g.tag(p, `$${"AB"[i]}(${p[0]}, ${p[1]})$`, { gap: 15 }));
    });
    const go = btn("تحقّق", () => {
      const text = q.check(pts);
      if (text) return wrong(text);
      go.remove();
      return right();
    }, "main");
    reveal = () => { shown = true; pts.splice(0, 2, ...q.points); go.remove(); g.paint(); };
    area.append(go);
  }

  if (q.kind === "match") {
    let picked = 0;
    const left = new Set(q.pairs.map((_, i) => i));
    const chips = q.pairs.map((p, i) => btn(`$${p.s}$`, () => pick(i), "option"));
    const pick = (i) => { picked = i; chips.forEach((c, k) => c.setAttribute("aria-pressed", String(k === i))); };
    const cards = q.order.map((i) => {
      const card = btn("", () => {
        if (over || !left.has(i)) return;
        if (i !== picked) { card.classList.add("is-wrong"); setTimeout(() => card.classList.remove("is-wrong"), 700); wrong(q.pairs[picked].why(q.pairs[i])); return; }
        settle(i);
        feedback.hidden = true;
        if (left.size) pick([...left][0]);
        else right("كل معادلة وصلت إلى مستقيمها.");
      }, "card");
      const title = el("span.card-name", "؟");
      card.append(title);
      new Graph(card, { x: [-5, 5], y: [-5, 5], mini: true }).draw((g) => { g.through(...q.pairs[i].points, { width: 3 }); });
      card.setAttribute("aria-label", `رسم ${q.order.indexOf(i) + 1}`);
      return Object.assign(card, { index: i, words: title });
    });
    const settle = (i) => {
      left.delete(i);
      chips[i].disabled = true;
      const card = cards.find((c) => c.index === i);
      card.disabled = true;
      card.classList.add("is-right");
      say(card.words, `$${q.pairs[i].s}$`);
    };
    reveal = () => q.pairs.forEach((_, i) => settle(i));
    area.append(el("p.hint", "اختر معادلة، ثم اضغط على رسمها."), el("div.options", chips), el("div.cards", cards));
    pick(0);
  }
  return root;
};

/**
 * A set of questions, one at a time, easy to hard. `make` returns fresh questions with new numbers.
 * after(results) can add its own ending.
 */
export const practice = (host, { id, make, after }) => {
  const box = el("div.practice");
  host.append(box);
  const start = (focus) => {
    const list = make();
    const results = [];
    const dots = el("div.dots", list.map(() => el("i")));
    const where = el("span");
    const body = el("div");
    const next = btn("السؤال التالي", () => show(results.length, true), "main");
    const foot = el("div.row.practice-foot", next);
    box.replaceChildren(el("div.practice-top", where, dots), body, foot);
    const show = (k, move) => {
      body.replaceChildren();
      foot.hidden = true;
      say(where, `السؤال $${k + 1}$ من $${list.length}$`);
      dots.children[k].className = "is-now";
      const root = ask(body, list[k], (first) => {
        results.push({ q: list[k], first });
        dots.children[k].className = first ? "is-yes" : "is-seen";
        if (results.length < list.length) foot.hidden = false;
        else end();
      });
      if (move) { root.tabIndex = -1; root.focus({ preventScroll: true }); box.scrollIntoView({ block: "start", behavior: calm.matches ? "auto" : "smooth" }); }
    };
    const end = () => {
      const good = results.filter((r) => r.first).length;
      const part = good / list.length;
      saveScore(id, good, list.length);
      const words = part === 1 ? "كل الإجابات صحيحة من أول محاولة. أنت جاهز لما بعده." : part >= 0.6 ? "مستوى جيد. جرّب مجموعة جديدة لتثبّت الفكرة." : "الفكرة تحتاج مراجعة قصيرة. ارجع إلى المعمل، ثم جرّب أرقامًا جديدة.";
      const close = el("div.result", el("p.result-score", `$${good} / ${list.length}$`), el("div", el("p", `أجبت عن $${good}$ من $${list.length}$ من أول محاولة.`), el("p", words)), btn("أسئلة جديدة", () => start(true), "main"));
      foot.hidden = false;
      foot.replaceChildren(close);
      after?.(results, foot);
    };
    show(0, focus);
  };
  start(false);
};

