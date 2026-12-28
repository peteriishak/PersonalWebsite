// Writes every page under /antenna/. The text is in lessons.mjs and sheet.mjs, the interactive parts are in assets/antenna/.

import { KATEX, blocks, rich, tex } from "../ee/blocks.mjs";
import { LESSONS, lessonUrl } from "./lessons.mjs";
import { SHEET } from "./sheet.mjs";

const solveId = (i) => (i ? `solve-${i + 1}` : "solve");

export const antennaPages = ({ page, esc, crumbs, person }) => {
  const out = [];
  const { fig, question, steps, solve, keep } = blocks(esc);
  const module = (f) => `  <script type="module" src="/assets/${f}"></script>\n`;
  const nav = (here) => `    <nav class="ee-nav wrap" aria-label="Antennas">
      ${[["Lessons", "/antenna/"], ["Sheet 3", "/antenna/sheet-3/"], ["Formulas", "/antenna/formulas/"]].map(([n, u]) => `<a href="${u}"${u === here ? ' aria-current="page"' : ""}>${n}</a>`).join("")}
    </nav>`;
  // Study pages for one course. Open to anyone with the address, but not linked from the site or listed in search.
  const add = (url, { title, description, main, scripts = "", trail = [] }) => out.push([`${url.slice(1)}index.html`, page({
    url, active: "", title, description, og: "home.png", ogAlt: "Peter Ishak", robots: "noindex, nofollow",
    styles: `  <link rel="stylesheet" href="${KATEX}.css">\n  <link rel="stylesheet" href="/assets/ee/ee.css">\n  <link rel="stylesheet" href="/assets/antenna/antenna.css">\n`,
    scripts: `  <script src="${KATEX}.js" defer></script>\n${scripts}`,
    ld: { "@context": "https://schema.org", "@type": "LearningResource", name: title, url: `https://peterishak.dev${url}`, description, author: person, isAccessibleForFree: true, breadcrumb: crumbs(["Antennas", "/antenna/"], ...trail) },
    main: `  <main id="main" class="surface-cream ee an">\n${main}\n  </main>`,
  })]);
  const exam = (s) => `<div class="exam"><h3>For the exam</h3><p>${rich(s)}</p></div>`;
  const note = (s) => `<div class="careful"><h3>Careful with the slide</h3><p>${rich(s)}</p></div>`;
  const groups = [...new Set(LESSONS.map((l) => l.group))];

  /* ------------------------------------------------------------ overview */

  const slips = LESSONS.flatMap((l) => [...l.parts.map((p, i) => [p.note, `${lessonUrl(l)}#part-${i + 1}`, p.title]), ...l.problems.map((p, i) => [p.note, `${lessonUrl(l)}#${solveId(i)}`, p.title])]).filter(([n]) => n);
  add("/antenna/", {
    title: "Antennas, Explained with Live Figures",
    description: "Antenna fundamentals and types of antennas in ten short interactive lessons, with solved problems, the MCQ sheet and all formulas.",
    scripts: module("antenna/figs/overview.js") + module("ee/ee.js"),
    main: `${nav("/antenna/")}
    <section class="wrap ee-hero">
      <div class="ee-hero-text">
        <h1 class="display">Antennas, one figure at a time.</h1>
        <p class="page-lede">Lectures 5 to 8 and Sheet 3 in ${LESSONS.length} short lessons. Move something, see what changes, then read why.</p>
        <div class="hero-actions"><a class="btn-primary" href="${lessonUrl(LESSONS[0])}" data-continue>Start with lesson 1</a><a class="btn-second" href="/antenna/sheet-3/">Practise Sheet 3</a></div>
      </div>
      ${fig("hero", "A row of small antennas making a beam", ["Make the antenna wide. What happens to the beam?", "Point the beam somewhere else, without moving any metal."])}
    </section>
    <section class="wrap ee-block" aria-labelledby="h-lessons">
      <div class="ee-head"><h2 id="h-lessons">Lessons</h2><p>Go in order the first time. Each one takes 10 to 15 minutes, and ends with the examples from the lecture and three questions.</p></div>
      <div class="an-groups">
${groups.map((g) => `        <div class="an-group"><h3>${esc(g)}</h3><ol class="an-lessons" start="${LESSONS.findIndex((l) => l.group === g) + 1}">${LESSONS.map((l, i) => [l, i]).filter(([l]) => l.group === g).map(([l, i]) => `<li data-lesson-row="${l.slug}"><a href="${lessonUrl(l)}"><span class="l-n">${i + 1}</span><span><span class="l-t">${esc(l.title)}</span><span class="an-lede">${esc(l.lede)}</span></span><span class="l-s">${l.minutes} min</span></a></li>`).join("")}</ol></div>`).join("\n")}
      </div>
    </section>
    <section class="wrap ee-block" aria-labelledby="h-colours">
      <div class="ee-head"><h2 id="h-colours">What the colours mean</h2><p>They're the same in every figure and every formula.</p></div>
      <ul class="an-key"><li class="tone-v"><b>Clay</b><span>Electric field and voltage</span></li><li class="tone-i"><b>Blue</b><span>Current and magnetic field</span></li><li class="tone-p"><b>Green</b><span>Power and radiation patterns</span></li><li class="tone-q"><b>Violet</b><span>Wavelength and size</span></li></ul>
    </section>
    <section class="wrap ee-block" aria-labelledby="h-slips">
      <div class="ee-head"><h2 id="h-slips">Careful with these slides</h2><p>Places where a slide has a slip, skips something or is easy to misread. Know both versions before the exam.</p></div>
      <ul class="an-slips">${slips.map(([n, u, t]) => `<li><p>${rich(n)}</p><a href="${u}">${esc(t)}</a></li>`).join("")}</ul>
    </section>`,
  });

  /* ------------------------------------------------------------- lessons */

  LESSONS.forEach((l, k) => {
    const [prev, next] = [LESSONS[k - 1], LESSONS[k + 1]];
    add(lessonUrl(l), {
      title: l.title, trail: [[l.title, lessonUrl(l)]],
      description: `${l.lede} Lesson ${k + 1} of ${LESSONS.length} on antennas, with interactive figures, solved problems and questions.`,
      scripts: module(`antenna/figs/${l.slug}.js`) + module("ee/ee.js") + module("ee/lesson.js"),
      main: `${nav("")}
    <article data-lesson="${l.slug}">
      <header class="wrap ee-top lesson-top">
        <p class="trail"><a href="/antenna/">Antennas</a> <span>/ ${esc(l.group)}</span></p>
        <h1 class="display">${esc(l.title)}</h1>
        <p class="page-lede">${esc(l.lede)}</p>
        <p class="lesson-facts">Lesson ${k + 1} of ${LESSONS.length}. About ${l.minutes} minutes. ${esc(l.from)}.</p>
      </header>
      ${steps(l.title, [...l.parts.map((p, i) => [`part-${i + 1}`, i + 1, p.title]), ["solve", "Solve", l.problems[0].title], ["check", "Check", "Check yourself"]])}
${l.parts.map((p, i) => `      <section class="wrap part" id="part-${i + 1}"><div class="part-text"><h2>${esc(p.title)}</h2>${p.text.map((t) => `<p>${rich(t)}</p>`).join("")}</div><div class="part-side">${fig(p.fig, p.title, p.goals)}${p.exam || p.note ? `<div class="part-notes">${p.exam ? exam(p.exam) : ""}${p.note ? note(p.note) : ""}</div>` : ""}</div></section>`).join("\n")}
${l.problems.map((p, i) => `      ${solve(p, { id: solveId(i), kind: p.made ? "Solved problem, made for this page" : "Solved problem from the lecture", figure: `problem${i ? i + 1 : ""}` })}${p.note ? `<div class="wrap solve-note">${note(p.note)}</div>` : ""}`).join("\n")}
      <section class="wrap check" id="check"><h2>Check yourself</h2><ol class="questions">${l.quiz.map(question).join("")}</ol></section>
      ${keep(l.sums)}
      <nav class="wrap onward" aria-label="Lessons">${prev ? `<a class="btn-second" href="${lessonUrl(prev)}">Back to ${esc(prev.title)}</a>` : ""}${next ? `<a class="btn-primary" href="${lessonUrl(next)}">Next: ${esc(next.title)}</a>` : `<a class="btn-primary" href="/antenna/sheet-3/">Now try Sheet 3</a>`}</nav>
    </article>`,
    });
  });

  /* --------------------------------------------------------------- sheet */

  const where = ([slug, part]) => { const l = LESSONS.find((x) => x.slug === slug); return `<a href="${lessonUrl(l)}#part-${part}">See it: ${esc(l.parts[part - 1].title)}</a>`; };
  add("/antenna/sheet-3/", {
    title: "Antenna Sheet 3, MCQ", trail: [["Sheet 3", "/antenna/sheet-3/"]],
    description: "The multiple choice questions of Sheet 3 on antennas, with the reason behind every answer.",
    scripts: module("antenna/sheet.js"),
    main: `${nav("/antenna/sheet-3/")}
    <header class="wrap ee-top"><h1 class="display">Sheet 3</h1><p class="page-lede">The ${SHEET.length} questions of the sheet. Pick an answer and you'll see right away if it holds, and why.</p><p class="lesson-facts">The numbers are the sheet's own, and the sheet has no question 7.</p></header>
    <div class="steps sheet-bar"><div class="wrap"><span class="sheet-score" aria-live="polite">0 of ${SHEET.length} answered</span><button class="press" type="button" data-reset hidden>Start over</button></div></div>
    <ol class="wrap sheet">
${SHEET.map((q) => `      <li id="q${q.n}"><fieldset class="mcq" data-right="${q.right}"><legend><span class="l-n">${q.n}</span>${esc(q.ask)}</legend><div class="mcq-options">${q.options.map((o, i) => `<button type="button" data-pick="${i}"><b>${"abcd"[i]}</b><span>${esc(o)}</span></button>`).join("")}</div><div class="mcq-why" aria-live="polite"><p hidden><strong></strong> ${esc(q.why)} ${where(q.see)}</p></div></fieldset></li>`).join("\n")}
    </ol>`,
  });

  /* ------------------------------------------------------------ formulas */

  add("/antenna/formulas/", {
    title: "Antenna Formulas", trail: [["Formulas", "/antenna/formulas/"]],
    description: "Every formula of the antenna lessons on one page, with the lecture's own examples as a check.",
    main: `${nav("/antenna/formulas/")}
    <header class="wrap ee-top"><h1 class="display">All formulas</h1><p class="page-lede">Everything to remember, by lesson, with the lecture's own example under it.</p></header>
    <div class="wrap an-formulas">
${LESSONS.map((l, i) => `      <section><h2><a href="${lessonUrl(l)}">${i + 1}. ${esc(l.title)}</a></h2><ul>${l.sums.map(([m, t]) => `<li><div class="eq">${tex(m, true)}</div><p>${esc(t)}</p></li>`).join("")}</ul>${l.problems.map((p, j) => `<details><summary>Example: ${esc(p.title)}</summary><p>${rich(p.ask)}</p>${p.steps.map(([, m]) => `<div class="eq">${tex(m, true)}</div>`).join("")}<p><a href="${lessonUrl(l)}#${solveId(j)}">Step by step</a></p></details>`).join("")}</section>`).join("\n")}
    </div>`,
  });
  return out;
};
