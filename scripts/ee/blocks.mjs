// The pieces that every lesson page is made of, on /ee/ and on /antenna/: maths, figures, solved problems and questions.

import fs from "node:fs";
import { renderTex, richText } from "../../assets/ee/lib/format.js";

const lib = { exports: {} };
export const KATEX = "/assets/vendor/katex-0.19.3/katex.min";
new Function("module", "exports", fs.readFileSync(new URL(`../..${KATEX}.js`, import.meta.url), "utf8"))(lib, lib.exports);
// A number keeps its unit on the same line.
export const rich = (s) => richText(lib.exports, s.replace(/(\d) (?=(?:[mkM\u00b5]?[VAWJCs\u03a9]|kWh|[kMG]?Hz|k?m|cm|dB)(?![a-z]))/g, "$1\u00a0"));
export const tex = (s, block) => renderTex(lib.exports, s, block);

export const blocks = (esc) => {
  const fig = (name, title, goals = []) => `<figure class="fig" data-fig="${name}" aria-label="${esc(title)}"><div class="fig-stage"><noscript><p>This figure needs JavaScript turned on.</p></noscript></div>${goals.length ? `<div class="goals"><h3>Try it</h3><ul>${goals.map((g) => `<li><span class="goal-mark" aria-hidden="true"></span><span>${rich(g)}</span><span class="goal-state" aria-live="polite"></span></li>`).join("")}</ul></div>` : ""}</figure>`;
  const question = (q, i) => {
    const id = `q${i + 1}`;
    const body = q.options
      ? `<div class="options">${q.options.map(([t], n) => `<label><input type="radio" name="${id}" value="${n}"><span>${esc(t)}</span></label>`).join("")}</div>`
      : `<div class="number"><input type="text" inputmode="decimal" autocomplete="off" aria-label="Your answer${q.unit ? ` in ${q.unit}` : ""}"><span>${q.unit}</span></div>`;
    const says = q.options
      ? q.options.map(([, why], n) => `<p class="q-say" data-when="${n}" hidden>${esc(why)}</p>`).join("")
      : `<p class="q-say" data-when="right" hidden>Right. ${rich(q.why)}</p>${q.slips.map(([v, why]) => `<p class="q-say" data-when="${v}" hidden>${rich(why)}</p>`).join("")}<p class="q-say" data-when="wrong" hidden>Not yet. Look at the unit and the sign, then try again.</p><p class="q-say" data-when="empty" hidden>Type a number first.</p>`;
    return `<li><form class="q" novalidate data-right="${q.options ? q.right : q.answer}"${q.options ? "" : " data-number"}><p class="q-ask">${rich(q.ask)}</p>${body}<button class="btn-second" type="submit">Check</button><div aria-live="polite">${says}</div></form></li>`;
  };
  const steps = (title, marks) => `<nav class="steps" aria-label="In this lesson"><div class="wrap"><span class="steps-now">${esc(title)}</span><ol>${marks.map(([id, n, t]) => `<li><a href="#${id}" title="${esc(t)}">${n}</a></li>`).join("")}</ol></div></nav>`;
  const solve = (p, { id = "solve", kind = "Solved problem", figure = "problem" } = {}) => `<section class="wrap part solve" id="${id}"><div class="part-text"><p class="part-kind">${esc(kind)}</p><h2>${esc(p.title)}</h2><p>${rich(p.ask)}</p>
        <ol class="solution">${p.steps.map(([t, m]) => `<li><p>${rich(t)}</p><div class="eq">${tex(m, true)}</div></li>`).join("")}</ol><div class="solve-foot" hidden><button class="btn-primary" type="button" data-next>Show the first step</button><button class="press" type="button" data-again hidden>Start over</button></div></div>${fig(figure, p.title)}</section>`;
  const keep = (sums) => `<section class="wrap keep"><h2>Keep these</h2><ul>${sums.map(([m, t]) => `<li><div class="eq">${tex(m, true)}</div><p>${esc(t)}</p></li>`).join("")}</ul></section>`;
  return { fig, question, steps, solve, keep };
};
