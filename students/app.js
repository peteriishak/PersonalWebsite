// Peter's exam practice for EEC 222: four questions, two modes.
//   #buck/explain/3   explanation mode, one step at a time beside the drawing
//   #buck/full        full answer mode: write the whole answer on one page, then check it or see the model answer

import { UNITS, judge } from "./check.js";
import { diagram, pairName, sketch } from "./diagrams.js";
import { block, inline, text } from "./maths.js";
import { clear, draft, isDone, last, setDone, setLast, write } from "./progress.js";
import { QUESTIONS, boxes, lessons } from "./questions.js";
import { btn, el, html } from "./ui.js";

const $ = (id) => document.getElementById(id);
const [tabs, sheet, bar, body] = ["st-tabs", "st-sheet", "st-bar", "st-body"].map($);
const read = (hash) => {
  const [id, mode, i] = hash.replace(/^#/, "").split("/");
  const q = QUESTIONS.find((x) => x.id === id);
  if (!q) return null;
  return { q, mode: mode === "full" ? "full" : "explain", i: Math.min(Math.max(Number.parseInt(i, 10) - 1 || 0, 0), lessons(q).length - 1) };
};
const address = ({ q, mode, i }) => `#${q.id}/${mode}${mode === "explain" ? `/${i + 1}` : ""}`;
let here = read(location.hash) || read(last()) || { q: QUESTIONS[0], mode: "explain", i: 0 };

/* ---------------------------------------------------------- the frame */

const drawTabs = () => {
  tabs.replaceChildren(...QUESTIONS.map((q) => {
    const done = q.parts.filter((p) => isDone(q.id, p.id)).length;
    const b = html("button", "tab", `<b>${q.name}</b><span>${q.marks} marks</span><span class="tab-done">${done === q.parts.length ? "All parts right" : `${done} of ${q.parts.length} parts right`}</span>`);
    b.type = "button";
    if (q === here.q) b.setAttribute("aria-current", "true");
    b.addEventListener("click", () => go({ q, mode: here.mode, i: 0 }));
    return b;
  }));
  const all = QUESTIONS.flatMap((q) => q.parts.map((p) => isDone(q.id, p.id)));
  const done = all.filter(Boolean).length;
  const meter = $("st-meter");
  meter.setAttribute("aria-valuemax", all.length);
  meter.setAttribute("aria-valuenow", done);
  meter.firstElementChild.style.width = `${(100 * done) / all.length}%`;
  $("st-count").textContent = `${done} of ${all.length} right`;
};
const drawSheet = () => {
  const { q } = here;
  sheet.replaceChildren(el("div", "sheet-head", [el("h2", "", q.name), el("p", "", `(${q.marks} Marks)`)]), el("p", "sheet-text", q.sheet.text),
    q.sheet.items.length ? el("ol", "sheet-items", q.sheet.items.map((s) => el("li", "", s))) : "", el("p", "heed", q.heed));
};
const drawBar = () => {
  for (const b of bar.querySelectorAll("[data-mode]")) b.setAttribute("aria-pressed", String(b.dataset.mode === here.mode));
};
const go = (to) => {
  const other = to.q !== here.q || to.mode !== here.mode;
  const paper = to.q !== here.q;
  here = to;
  history[other ? "pushState" : "replaceState"](null, "", address(to));
  draw();
  const edge = bar.getBoundingClientRect().bottom + 16;
  const y = (paper ? tabs : body).getBoundingClientRect().top;
  if (paper || y < edge || y > innerHeight * 0.7) scrollTo({ top: scrollY + y - (paper ? 90 : edge), behavior: "instant" });
  if (!paper) body.querySelector(".step-title")?.focus({ preventScroll: true });
};

/* --------------------------------------------------- explanation mode */

let live = null; // the drawing stays while the steps change, so Peter sees it switch
const explain = () => {
  const { q, i } = here;
  const steps = lessons(q);
  const s = steps[i];
  if (live?.q !== q) live = { q, fig: diagram(q.fig, s.state, { caption: q.figure }) };
  else live.fig.set(s.state);
  const pips = el("nav", "pips", steps.map((x, k) => {
    const b = btn(x.label, () => go({ ...here, i: k }), "pip");
    if (k === i) b.setAttribute("aria-current", "step");
    return b;
  }));
  pips.setAttribute("aria-label", "Steps");
  const title = el("h3", "step-title", s.title);
  title.tabIndex = -1;
  const on = steps[i + 1];
  return el("div", "explain", [live.fig.root, el("div", "step", [
    pips, title, ...s.why.map((p) => el("p", "", p)), html("div", "maths", s.steps.map(block).join("")), ...(s.after || []).map((p) => el("p", "aside", p)),
    el("div", "row step-foot", [i ? btn("← Back", () => go({ ...here, i: i - 1 })) : null, on ? btn("Next →", () => go({ ...here, i: i + 1 }), "main") : btn("Write the full answer", () => go({ ...here, mode: "full", i: 0 }), "main")]),
    el("p", "keys", "Press **←** and **→** to move between steps."),
  ])]);
};

/* --------------------------------------------------- full answer mode */

const grow = (area) => { area.style.height = "auto"; area.style.height = `${area.scrollHeight + 2}px`; };
const wrote = (q, key, label) => {
  const area = document.createElement("textarea");
  area.rows = 3;
  area.spellcheck = false;
  area.value = draft(q.id)[key] || "";
  area.setAttribute("aria-label", label);
  area.addEventListener("input", () => { write(q.id, key, area.value); grow(area); });
  requestAnimationFrame(() => area.value && grow(area));
  return area;
};

const answerPart = (q, p) => {
  const saved = draft(q.id);
  const says = el("div", "says");
  const model = el("div", "model");
  model.hidden = true;
  const root = el("section", "answer", [el("h3", "", [html("span", "answer-no", p.label), el("span", "", p.title)]), p.ask ? el("p", "soft", p.ask) : null]);
  root.setAttribute("aria-label", `Part ${p.label}`);
  const area = p.curves || p.intervals ? null : wrote(q, `${p.id}:text`, p.points ? `Your answer to part ${p.label}` : `Your working for part ${p.label}`);
  if (area) { area.placeholder = p.points ? "Write it as you would in the exam" : "Working: formula, numbers, result"; root.append(area); }

  const fields = boxes(p).map((f, k) => {
    const [a, b] = [`${p.id}:${k}`, `${p.id}:${k}:unit`];
    const input = Object.assign(document.createElement("input"), { type: "text", autocomplete: "off", spellcheck: false, maxLength: 24, value: saved[a] || "" });
    input.setAttribute("aria-label", f.tex.replace(/\\(mathrm|text|Delta)/g, (_, w) => (w === "Delta" ? "Delta " : "")).replace(/[\\{}_]/g, ""));
    input.addEventListener("input", () => { write(q.id, a, input.value); root2.classList.remove("is-good", "is-bad"); });
    let unit = null;
    if (!f.unit) {
      unit = html("select", "", `<option value="">unit</option>${Object.keys(UNITS[f.dim]).map((u) => `<option>${u}</option>`).join("")}`);
      unit.value = saved[b] || "";
      unit.setAttribute("aria-label", "Unit");
      unit.addEventListener("change", () => { write(q.id, b, unit.value); root2.classList.remove("is-good", "is-bad"); });
    }
    const root2 = el("span", `field${f.unit ? " is-inline" : ""}`, [f.unit ? (f.pre ? html("span", "", inline(f.pre)) : null) : html("span", "field-name", inline(`${f.tex} =`)), input, unit, f.post ? html("span", "", inline(f.post)) : null]);
    return { f, input, unit, root: root2 };
  });
  if (p.rows) { let k = 0; root.append(el("div", "series", p.rows.map((row) => el("div", "", row.map(() => fields[k++].root))))); } else if (fields.length) root.append(el("div", "fields", fields.map((x) => x.root)));

  const curves = p.curves && sketch(p.curves, saved[`${p.id}:curves`], (levels) => write(q.id, `${p.id}:curves`, levels));
  if (curves) root.append(curves.root);
  if (p.intervals) root.append(diagram(q.fig, { quiz: true }, { show: "waves", plain: true }).root);
  const picks = (p.intervals || []).map((right, k) => {
    const key = `${p.id}:pick${k}`;
    const select = html("select", "", `<option value="">Who conducts?</option>${["Q1Q2", "Q3Q4", "D1D2", "D3D4"].map((v) => `<option value="${v}">${v.replace(/(\d)([QD])/, "$1, $2")}</option>`).join("")}`);
    select.value = saved[key] || "";
    const node = el("label", "field", [el("span", "", `Interval ${k + 1}`), select]);
    select.addEventListener("change", () => { write(q.id, key, select.value); node.classList.remove("is-good", "is-bad"); });
    return { right, select, root: node };
  });
  if (picks.length) root.append(el("div", "fields is-picks", picks.map((x) => x.root)));
  root.append(says, model);

  const mark = (node, ok) => { node.classList.toggle("is-good", ok); node.classList.toggle("is-bad", !ok); };
  const settle = (ok, lines) => {
    says.className = `says is-${ok ? "good" : lines.empty ? "empty" : "bad"}`;
    says.replaceChildren(...lines.map((l) => (typeof l === "string" ? el("p", "", l) : l)));
    if (ok) setDone(q.id, p.id);
    return ok;
  };
  const check = () => {
    if (p.points) {
      if (!area.value.trim()) return settle(false, Object.assign(["Nothing written yet."], { empty: true }));
      const ticks = p.points.map(([s, find]) => { const t = Object.assign(document.createElement("input"), { type: "checkbox", checked: find.test(area.value) }); return { t, node: el("li", "", [el("label", "", [t, el("span", "", s)])]) }; });
      const line = el("p");
      const count = () => {
        const n = ticks.filter((x) => x.t.checked).length;
        const ok = n === ticks.length;
        line.textContent = `${n} of ${ticks.length} points. The ticks only come from key words in your text, so correct them yourself.`;
        says.className = `says is-${ok ? "good" : "bad"}`;
        if (ok) { setDone(q.id, p.id); drawTabs(); }
        return ok;
      };
      ticks.forEach((x) => x.t.addEventListener("change", () => { count(); total(); }));
      says.replaceChildren(line, el("ul", "ticks", ticks.map((x) => x.node)));
      p.isRight = () => ticks.every((x) => x.t.checked);
      return count();
    }
    if (curves) {
      if (curves.empty()) return settle(false, Object.assign(["Nothing drawn yet."], { empty: true }));
      const ok = curves.check();
      const wrong = p.curves.filter((_, k) => !ok[k]).map((c) => `$${c.tex}$`);
      return settle(!wrong.length, [wrong.length ? `Look again at ${wrong.join(", ")}. $Q_1$ and $Q_2$ are on in the first half-cycle, and $v_{ab} = v_{a0} - v_{b0}$.` : "All four curves are right."]);
    }
    if (picks.length) {
      if (picks.every((x) => !x.select.value)) return settle(false, Object.assign(["Nothing chosen yet."], { empty: true }));
      picks.forEach((x) => mark(x.root, x.select.value === x.right));
      const wrong = picks.findIndex((x) => x.select.value !== x.right);
      return settle(wrong < 0, [wrong < 0 ? "All four intervals are right." : `Interval ${wrong + 1} ${picks[wrong].select.value ? `is not ${pairName(picks[wrong].select.value)}` : "is still open"}. $+V_s$ means numbers 1 and 2. Same sign as the current means $Q$, opposite sign means $D$.`]);
    }
    if (fields.every((x) => !x.input.value.trim())) return settle(false, Object.assign(["Nothing written yet."], { empty: true }));
    const got = fields.map((x) => ({ x, ...judge(x.f, x.input.value, x.f.unit || x.unit.value) }));
    got.forEach((g) => mark(g.x.root, g.ok));
    const wrong = got.filter((g) => !g.ok);
    return settle(!wrong.length, wrong.length ? wrong.map((g) => (fields.length > 1 ? `$${g.x.f.tex}$: ${g.say}` : g.say)) : ["Right."]);
  };
  const reveal = (open) => {
    if (open && !model.childElementCount) {
      model.append(...(p.model || []).map((s) => el("p", "", s)), ...(p.steps.length ? [html("div", "maths", p.steps.map(block).join(""))] : []));
      if (p.curves || p.curveModel) model.append(diagram(q.fig, {}, { show: "waves", plain: true }).root);
      if (p.curveModel) model.append(el("p", "", "$Q_1, Q_2$, then $D_1, D_2$, then $Q_3, Q_4$, then $D_3, D_4$."));
    }
    model.hidden = !open;
  };
  return { p, root, check, reveal, right: () => (p.isRight ? p.isRight() : isGood(says)) };
};
const isGood = (says) => says.classList.contains("is-good");
let total = () => {};

const full = () => {
  const { q } = here;
  q.parts.forEach((p) => { delete p.isRight; });
  const parts = q.parts.map((p) => answerPart(q, p));
  const result = el("p", "result");
  result.setAttribute("role", "status");
  let shown = false;
  total = () => { result.textContent = `${parts.filter((x) => x.right()).length} of ${parts.length} parts right`; };
  const checkAll = btn("Check answer", () => {
    parts.forEach((x) => x.check());
    total();
    drawTabs();
    const first = parts.find((x) => !x.right());
    (first || parts[0]).root.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, "main");
  const showAll = btn("Show full answer", () => {
    shown = !shown;
    parts.forEach((x) => x.reveal(shown));
    paper.classList.toggle("is-shown", shown);
    showAll.textContent = shown ? "Hide full answer" : "Show full answer";
    if (shown) paper.scrollIntoView({ block: "start", behavior: "instant" });
  });
  let sure = false;
  const wipe = btn("Clear my page", () => {
    if (!sure) { sure = true; wipe.textContent = "Press again to clear"; setTimeout(() => { sure = false; wipe.textContent = "Clear my page"; }, 4000); return; }
    clear(q.id);
    draw();
  }, "quiet");
  const paper = el("div", "paper", [diagram(q.fig, {}, { show: "circuit", plain: true, caption: q.figure }).root, ...parts.map((x) => x.root), el("div", "paper-end", [wipe, el("p", "soft", "Your page is saved in this browser as you write.")])]);
  return el("div", "full", [paper, el("div", "paper-bar", [checkAll, showAll, result])]);
};

/* ---------------------------------------------------------------- go */

const draw = () => {
  setLast(address(here));
  drawTabs();
  drawSheet();
  drawBar();
  body.replaceChildren(here.mode === "full" ? full() : explain());
};
for (const b of bar.querySelectorAll("[data-mode]")) b.addEventListener("click", () => { if (b.dataset.mode !== here.mode) go({ q: here.q, mode: b.dataset.mode, i: 0 }); });
document.addEventListener("keydown", (e) => {
  if (here.mode !== "explain" || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.target.closest("input, select, textarea")) return;
  const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!by) return;
  e.preventDefault();
  if (lessons(here.q)[here.i + by]) go({ ...here, i: here.i + by });
});
addEventListener("popstate", () => { const to = read(location.hash); if (to) { here = to; draw(); } });
draw();
