// Peter's exam practice for EEC 222. Addresses look like /students/#buck-boost/verify/2.
// Each question has three layers (learn, recall, verify) and each layer shows one part at a time.

import { UNITS, judge } from "./check.js";
import { deckSize, openDeck } from "./deck.js";
import { diagram, pairName } from "./diagrams.js";
import { FORMULAS } from "./formulas.js";
import { blanks, block, cloze, inline, num, text } from "./maths.js";
import { LEVELS, get, last, put, reset, score, setLast } from "./progress.js";
import { QUESTIONS, TOPICS } from "./questions.js";
import { btn, el, html } from "./ui.js";

const LAYERS = { learn: "Learn", recall: "Recall", verify: "Verify" };
const $ = (id) => document.getElementById(id);
const [bar, rail, panel, next] = ["st-bar", "st-rail", "st-panel", "st-next"].map($);
let here = { q: QUESTIONS[0], layer: "learn", i: 0 };
let topic = "all";
let onSpace = null;
let onGrade = null;
let drawn = false; // false while the panel is being replaced

/* --------------------------------------------------------------- places */

const read = (hash) => {
  const [id, layer, i] = hash.replace(/^#/, "").split("/");
  const q = QUESTIONS.find((x) => x.id === id);
  if (!q) return null;
  const l = LAYERS[layer] ? layer : "learn";
  return { q, layer: l, i: Math.min(Math.max(Number.parseInt(i, 10) - 1 || 0, 0), q[l].length - 1) };
};
const address = ({ q, layer, i }) => `#${q.id}/${layer}/${i + 1}`;
const go = (to, { keep = false } = {}) => {
  const other = to.q !== here.q;
  // A lesson step counts once Peter moves on from it
  if (here.layer === "learn" && address(to) !== address(here)) put("learn", `${here.q.id}/${here.i}`, true);
  here = to;
  history[other ? "pushState" : "replaceState"](null, "", address(to));
  rail.classList.remove("is-open");
  draw();
  if (keep) return;
  const edge = bar.getBoundingClientRect().bottom + 12;
  const target = other ? panel : panel.querySelector(".layers");
  const y = target.getBoundingClientRect().top;
  if (other || y < edge || y > innerHeight * 0.6) scrollTo({ top: scrollY + y - edge, behavior: "instant" });
  panel.querySelector(".part-title")?.focus({ preventScroll: true });
};
/** The part before or after this one, across the layers of a question */
const beside = (by) => {
  const { q, layer, i } = here;
  if (q[layer][i + by]) return { q, layer, i: i + by };
  const names = Object.keys(LAYERS);
  const l = names[names.indexOf(layer) + by];
  return l ? { q, layer: l, i: by > 0 ? 0 : q[l].length - 1 } : null;
};
const move = (by) => { const to = beside(by); if (to) go(to); };

/* ------------------------------------------------- progress and switcher */

const state = (q, layer, i) => {
  if (layer === "learn") return get("learn", `${q.id}/${i}`) ? "ok" : "";
  if (layer === "recall") return { knew: "ok", again: "miss" }[get("cards", q.recall[i])] || "";
  return { solved: "ok", shown: "miss" }[get("parts", `${q.id}/${q.verify[i].id}`)] || "";
};
const nameOf = ({ q, layer, i }) => (layer === "learn" ? q.learn[i].title : layer === "recall" ? FORMULAS[q.recall[i]].name : `${q.verify[i].label} ${q.verify[i].title}`);
/** What to do next: missed things first, then the first thing not done */
const nextUp = () => {
  const all = QUESTIONS.flatMap((q) => ["learn", "recall", "verify"].flatMap((layer) => q[layer].map((_, i) => ({ q, layer, i }))));
  const missed = all.find((p) => state(p.q, p.layer, p.i) === "miss");
  return missed ? { ...missed, missed: true } : all.find((p) => !state(p.q, p.layer, p.i));
};

const drawBar = () => {
  const total = QUESTIONS.map(score).reduce((a, s) => ({ done: a.done + s.done, of: a.of + s.of }), { done: 0, of: 0 });
  const share = Math.round((100 * total.done) / total.of);
  const meter = el("div", "meter", [el("i")]);
  meter.setAttribute("role", "progressbar");
  meter.setAttribute("aria-label", "Peter's progress");
  meter.setAttribute("aria-valuenow", share);
  meter.setAttribute("aria-valuemin", 0);
  meter.setAttribute("aria-valuemax", 100);
  meter.firstChild.style.width = `${share}%`;
  const toggle = btn("Questions", () => { const open = rail.classList.toggle("is-open"); toggle.setAttribute("aria-expanded", String(open)); }, "only-small");
  toggle.setAttribute("aria-expanded", String(rail.classList.contains("is-open")));
  toggle.setAttribute("aria-controls", "st-rail");
  bar.firstElementChild.replaceChildren(toggle, el("div", "bar-mid", [el("p", "", [html("b", "", `${share}%`), html("span", "bar-words", ` ${total.done} of ${total.of} parts done`)]), meter]), btn("Recall deck", () => openDeck(), "main"));

  const up = nextUp();
  if (!up) { next.replaceChildren(html("p", "", "Every part is done. Run the recall deck once more on the morning of the exam.")); return; }
  const started = Boolean(last());
  const link = btn(started ? "Do this next" : "Start here", () => go(up), "main");
  next.replaceChildren(link, el("p", "", [html("b", "", text(up.missed ? "Missed last time: " : "")), `${nameOf(up)}`, html("span", "", text(` (${up.q.title}, ${LAYERS[up.layer].toLowerCase()})`))]));
};

const drawRail = () => {
  const filter = el("div", "choose", Object.entries({ all: "All", ...TOPICS }).map(([id, name]) => { const b = btn(name, () => { topic = id; drawRail(); rail.querySelector('.chip[aria-pressed="true"]').focus(); }, "chip"); b.setAttribute("aria-pressed", String(id === topic)); return b; }));
  filter.setAttribute("role", "group");
  filter.setAttribute("aria-label", "Show questions about");
  const groups = Object.entries(TOPICS).filter(([id]) => topic === "all" || topic === id).map(([id, name]) => el("section", "", [el("h2", "", name), el("ul", "", QUESTIONS.filter((q) => q.topic === id).map((q) => {
    const s = score(q);
    const b = html("button", "pick", `<span class="pick-code">${text(q.code)}</span><span class="pick-name">${text(q.title)}</span><span class="pick-foot"><span class="badge is-${s.level}">${LEVELS[s.level]}</span><span>${s.done} of ${s.of}</span></span>`);
    b.type = "button";
    if (q === here.q) b.setAttribute("aria-current", "true");
    b.addEventListener("click", () => go({ q, layer: "learn", i: 0 }));
    return el("li", "", [b]);
  }))]));
  let sure = false;
  const wipe = btn("Clear my progress", () => {
    if (!sure) { sure = true; wipe.textContent = "Press again to clear everything"; setTimeout(() => { sure = false; wipe.textContent = "Clear my progress"; }, 4000); return; }
    reset();
    draw();
  }, "quiet");
  rail.replaceChildren(filter, ...groups, el("div", "rail-foot", [el("p", "", "Progress is saved in this browser only."), wipe]));
};

/* ---------------------------------------------------------------- parts */

const callout = (kind, title, lines) => el("div", `heed is-${kind}`, [el("b", "", title), ...lines.map((l) => (typeof l === "string" ? el("p", "", l) : l))]);
const drawing = ([kind, start], label = "Show the drawing") => {
  const box = el("details", "drawing", [el("summary", "", label)]);
  box.addEventListener("toggle", () => { if (box.open && !box.querySelector("figure")) box.append(diagram(kind, start).root); });
  return box;
};
const title = (s) => { const h = el("h3", "part-title", s); h.tabIndex = -1; return h; };

let figure = null; // kept between steps of a lesson, so the drawing changes instead of being replaced
const learn = (q, i) => {
  const step = q.learn[i];
  const [kind, start] = step.fig;
  if (figure?.kind === kind && figure.q === q) figure.set(start);
  else figure = Object.assign(diagram(kind, start), { q });
  return el("div", "learn", [figure.root, el("div", "learn-text", [title(step.title), ...step.body.map((p) => el("p", "", p)), html("div", "maths", step.tex.map(block).join(""))])]);
};

const recall = (q, i) => {
  const id = q.recall[i];
  const f = FORMULAS[id];
  const count = blanks(f.tex);
  const open = new Set();
  const box = el("div", "recall", []);
  const paint = (focus) => {
    const all = open.size === count;
    const formula = html("div", "cloze", cloze(f.tex, open));
    formula.querySelector(".katex-html")?.removeAttribute("aria-hidden");
    formula.querySelectorAll(".katex-mathml").forEach((m) => { if (!all) m.remove(); });
    formula.querySelectorAll("[data-blank]").forEach((b, k) => {
      b.tabIndex = 0;
      b.setAttribute("role", "button");
      b.setAttribute("aria-label", `Blank ${k + 1}, show it`);
      const show = () => { open.add(Number(b.dataset.blank)); paint(true); };
      b.addEventListener("click", show);
      b.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); show(); } });
    });
    const reveal = () => { for (let k = 0; k < count; k += 1) if (!open.has(k)) { open.add(k); break; } paint(true); };
    const grade = (value) => { put("cards", id, value); const to = beside(1); if (to) go(to); };
    onSpace = all ? null : reveal;
    onGrade = all ? grade : null;
    const was = get("cards", id);
    box.replaceChildren(title(f.name), el("p", "soft", was === "again" ? "You missed this one last time. Say each blank before you open it." : was === "knew" ? "You knew this last time. Check that you still do." : "Say each blank before you open it."), formula,
      el("p", "say", all ? f.say : ""),
      all ? el("div", "row", [btn("Not yet", () => grade("again"), "miss"), btn("I knew it", () => grade("knew"), "main")])
        : el("div", "row", [btn(open.size ? "Next blank" : "Show a blank", reveal, "main"), btn("Show all", () => { for (let k = 0; k < count; k += 1) open.add(k); paint(true); }, "quiet")]));
    if (focus) box.querySelector(".row .btn.main").focus({ preventScroll: true });
  };
  paint(false);
  return box;
};

const points = (q, p, key) => {
  const list = el("ol", "points");
  const row = el("div", "row");
  let shown = 0;
  const items = p.points.map((s) => {
    const tick = Object.assign(document.createElement("input"), { type: "checkbox" });
    const li = el("li", "", [el("label", "", [tick, el("span", "", s)])]);
    li.hidden = true;
    list.append(li);
    return { li, tick };
  });
  const note = el("p", "soft");
  note.setAttribute("aria-live", "polite");
  const more = () => {
    items[shown].li.hidden = false;
    items[shown].tick.focus({ preventScroll: true });
    shown += 1;
    paint();
  };
  const paint = () => {
    const all = shown === items.length;
    note.textContent = shown ? `${shown} of ${items.length} open. Tick a point if it was in your answer.` : `${items.length} points to compare with.`;
    onSpace = all ? null : more;
    row.replaceChildren(all ? btn("Save my result", () => {
      const had = items.filter((x) => x.tick.checked).length;
      const full = had === items.length;
      put("parts", key, full ? "solved" : "shown");
      note.textContent = full ? "All points were there. This part is done." : `${had} of ${items.length}. Add the ones you missed to your page, then write the answer again without looking.`;
    }, "main") : btn(shown ? "Next point" : "Show the first point", more, "main"));
  };
  paint();
  return [el("p", "ask", p.ask), list, note, row, drawing(p.fig, "Show the curves")];
};

const numbers = (q, p, key) => {
  const feedback = el("div", "feedback");
  feedback.setAttribute("role", "status");
  const row = el("div", "row");
  const answer = el("div", "steps");
  let misses = 0;
  const say = (kind, lines) => { feedback.className = `feedback is-${kind}`; feedback.replaceChildren(...lines.map((l) => el("p", "", l))); };

  const picks = (p.intervals || []).map((right, k) => {
    const select = html("select", "", `<option value="">Who conducts?</option>${["Q1Q2", "Q3Q4", "D1D2", "D3D4"].map((v) => `<option value="${v}">${v.replace(/(\d)([QD])/, "$1, $2")}</option>`).join("")}`);
    select.setAttribute("aria-label", `Interval ${k + 1}`);
    return { right, select, root: el("label", "field is-pick", [html("span", "field-name", `Interval ${k + 1}`), select]) };
  });
  const fields = p.fields.map((f) => {
    const input = Object.assign(document.createElement("input"), { type: "text", autocomplete: "off", spellcheck: false, maxLength: 24, placeholder: "value" });
    input.setAttribute("aria-label", `Value of ${f.tex.replace(/\\mathrm|[\\{}]/g, "")}`);
    const unit = html("select", "", `<option value="">unit</option>${Object.keys(UNITS[f.dim]).map((u) => `<option>${u}</option>`).join("")}`);
    unit.setAttribute("aria-label", "Unit");
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); check(); } });
    const root = el("div", "field", [html("span", "field-name", inline(`${f.tex} =`)), input, unit]);
    return { f, input, unit, root };
  });
  const mark = (node, ok) => { node.classList.toggle("is-good", ok); node.classList.toggle("is-bad", !ok); };
  const finish = (solved) => {
    if (solved || get("parts", key) !== "solved") put("parts", key, solved ? "solved" : "shown");
    [...fields.flatMap((x) => [x.input, x.unit]), ...picks.map((x) => x.select)].forEach((n) => { n.disabled = true; });
    answer.replaceChildren(el("h4", "", "Worked steps"), html("div", "maths", p.steps.map(block).join("")), ...(p.after || []).map((s) => el("p", "", s)));
    onSpace = null;
    const to = beside(1);
    row.replaceChildren(...(to ? [btn("Next part", () => go(to), "main")] : []), btn("Do it again", () => go(here), "quiet"));
    row.firstChild.focus({ preventScroll: true });
  };
  const check = () => {
    const got = fields.map((x) => ({ x, ...judge(x.f, x.input.value, x.unit.value) }));
    const chosen = picks.map((x) => ({ x, ok: x.select.value === x.right, empty: !x.select.value }));
    got.forEach((g) => { g.x.root.classList.remove("is-good", "is-bad"); if (!g.empty) mark(g.x.root, g.ok); });
    chosen.forEach((g) => { g.x.root.classList.remove("is-good", "is-bad"); if (!g.empty) mark(g.x.root, g.ok); });
    if (got.every((g) => g.ok) && chosen.every((g) => g.ok)) { say("good", [misses ? "Correct now. Compare your working with the steps." : "Correct. Compare your working with the steps."]); finish(true); return; }
    const lines = [];
    const wrong = chosen.findIndex((g) => !g.ok);
    if (wrong >= 0) lines.push(chosen[wrong].empty ? "Choose a pair for every interval." : `Interval ${wrong + 1} is not ${pairName(chosen[wrong].x.select.value)}. ${"The voltage tells you the numbers: $+V_s$ means 1 and 2. The current tells you the letter: same sign means $Q$, opposite sign means $D$."}`);
    for (const g of got.filter((x) => !x.ok)) lines.push(fields.length > 1 ? `$${g.x.f.tex}$: ${g.say}` : g.say);
    const only = [...got, ...chosen].filter((g) => !g.ok).every((g) => g.empty);
    say(only ? "note" : "bad", lines);
    if (!only) { misses += 1; if (!steps.isConnected) row.append(steps); }
    (chosen.find((g) => !g.ok)?.x.select || got.find((g) => !g.ok).x.input).focus();
  };
  const steps = btn("Show the steps", () => {
    say("note", ["Read each line, then do it again without looking. It counts once you solve it yourself."]);
    fields.forEach((x) => { const [unit, size] = Object.entries(UNITS[x.f.dim]).find(([, s]) => Math.abs(x.f.answer) / s >= 1) || Object.entries(UNITS[x.f.dim])[0]; x.input.value = num(x.f.answer / size, 4); x.unit.value = unit; mark(x.root, true); });
    picks.forEach((x) => { x.select.value = x.right; mark(x.root, true); });
    finish(false);
  }, "quiet");
  const formula = p.uses ? el("details", "hint", [el("summary", "", "Show the formula"), html("div", "maths", block(p.uses))]) : null;
  row.append(btn("Check", check, "main"));
  if (get("parts", key)) row.append(steps);
  const open = p.intervals ? diagram(...p.fig).root : null;
  return [p.ask ? el("p", "ask", p.ask) : null, open, p.convert ? callout("units", "Units first", [html("div", "convert", p.convert.map((c) => `<span>${inline(c)}</span>`).join(""))]) : null,
    picks.length ? el("div", "fields is-picks", picks.map((x) => x.root)) : null, el("div", "fields", fields.map((x) => x.root)), formula, row, feedback, answer, open ? null : drawing(p.fig)];
};

const verify = (q, i) => {
  const p = q.verify[i];
  const key = `${q.id}/${p.id}`;
  const was = { solved: ["ready", "Done"], shown: ["shaky", "Try again without the answer"] }[get("parts", key)];
  return el("div", "verify", [el("div", "verify-head", [el("span", "part-label", p.label), title(p.title), was ? el("span", `badge is-${was[0]}`, was[1]) : null]), ...(p.points ? points : numbers)(q, p, key)]);
};

/* ------------------------------------------------------------- question */

const draw = () => {
  const { q, layer, i } = here;
  drawn = false;
  onSpace = null;
  onGrade = null;
  setLast(address(here));
  const body = { learn, recall, verify }[layer](q, i);
  const layers = el("nav", "layers", Object.entries(LAYERS).map(([id, name]) => {
    const done = q[id].filter((_, k) => state(q, id, k) === "ok").length;
    const b = html("button", "", `${name} <span>${done}/${q[id].length}</span>`);
    b.type = "button";
    if (id === layer) b.setAttribute("aria-current", "true");
    b.addEventListener("click", () => go({ q, layer: id, i: 0 }));
    return b;
  }));
  layers.setAttribute("aria-label", "Learn, recall, verify");
  const pips = el("div", "pips", q[layer].map((_, k) => {
    const b = html("button", `pip is-${state(q, layer, k) || "new"}`, layer === "verify" ? text(q.verify[k].label) : String(k + 1));
    b.type = "button";
    b.setAttribute("aria-label", `${LAYERS[layer]} part ${k + 1} of ${q[layer].length}${{ ok: ", done", miss: ", missed", "": "" }[state(q, layer, k)]}`);
    if (k === i) b.setAttribute("aria-current", "true");
    b.addEventListener("click", () => go({ q, layer, i: k }));
    return b;
  }));
  const [back, on] = [beside(-1), beside(1)];
  const after = QUESTIONS[QUESTIONS.indexOf(q) + 1];
  const foot = el("div", "part-foot", [
    back ? btn(back.layer === layer ? "← Back" : `← ${LAYERS[back.layer]}`, () => go(back), "") : el("span"),
    on ? btn(on.layer === layer ? "Next →" : `${LAYERS[on.layer]} →`, () => go(on), "") : after ? btn("Next question →", () => go({ q: after, layer: "learn", i: 0 }), "") : btn("Open the recall deck", () => openDeck(), ""),
  ]);
  panel.replaceChildren(
    el("header", "q-head", [
      el("p", "q-code", [html("b", "", text(q.code)), q.marks ? html("span", "", q.marks) : null]), el("h2", "", q.title),
      q.given ? html("ul", "given", q.given.map((g) => `<li>${inline(g)}</li>`).join("")) : null,
      el("details", "sheet", [el("summary", "", "The question on the sheet"), el("p", "", q.sheet)]),
      ...(q.quirks ? [callout("quirk", "Watch the sheet", q.quirks)] : []),
    ]),
    layers, pips, el("div", "part", [body]), foot, el("p", "keys", "**←** **→** move between parts, **Space** opens the next blank or point"));
  pips.querySelector("[aria-current]")?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  drawn = true;
  drawRail();
  drawBar();
};

addEventListener("progress", () => {
  if (!drawn) return;
  drawBar();
  drawRail();
  panel.querySelectorAll(".pip").forEach((b, k) => { b.className = `pip is-${state(here.q, here.layer, k) || "new"}`; });
  const count = panel.querySelector(".layers [aria-current] span");
  if (count) count.textContent = `${here.q[here.layer].filter((_, k) => state(here.q, here.layer, k) === "ok").length}/${here.q[here.layer].length}`;
});
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.defaultPrevented || $("deck").open) return;
  if (e.target.closest("input:not([type=checkbox]), select, textarea")) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); move(e.key === "ArrowRight" ? 1 : -1); return; }
  if ((e.key === "1" || e.key === "2") && onGrade) { onGrade(e.key === "1" ? "again" : "knew"); return; }
  if (e.key === " " && onSpace && !e.target.closest("button, a, summary, input, [role=button]")) { e.preventDefault(); if (!e.repeat) onSpace(); }
});
const follow = () => { const to = read(location.hash); if (to) { here = to; draw(); } };
addEventListener("popstate", follow);

const greeting = $("st-hello");
if (last()) greeting.textContent = "Welcome back, Peter.";
$("st-size").textContent = String(deckSize);
here = read(location.hash) || read(last()) || here;
const first = !last();
draw();
if (first) setLast("");
drawBar();
