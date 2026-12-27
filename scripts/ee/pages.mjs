// Writes every page under /ee/. The content is in data.mjs and lessons.mjs, the interactive parts are in assets/ee/.

import fs from "node:fs";
import { renderTex, richText } from "../../assets/ee/lib/format.js";
import { ART } from "./art.mjs";
import { BOOKS, COURSES, LESSONS, LEVELS, SUBS, booksOf, leadsTo, lessonsOf, lessonUrl, subById, subsOf, subUrl, usedBy } from "./data.mjs";
import { CONTENT } from "./lessons.mjs";

const lib = { exports: {} };
const KATEX = "/assets/vendor/katex-0.19.3/katex.min";
new Function("module", "exports", fs.readFileSync(new URL(`../..${KATEX}.js`, import.meta.url), "utf8"))(lib, lib.exports);
// A number keeps its unit on the same line.
const rich = (s) => richText(lib.exports, s.replace(/(\d) (?=(?:[mkM\u00b5]?[VAWJCs\u03a9]|kWh)(?![a-z]))/g, "$1\u00a0"));
const tex = (s, block) => renderTex(lib.exports, s, block);

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const courseOf = (slug) => COURSES.find((c) => c.slug === slug);
const READY = LESSONS.filter((l) => l.slug);
const topicCount = (list) => list.reduce((n, s) => n + s.topics.length, 0);
const levelsOf = (list) => { const l = list.map((s) => s.level); const [a, b] = [Math.min(...l), Math.max(...l)]; return a === b ? `Level ${a}` : `Levels ${a} to ${b}`; };

export const eePages = ({ page, esc, crumbs, person, keepVersion }) => {
  const out = [];
  const og = { og: keepVersion("ee/index.html", "ee.png"), ogAlt: "Electronics engineering, a visual roadmap and lessons by Peter Ishak" };
  const styles = `  <link rel="stylesheet" href="${KATEX}.css">\n  <link rel="stylesheet" href="/assets/ee/ee.css">\n`;
  const katex = `  <script src="${KATEX}.js" defer></script>\n`;
  const module = (f) => `  <script type="module" src="/assets/ee/${f}"></script>\n`;

  const nav = (here) => `    <nav class="ee-nav wrap" aria-label="Electronics engineering">
      ${[["Overview", "/ee/"], ["Roadmap", "/ee/roadmap/"], ["Library", "/ee/library/"]].map(([n, u]) => `<a href="${u}"${u === here ? ' aria-current="page"' : ""}>${n}</a>`).join("")}
    </nav>`;
  const add = (url, { title, description, main, scripts = "", ld = {}, trail = [] }) => out.push([`${url.slice(1)}index.html`, page({
    url, active: "", title, description, ...og, styles, scripts,
    ld: { "@context": "https://schema.org", "@type": "CollectionPage", name: title, url: `https://peterishak.dev${url}`, description, author: person, isAccessibleForFree: true, breadcrumb: crumbs(["Electronics engineering", "/ee/"], ...trail), ...ld },
    main: `  <main id="main" class="surface-cream ee">\n${main}\n  </main>`,
  })]);

  const refs = (t) => t.refs.map((r) => `<a href="/ee/library/#${r.book}">${esc(BOOKS[r.book].short)}</a>, ${esc(r.at)}`).join("<br>");
  const topics = (s) => `<ul class="topics">${s.topics.map((t) => `<li><span>${esc(t.title)}</span><span class="topic-at">${refs(t)}</span></li>`).join("")}</ul>`;
  const links = (list) => list.map((s) => `<a class="chip" href="${subUrl(s)}" data-sub="${s.id}">${esc(s.name)}</a>`).join("");
  const ties = (s) => {
    const next = leadsTo(s.id);
    return `<dl class="ties"><div><dt>First</dt><dd>${s.needs.length ? links(s.needs.map((n) => subById.get(n))) : "Nothing. You can start here."}</dd></div>${next.length ? `<div><dt>Then</dt><dd>${links(next)}</dd></div>` : ""}</dl>`;
  };
  const lessonCount = (list) => { const ready = list.filter((l) => l.slug).length; return ready ? `Lessons: ${ready} ready, ${list.length - ready} planned` : "Lessons, planned"; };
  const lessonList = (list) => `<ol class="lessons" start="${list[0].n}">${list.map((l) => l.slug
    ? `<li class="is-ready" data-lesson-row="${l.slug}"><a href="${lessonUrl(l)}"><span class="l-n">${l.n}</span><span class="l-t">${esc(l.title)}</span><span class="l-s">Ready</span></a></li>`
    : `<li><span class="l-n">${l.n}</span><span class="l-t">${esc(l.title)}</span></li>`).join("")}</ol>`;
  const cover = (id, cls = "") => {
    const b = BOOKS[id];
    return b.cover
      ? `<img class="cover ${cls}" src="/assets/ee/covers/${id}.webp" width="${b.cover[0]}" height="${b.cover[1]}" alt="" loading="lazy">`
      : `<span class="cover cover-made ${cls}" aria-hidden="true"><b>${esc(b.title)}</b><i>${esc(b.short)}</i></span>`;
  };

  /* ------------------------------------------------------------ overview */

  const card = (c) => {
    const list = subsOf(c.slug);
    const lessons = c.slug === "circuit-theory";
    return `        <li class="course"><a href="/ee/${c.slug}/"><span class="course-art">${ART[c.slug]}</span><h3>${esc(c.name)}</h3><p>${esc(c.line)}</p><span class="course-facts">${plural(list.length, "subcourse")}, ${plural(topicCount(list), "topic")}<br>${levelsOf(list)}</span>${lessons ? `<span class="course-state is-on">${READY.length} of ${LESSONS.length} lessons ready</span>` : '<span class="course-state">Reading list ready, lessons planned</span>'}</a></li>`;
  };
  add("/ee/", {
    title: "Electronics Engineering: Roadmap and Visual Lessons",
    description: `A roadmap through ${COURSES.length} electronics engineering courses in ${LEVELS.length} levels, with ${Object.keys(BOOKS).length} reference books and interactive circuit theory lessons.`,
    ld: { "@type": "WebPage" },
    scripts: katex + module("figs/ohms-law.js") + module("ee.js"),
    main: `${nav("/ee/")}
    <div class="wrap ee-hero">
      <div class="ee-hero-text">
        <h1 class="display">Electronics engineering you can move.</h1>
        <p class="page-lede">Six courses on one roadmap, taught with circuits and graphs that answer when you touch them. Start by dragging the voltage.</p>
        <div class="hero-actions"><a class="btn-primary" href="${lessonUrl(READY[0])}" data-continue>Start with lesson 1</a><a class="btn-second" href="/ee/roadmap/">See the roadmap</a></div>
      </div>
      <figure class="fig" data-fig="ohm" data-hero aria-label="Ohm's law"><div class="fig-stage"><noscript><p>This circuit needs JavaScript turned on.</p></noscript></div></figure>
    </div>
    <section class="wrap ee-block" id="courses" aria-labelledby="h-courses">
      <div class="ee-head"><h2 id="h-courses">Courses</h2><p>Circuit Theory is the first one with lessons. The other five already have their topics and their reading in order.</p></div>
      <ul class="courses">
${COURSES.map(card).join("\n")}
      </ul>
    </section>
    <section class="wrap ee-block" aria-labelledby="h-levels">
      <div class="ee-head"><h2 id="h-levels">What to study first</h2><p>Everything on a level only needs the levels before it.</p></div>
      <ol class="levels">
${LEVELS.map((l) => `        <li><h3><span>Level ${l.n}</span>${esc(l.name)}</h3><ul>${SUBS.filter((s) => s.level === l.n).map((s) => `<li><a href="${subUrl(s)}">${esc(s.name)}</a></li>`).join("")}</ul></li>`).join("\n")}
      </ol>
      <a class="btn-second" href="/ee/roadmap/">See how they connect</a>
    </section>
    <section class="wrap ee-block" aria-labelledby="h-books">
      <div class="ee-head"><h2 id="h-books">Library</h2><p>${plural(Object.keys(BOOKS).length, "book")} behind the courses, and where each one is used.</p></div>
      <ul class="shelf">${Object.entries(BOOKS).filter(([, b]) => b.cover).map(([id, b]) => `<li><a href="/ee/library/#${id}" aria-label="${esc(b.title)}">${cover(id)}</a></li>`).join("")}</ul>
      <a class="btn-second" href="/ee/library/">Open the library</a>
    </section>`,
  });

  /* ------------------------------------------------------------- roadmap */

  const ROWS = ["mathematics", "signals-and-systems", "circuit-theory", "electromagnetics", "electronics", "software"];
  const map = (() => {
    const [LABEL, COL, W, H, SLOT, HEAD, PAD] = [112, 184, 150, 50, 66, 58, 14];
    const at = new Map();
    const rows = [];
    let y = HEAD;
    for (const c of ROWS) {
      const list = subsOf(c);
      const slots = Math.max(...LEVELS.map((l) => list.filter((s) => s.level === l.n).length));
      const top = y + PAD / 2;
      for (const l of LEVELS) {
        const cell = list.filter((s) => s.level === l.n);
        cell.forEach((s, k) => at.set(s.id, { x: LABEL + (l.n - 1) * COL, y: top + ((slots - cell.length) / 2 + k) * SLOT + (SLOT - H) / 2 }));
      }
      rows.push({ c, y, h: slots * SLOT + PAD });
      y += slots * SLOT + PAD;
    }
    const height = y;
    // Long wires run between the nodes. Look for a height that no node on the way touches.
    const free = (from, to, want) => {
      const blocked = [...at.values()].filter((n) => n.x > from && n.x + W < to).map((n) => [n.y - 5, n.y + H + 5]);
      for (let d = 0; d < height; d += 2) for (const c of [want - d, want + d]) if (c > HEAD && c < height && blocked.every(([a, b]) => c < a || c > b)) return c;
      return want;
    };
    const trunks = new Map();
    const edges = SUBS.flatMap((s) => s.needs.map((n) => [n, s.id]));
    const used = [];
    const wires = edges.map(([a, b]) => {
      const [p, q] = [at.get(a), at.get(b)];
      const lane = `${p.x}`;
      if (!trunks.has(lane)) trunks.set(lane, []);
      const mates = trunks.get(lane);
      if (!mates.includes(a)) mates.push(a);
      const x1 = p.x + W + 7 + (mates.indexOf(a) % 6) * 4;
      const inputs = subById.get(b).needs;
      const y1 = p.y + H / 2;
      const y2 = q.y + H / 2 + (inputs.indexOf(a) - (inputs.length - 1) / 2) * 11;
      let d;
      if (q.x - p.x === COL) d = `M${p.x + W} ${y1}H${x1}V${y2}H${q.x}`;
      else {
        let c = free(p.x, q.x, y2);
        while (used.some((u) => Math.abs(u - c) < 3)) c += 4;
        used.push(c);
        const x2 = q.x - 8 - (inputs.indexOf(a) % 3) * 4;
        d = Math.abs(c - y2) < 3 ? `M${p.x + W} ${y1}H${x1}V${y2}H${q.x}` : `M${p.x + W} ${y1}H${x1}V${c}H${x2}V${y2}H${q.x}`;
      }
      return `<path data-from="${a}" data-to="${b}" d="${d}"/>`;
    });
    const width = LABEL + 5 * COL + W;
    return `<div class="map" style="--mw:${width}px;--mh:${height}px">
        ${rows.map((r) => `<div class="map-row" style="top:${r.y}px;height:${r.h}px"><a href="/ee/${r.c}/">${esc(courseOf(r.c).name)}</a></div>`).join("")}
        ${LEVELS.map((l) => `<div class="map-col" style="left:${LABEL + (l.n - 1) * COL}px;width:${W}px"><b>Level ${l.n}</b>${esc(l.name)}</div>`).join("")}
        <svg class="map-wires" viewBox="0 0 ${width} ${height}" aria-hidden="true">${wires.join("")}</svg>
        ${LEVELS.flatMap((l) => ROWS.flatMap((c) => subsOf(c).filter((s) => s.level === l.n))).map((s) => `<a class="map-node" href="${subUrl(s)}" data-node="${s.id}" style="left:${at.get(s.id).x}px;top:${at.get(s.id).y}px;width:${W}px;height:${H}px">${esc(s.name)}</a>`).join("")}
      </div>`;
  })();
  const outline = LEVELS.map((l) => {
    const list = ROWS.flatMap((c) => subsOf(c).filter((s) => s.level === l.n));
    return `      <details class="lv" open><summary><h2><span>Level ${l.n}</span>${esc(l.name)}</h2><p>${esc(l.text)}</p></summary>
        <div class="lv-body">${list.map((s) => `<details class="sb" id="map-${s.id}"><summary><span class="sb-name">${esc(s.name)}</span><span class="sb-course">${esc(courseOf(s.course).name)}${s.group ? `, ${esc(s.group)}` : ""}</span><span class="sb-count">${plural(s.topics.length, "topic")}</span></summary>
          <div class="sb-body"><div class="sb-text"><p>${esc(s.text)}</p>${ties(s)}<a class="btn-second" href="${subUrl(s)}">Open in ${esc(courseOf(s.course).name)}</a></div><div class="sb-topics">${topics(s)}${lessonsOf(s.id).length ? `<details class="ls"><summary>${lessonCount(lessonsOf(s.id))}</summary>${lessonList(lessonsOf(s.id))}</details>` : ""}</div></div></details>`).join("\n          ")}</div></details>`;
  }).join("\n");
  add("/ee/roadmap/", {
    title: "Electronics Engineering Roadmap", trail: [["Roadmap", "/ee/roadmap/"]],
    description: `What to study first in electronics engineering and what comes next: ${SUBS.length} subcourses in ${LEVELS.length} levels, with every topic, prerequisite and book chapter.`,
    scripts: module("roadmap.js") + module("ee.js"),
    main: `${nav("/ee/roadmap/")}
    <div class="wrap ee-top">
      <h1 class="display">Roadmap</h1>
      <p class="page-lede">${SUBS.length} subcourses in ${LEVELS.length} levels. Each one needs only what comes on the levels before it.</p>
    </div>
    <div class="wrap map-tools" hidden>
      <div class="choose" role="group" aria-label="View"><button type="button" data-view="map" aria-pressed="true">Map</button><button type="button" data-view="list" aria-pressed="false">List</button></div>
      <p class="map-hint">Pick a subject. Lines lead in from what comes first and out to what it opens.</p><div class="map-fold"><button type="button" class="press" data-fold="open">Open all</button><button type="button" class="press" data-fold="close">Close all</button></div>
    </div>
    <div class="wrap map-wrap" data-panel="map" hidden>
      ${map}
      <div class="map-panel" aria-live="polite"></div>
    </div>
    <div class="wrap outline" data-panel="list">
${outline}
    </div>`,
  });

  /* ------------------------------------------------------------- courses */

  for (const c of COURSES) {
    const list = subsOf(c.slug);
    const books = [...new Set(list.flatMap(booksOf))];
    const groups = [...new Set(list.map((s) => s.group || ""))];
    const section = (s) => `      <section class="sub" id="${s.id}" aria-labelledby="h-${s.id}">
        <div class="sub-text"><p class="sub-level">Level ${s.level}</p><h2 id="h-${s.id}">${esc(s.name)}</h2><p>${esc(s.text)}</p>${ties(s)}</div>
        <div class="sub-list"><h3>Topics and where to read them</h3>${topics(s)}${lessonsOf(s.id).length ? `<h3>${lessonCount(lessonsOf(s.id))}</h3>${lessonList(lessonsOf(s.id))}` : ""}</div>
      </section>`;
    const built = c.slug === "circuit-theory";
    add(`/ee/${c.slug}/`, {
      title: `${c.name}: Topics, Order and Books`, trail: [[c.name, `/ee/${c.slug}/`]],
      description: `${c.line} ${plural(list.length, "subcourse")} and ${topicCount(list)} topics in order, with the book chapters for each${built ? `, and the first ${READY.length} of ${LESSONS.length} interactive lessons` : ""}.`,
      ld: { "@type": "Course", name: c.name, description: c.text, provider: person, hasPart: built ? READY.map((l) => ({ "@type": "LearningResource", name: l.title, url: `https://peterishak.dev${lessonUrl(l)}` })) : undefined },
      scripts: module("ee.js"),
      main: `${nav("")}
    <div class="wrap ee-top course-top">
      <div><h1 class="display">${esc(c.name)}</h1><p class="page-lede">${esc(c.text)}</p>${built ? `<div class="hero-actions"><a class="btn-primary" href="${lessonUrl(READY[0])}" data-continue>Start with lesson 1</a></div>` : `<p class="course-note">The lessons for this course aren't written yet. The order and the reading are, so you can already study it from the books.</p>`}</div>
      <span class="course-art">${ART[c.slug]}</span>
    </div>
    <div class="wrap">
${groups.map((g) => `${g ? `      <h2 class="group">${esc(g)}</h2>\n` : ""}${list.filter((s) => (s.group || "") === g).map(section).join("\n")}`).join("\n")}
      <section class="sub-books" aria-labelledby="h-course-books"><h2 id="h-course-books">Books for this course</h2><ul class="shelf is-named">${books.map((b) => `<li><a href="/ee/library/#${b}">${cover(b)}<span>${esc(BOOKS[b].title)}</span></a></li>`).join("")}</ul></section>
      <p class="more-courses">Other courses: ${COURSES.filter((o) => o !== c).map((o) => `<a href="/ee/${o.slug}/">${esc(o.name)}</a>`).join(" ")}</p>
    </div>`,
    });
  }

  /* ------------------------------------------------------------- library */

  const book = ([id, b]) => {
    const uses = usedBy(id);
    const where = (s) => [...new Set(s.topics.flatMap((t) => t.refs.filter((r) => r.book === id).map((r) => r.at)))].join(", ");
    return `        <li class="book" id="${id}" data-find="${esc(`${b.title} ${b.by} ${uses.map((s) => `${s.name} ${courseOf(s.course).name} ${s.topics.filter((t) => t.refs.some((r) => r.book === id)).map((t) => t.title).join(" ")}`).join(" ")}`.toLowerCase())}" data-courses="${[...new Set(uses.map((s) => s.course))].join(" ")}">
          ${cover(id)}
          <div><h3>${esc(b.title)}</h3><p class="book-by">${esc(b.by)}<br>${esc(b.edition)}</p><p class="book-about">${esc(b.about)}</p>
          <ul class="uses">${uses.map((s) => `<li><a href="${subUrl(s)}">${esc(s.name)}</a><span>${esc(courseOf(s.course).name)}. ${esc(where(s))}</span></li>`).join("")}</ul></div>
        </li>`;
  };
  add("/ee/library/", {
    title: "Electronics Engineering Books, by Course", trail: [["Library", "/ee/library/"]],
    description: `The ${Object.keys(BOOKS).length} books behind the electronics engineering roadmap, sorted by course, with the chapters each subcourse uses.`,
    ld: { mainEntity: { "@type": "ItemList", itemListElement: Object.values(BOOKS).map((b, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "Book", name: b.title, author: b.by, bookEdition: b.edition } })) } },
    scripts: module("library.js"),
    main: `${nav("/ee/library/")}
    <div class="wrap ee-top">
      <h1 class="display">Library</h1>
      <p class="page-lede">The books behind the roadmap, and exactly where each one is used. These are references: the books themselves aren't hosted here.</p>
    </div>
    <div class="wrap lib-tools" hidden>
      <input type="search" placeholder="Search a title, an author or a topic" aria-label="Search the library">
      <div class="choose" role="group" aria-label="Course"><button type="button" data-course="" aria-pressed="true">All</button>${COURSES.map((c) => `<button type="button" data-course="${c.slug}" aria-pressed="false">${esc(c.name)}</button>`).join("")}</div>
    </div>
    <div class="wrap lib">
${COURSES.map((c) => `      <section data-group><h2>${esc(c.name)}</h2><ul class="books">
${Object.entries(BOOKS).filter(([, b]) => b.home === c.slug).map(book).join("\n")}
      </ul></section>`).join("\n")}
      <p class="lib-none" hidden>No book matches. Try a shorter word.</p>
    </div>`,
  });

  /* ------------------------------------------------------------- lessons */

  READY.forEach((l, k) => {
    const c = CONTENT[l.slug];
    const next = LESSONS[l.n];
    const prev = READY[k - 1];
    const fig = (name, title, goals = []) => `<figure class="fig" data-fig="${name}" aria-label="${esc(title)}"><div class="fig-stage"><noscript><p>This figure needs JavaScript turned on.</p></noscript></div>${goals.length ? `<div class="goals"><h3>Try it</h3><ul>${goals.map((g) => `<li><span class="goal-mark" aria-hidden="true"></span><span>${rich(g)}</span><span class="goal-state" aria-live="polite"></span></li>`).join("")}</ul></div>` : ""}</figure>`;
    const question = (q, i) => {
      const id = `q${i + 1}`;
      const body = q.options
        ? `<div class="options">${q.options.map(([t], n) => `<label><input type="radio" name="${id}" value="${n}"><span>${esc(t)}</span></label>`).join("")}</div>`
        : `<div class="number"><input type="text" inputmode="decimal" autocomplete="off" aria-label="Your answer in ${q.unit}"><span>${q.unit}</span></div>`;
      const says = q.options
        ? q.options.map(([, why], n) => `<p class="q-say" data-when="${n}" hidden>${esc(why)}</p>`).join("")
        : `<p class="q-say" data-when="right" hidden>Right. ${rich(q.why)}</p>${q.slips.map(([v, why]) => `<p class="q-say" data-when="${v}" hidden>${rich(why)}</p>`).join("")}<p class="q-say" data-when="wrong" hidden>Not yet. Look at the unit and the sign, then try again.</p><p class="q-say" data-when="empty" hidden>Type a number first.</p>`;
      return `<li><form class="q" novalidate data-right="${q.options ? q.right : q.answer}"${q.options ? "" : " data-number"}><p class="q-ask">${rich(q.ask)}</p>${body}<button class="btn-second" type="submit">Check</button><div aria-live="polite">${says}</div></form></li>`;
    };
    add(lessonUrl(l), {
      title: `${l.title}, Explained with Live Circuits`, trail: [["Circuit Theory", "/ee/circuit-theory/"], [l.title, lessonUrl(l)]],
      description: `${c.lede} Lesson ${l.n} of Circuit Theory, with interactive figures, a solved problem and three questions.`,
      ld: { "@type": "LearningResource", name: l.title, learningResourceType: "Lesson", timeRequired: `PT${c.minutes}M`, educationalLevel: "Undergraduate", isPartOf: { "@type": "Course", name: "Circuit Theory", url: "https://peterishak.dev/ee/circuit-theory/" }, teaches: c.parts.map((p) => p.title) },
      scripts: katex + module(`figs/${l.slug}.js`) + module("ee.js") + module("lesson.js"),
      main: `${nav("")}
    <article data-lesson="${l.slug}">
      <header class="wrap ee-top lesson-top">
        <p class="trail"><a href="/ee/circuit-theory/">Circuit Theory</a> <a href="/ee/circuit-theory/#${l.sub}">${esc(subById.get(l.sub).name)}</a></p>
        <h1 class="display">${esc(l.title)}</h1>
        <p class="page-lede">${esc(c.lede)}</p>
        <p class="lesson-facts">Lesson ${l.n} of ${LESSONS.length}. About ${c.minutes} minutes. In the book: <a href="/ee/library/#alexander">Alexander &amp; Sadiku</a>, ${l.at}, pages ${c.pages}.</p>
      </header>
      <nav class="steps" aria-label="In this lesson"><div class="wrap"><span class="steps-now">${esc(l.title)}</span><ol>${[...c.parts.map((p, i) => [`part-${i + 1}`, i + 1, p.title]), ["solve", "Solve", c.problem.title], ["check", "Check", "Check yourself"]].map(([id, n, t]) => `<li><a href="#${id}" title="${esc(t)}">${n}</a></li>`).join("")}</ol></div></nav>
${c.parts.map((p, i) => `      <section class="wrap part" id="part-${i + 1}"><div class="part-text"><h2>${esc(p.title)}</h2>${p.text.map((t) => `<p>${rich(t)}</p>`).join("")}</div>${fig(p.fig, p.title, p.goals)}</section>`).join("\n")}
      <section class="wrap part solve" id="solve"><div class="part-text"><p class="part-kind">Solved problem</p><h2>${esc(c.problem.title)}</h2><p>${rich(c.problem.ask)}</p>
        <ol class="solution">${c.problem.steps.map(([t, m]) => `<li><p>${rich(t)}</p><div class="eq">${tex(m, true)}</div></li>`).join("")}</ol><div class="solve-foot" hidden><button class="btn-primary" type="button" data-next>Show the first step</button><button class="press" type="button" data-again hidden>Start over</button></div></div>${fig("problem", c.problem.title)}</section>
      <section class="wrap check" id="check"><h2>Check yourself</h2><ol class="questions">${c.quiz.map(question).join("")}</ol></section>
      <section class="wrap keep"><h2>Keep these</h2><ul>${c.sums.map(([m, t]) => `<li><div class="eq">${tex(m, true)}</div><p>${esc(t)}</p></li>`).join("")}</ul></section>
      <nav class="wrap onward" aria-label="Lessons">${prev ? `<a class="btn-second" href="${lessonUrl(prev)}">Back to ${esc(prev.title)}</a>` : ""}${next.slug ? `<a class="btn-primary" href="${lessonUrl(next)}">Next: ${esc(next.title)}</a>` : `<p>You now have the three laws that everything else in circuit theory is built on. Lesson ${next.n}, ${esc(next.title)}, isn't written yet.</p><a class="btn-primary" href="/ee/circuit-theory/">See the whole course</a>`}</nav>
    </article>`,
    });
  });
  return out;
};

export const EE_URLS = ["/ee/", "/ee/roadmap/", "/ee/library/", ...COURSES.map((c) => `/ee/${c.slug}/`), ...READY.map(lessonUrl)];
