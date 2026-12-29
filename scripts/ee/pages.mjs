// Writes every page under /ee/. The content is in data.mjs and lessons.mjs, the interactive parts are in assets/ee/.

import { AFLOAT, ANIMALS } from "./animals.mjs";
import { LESSON_ART } from "./art.mjs";
import { BOOKS, COURSES, LESSONS, LEVELS, SUBS, booksOf, leadsTo, lessonsOf, lessonUrl, subById, subsOf, subUrl, usedBy } from "./data.mjs";
import { CONTENT } from "./lessons.mjs";
import { KATEX, blocks, rich, tex } from "./blocks.mjs";

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const courseOf = (slug) => COURSES.find((c) => c.slug === slug);
const READY = LESSONS.filter((l) => l.slug);
const onLevel = (n) => COURSES.flatMap((c) => subsOf(c.slug).filter((s) => s.level === n));
const topicCount = (list) => list.reduce((n, s) => n + s.topics.length, 0);
const levelsOf = (list) => { const l = list.map((s) => s.level); const [a, b] = [Math.min(...l), Math.max(...l)]; return a === b ? `Level ${a}` : `Levels ${a} to ${b}`; };

export const eePages = ({ page, esc, crumbs, person, keepVersion }) => {
  const out = [];
  const og = { og: keepVersion("ee/index.html", "ee.png"), ogAlt: "Electronics engineering, a visual roadmap and lessons by Peter Ishak" };
  const styles = `  <link rel="stylesheet" href="${KATEX}.css">\n  <link rel="stylesheet" href="/assets/ee/ee.css">\n`;
  const katex = `  <script src="${KATEX}.js" defer></script>\n`;
  const module = (f) => `  <script type="module" src="/assets/ee/${f}"></script>\n`;

  // One bar on every page: the three views first, then the six courses.
  const nav = (here, sticky = true) => {
    const link = ([n, u]) => `<a href="${u}"${here === u ? ' aria-current="page"' : here.startsWith(u) && u !== "/ee/" ? ' aria-current="true"' : ""}>${esc(n)}</a>`;
    return `    <nav class="ee-bar${sticky ? " is-sticky" : ""}" aria-label="Electronics engineering"><div class="wrap">
      ${[["Overview", "/ee/"], ["Roadmap", "/ee/roadmap/"], ["Library", "/ee/library/"]].map(link).join("")}<i></i>${COURSES.map((c) => link([c.name, `/ee/${c.slug}/`])).join("")}
    </div></nav>`;
  };
  const add = (url, { title, description, main, scripts = "", ld = {}, trail = [] }) => out.push([`${url.slice(1)}index.html`, page({
    url, active: "/ee/", title, description, ...og, styles, scripts,
    ld: { "@context": "https://schema.org", "@type": "CollectionPage", name: title, url: `https://peterishak.dev${url}`, description, author: person, isAccessibleForFree: true, breadcrumb: crumbs(["Electronics engineering", "/ee/"], ...trail), ...ld },
    main: `  <main id="main" class="surface-cream ee">\n${main}\n  </main>`,
  })]);

  const animal = (id, eager) => {
    const [, w, h] = ANIMALS[id];
    return `<span class="vol-plate${AFLOAT.has(id) ? " is-afloat" : ""}"><img src="/assets/ee/animals/${id}.webp" width="${w}" height="${h}" alt=""${eager ? "" : ' loading="lazy"'}></span>`;
  };
  const cloth = (slug) => ` style="--cloth:${courseOf(slug).cloth}"`;
  // A subcourse as a small book in the colour of its course.
  const mini = (s) => `${animal(s.id)}<span class="vol-face"><span class="vol-title">${esc(s.name)}</span></span>`;

  // What to read stays folded away, so that a subject is its topics first.
  const refs = (t) => t.refs.map((r) => `<a href="/ee/library/#${r.book}">${esc(BOOKS[r.book].short)}</a>, ${esc(r.at)}`).join("<br>");
  const reading = (s) => `<details class="fold"><summary>Where to read it</summary><ul class="topics">${s.topics.map((t) => `<li><span>${esc(t.title)}</span><span class="topic-at">${refs(t)}</span></li>`).join("")}</ul></details>`;
  const topicList = (s) => `<ul class="plain">${s.topics.map((t) => `<li>${esc(t.title)}</li>`).join("")}</ul>`;
  const links = (list) => list.map((s) => `<a class="chip" href="${subUrl(s)}" data-sub="${s.id}"${cloth(s.course)}>${esc(s.name)}</a>`).join("");
  const ties = (s) => {
    const next = leadsTo(s.id);
    return `<dl class="ties"><div><dt>Before</dt><dd>${s.needs.length ? links(s.needs.map((n) => subById.get(n))) : "Nothing. You can start here."}</dd></div>${next.length ? `<div><dt>After</dt><dd>${links(next)}</dd></div>` : ""}</dl>`;
  };
  const lessonCards = (list) => `<ol class="lesson-cards">${list.map((l) => `<li data-lesson-row="${l.slug}"><a href="${lessonUrl(l)}"><span class="lesson-art">${LESSON_ART[l.slug]}</span><span class="l-t">${esc(l.title)}</span><span class="lesson-meta">Lesson ${l.n}, ${CONTENT[l.slug].minutes} min<span class="l-s"></span></span></a></li>`).join("")}</ol>`;
  const planned = (list) => `<details class="fold"><summary>${plural(list.length, "lesson")} planned</summary><ol class="lessons">${list.map((l) => `<li><span class="l-n">${l.n}</span><span>${esc(l.title)}</span></li>`).join("")}</ol></details>`;
  const cover = (id, cls = "") => {
    const b = BOOKS[id];
    return b.cover
      ? `<img class="cover ${cls}" src="/assets/ee/covers/${id}.webp" width="${b.cover[0]}" height="${b.cover[1]}" alt="" loading="lazy">`
      : `<span class="cover cover-made ${cls}" aria-hidden="true"><b>${esc(b.title)}</b><i>${esc(b.short)}</i></span>`;
  };

  /* ------------------------------------------------------------ overview */

  const courseVol = (c, tag, eager) => {
    const list = subsOf(c.slug);
    return `${animal(c.slug, eager)}<span class="vol-face"><${tag} class="vol-title">${esc(c.name)}</${tag}><span class="vol-line">${esc(c.line)}</span><span class="vol-foot"><span>${plural(list.length, "subcourse")}</span><span>${levelsOf(list)}</span></span></span>${c.slug === "circuit-theory" ? `<span class="vol-ribbon">${READY.length} lessons ready</span>` : ""}`;
  };
  add("/ee/", {
    title: "Electronics Engineering: Roadmap and Visual Lessons",
    description: `A roadmap through ${COURSES.length} electronics engineering courses in ${LEVELS.length} levels, with ${Object.keys(BOOKS).length} reference books and interactive circuit theory lessons.`,
    ld: { "@type": "WebPage" },
    scripts: module("ee.js"),
    main: `${nav("/ee/")}
    <div class="wrap ee-open">
      <h1 class="display">Electronics engineering, in the right order.</h1>
      <p class="page-lede">Six courses in five levels, from your first circuit to antennas and feedback. Every subject shows what to learn before it and what it opens.</p>
    </div>
    <section class="wrap" id="courses" aria-label="Courses">
      <ul class="covers">
${COURSES.map((c, i) => `        <li><a class="vol vol-course" href="/ee/${c.slug}/"${cloth(c.slug)}>${courseVol(c, "h2", i < 3)}</a></li>`).join("\n")}
      </ul>
    </section>
    <section class="wrap ee-block" aria-labelledby="h-lessons">
      <div class="ee-head"><h2 id="h-lessons">Lessons you can do now</h2><p>The start of Circuit Theory. Each one has circuits you can drag, a solved problem and three questions.</p></div>
      ${lessonCards(READY)}
    </section>
    <section class="wrap ee-block" aria-labelledby="h-levels">
      <div class="ee-head"><h2 id="h-levels">What to study first</h2><p>Everything on a level only needs the levels before it. <a class="text-link" href="/ee/roadmap/">Open the roadmap</a></p></div>
      <ol class="levels">
${LEVELS.map((l) => `        <li><h3><span>Level ${l.n}</span>${esc(l.name)}</h3><ul>${onLevel(l.n).map((s) => `<li${cloth(s.course)}><a href="/ee/roadmap/#${s.id}">${esc(s.name)}</a></li>`).join("")}</ul></li>`).join("\n")}
      </ol>
    </section>
    <section class="wrap ee-block" aria-labelledby="h-books">
      <div class="ee-head"><h2 id="h-books">Library</h2><p>${plural(Object.keys(BOOKS).length, "book")} behind the courses, and where each one is used. <a class="text-link" href="/ee/library/">Open the library</a></p></div>
      <ul class="shelf">${Object.entries(BOOKS).filter(([, b]) => b.cover).map(([id, b]) => `<li><a href="/ee/library/#${id}" aria-label="${esc(b.title)}">${cover(id)}</a></li>`).join("")}</ul>
      <p class="credit">The animals are old engravings from the Pearson Scott Foresman archive, in the public domain.</p>
    </section>`,
  });

  /* ------------------------------------------------------------- roadmap */

  // Five shelves of small books. Picking one opens its details under its row and marks what comes before and after it.
  const node = (s) => `<a class="vol vol-mini" id="${s.id}" href="${subUrl(s)}" data-node data-course="${s.course}" data-needs="${s.needs.join(" ")}"${cloth(s.course)}>${mini(s)}<span class="visually-hidden">, ${esc(courseOf(s.course).name)}</span></a>`;
  const peek = (s) => {
    const ready = lessonsOf(s.id).filter((l) => l.slug);
    return `<section class="peek" id="peek-${s.id}" aria-labelledby="peek-h-${s.id}"${cloth(s.course)} hidden>
          <div class="peek-text"><p class="peek-course">${esc(courseOf(s.course).name)}</p><h3 id="peek-h-${s.id}">${esc(s.name)}</h3><p>${esc(s.text)}</p><a class="btn-second" href="${subUrl(s)}">${ready.length ? `See its ${ready.length} lessons` : `Open in ${esc(courseOf(s.course).name)}`}</a></div>
          <div class="peek-topics"><h4>Topics</h4>${topicList(s)}</div>
          <div class="peek-ties">${ties(s)}</div>
          ${reading(s)}
          <button class="peek-close" type="button" aria-label="Close"></button>
        </section>`;
  };
  add("/ee/roadmap/", {
    title: "Electronics Engineering Roadmap", trail: [["Roadmap", "/ee/roadmap/"]],
    description: `What to study first in electronics engineering and what comes next: ${SUBS.length} subcourses in ${LEVELS.length} levels, with every topic, prerequisite and book chapter.`,
    scripts: module("roadmap.js") + module("ee.js"),
    main: `${nav("/ee/roadmap/")}
    <div class="wrap ee-open">
      <h1 class="display">Roadmap</h1>
      <p class="page-lede">${SUBS.length} subcourses in ${LEVELS.length} levels. Start at the top. Pick a book to see its topics, what comes before it and what it opens.</p>
    </div>
    <div class="wrap road-tools" role="group" aria-label="Show one course" hidden><button type="button" data-show="" aria-pressed="true">All courses</button>${COURSES.map((c) => `<button type="button" data-show="${c.slug}" aria-pressed="false"${cloth(c.slug)}>${esc(c.name)}</button>`).join("")}</div>
    <ol class="wrap road">
${LEVELS.map((l) => `      <li class="road-level"><div class="road-head"><span class="road-n" aria-hidden="true">${l.n}</span><h2><span class="visually-hidden">Level ${l.n}: </span>${esc(l.name)}</h2><p>${esc(l.text)}</p></div>
        <div class="road-shelf">
        ${onLevel(l.n).map(node).join("\n        ")}
        </div>
        ${onLevel(l.n).map(peek).join("\n        ")}
      </li>`).join("\n")}
    </ol>`,
  });

  /* ------------------------------------------------------------- courses */

  for (const c of COURSES) {
    const list = subsOf(c.slug);
    const books = [...new Set(list.flatMap(booksOf))];
    const groups = [...new Set(list.map((s) => s.group || ""))];
    const stop = (s) => {
      const lessons = lessonsOf(s.id);
      const [ready, later] = [lessons.filter((l) => l.slug), lessons.filter((l) => !l.slug)];
      return `        <li class="stop" id="${s.id}">
          <div class="vol vol-mini" aria-hidden="true">${mini(s)}</div>
          <div class="stop-text"><p class="stop-level">Level ${s.level}</p><${under} class="stop-name">${esc(s.name)}</${under}><p>${esc(s.text)}</p>${ties(s)}</div>
          <div class="stop-topics">${topicList(s)}${reading(s)}${later.length ? planned(later) : ""}</div>${ready.length ? `
          <div class="stop-lessons">${lessonCards(ready)}</div>` : ""}
        </li>`;
    };
    const under = groups.length > 1 ? "h3" : "h2";
    const built = c.slug === "circuit-theory";
    add(`/ee/${c.slug}/`, {
      title: `${c.name}: Topics, Order and Books`, trail: [[c.name, `/ee/${c.slug}/`]],
      description: `${c.line} ${plural(list.length, "subcourse")} and ${topicCount(list)} topics in order, with the book chapters for each${built ? `, and the first ${READY.length} of ${LESSONS.length} interactive lessons` : ""}.`,
      ld: { "@type": "Course", name: c.name, description: c.text, provider: person, hasPart: built ? READY.map((l) => ({ "@type": "LearningResource", name: l.title, url: `https://peterishak.dev${lessonUrl(l)}` })) : undefined },
      scripts: module("ee.js"),
      main: `${nav(`/ee/${c.slug}/`)}
    <div class="wrap course-top"${cloth(c.slug)}>
      <div class="vol vol-course" aria-hidden="true">${animal(c.slug, true)}<span class="vol-face"><span class="vol-title">${esc(c.name)}</span></span></div>
      <div><h1 class="display">${esc(c.name)}</h1><p class="page-lede">${esc(c.text)}</p><p class="course-facts">${plural(list.length, "subcourse")}, ${plural(topicCount(list), "topic")}, ${levelsOf(list).toLowerCase()}.${built ? ` The first ${READY.length} of ${LESSONS.length} lessons are ready.` : " The lessons aren't written yet, but the order and the reading are."}</p></div>
    </div>
    <div class="wrap">
${groups.map((g) => `${g ? `      <h2 class="group">${esc(g)}</h2>\n` : ""}      <ol class="path"${cloth(c.slug)}>
${list.filter((s) => (s.group || "") === g).map(stop).join("\n")}
      </ol>`).join("\n")}
      <section class="sub-books" aria-labelledby="h-course-books"><h2 id="h-course-books">Books for this course</h2><ul class="shelf is-named">${books.map((b) => `<li><a href="/ee/library/#${b}">${cover(b)}<span>${esc(BOOKS[b].title)}</span></a></li>`).join("")}</ul></section>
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
    scripts: module("library.js") + module("ee.js"),
    main: `${nav("/ee/library/")}
    <div class="wrap ee-open">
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

  const { fig, question, steps, solve, keep } = blocks(esc);
  READY.forEach((l, k) => {
    const c = CONTENT[l.slug];
    const next = LESSONS[l.n];
    const prev = READY[k - 1];
    add(lessonUrl(l), {
      title: `${l.title}, Explained with Live Circuits`, trail: [["Circuit Theory", "/ee/circuit-theory/"], [l.title, lessonUrl(l)]],
      description: `${c.lede} Lesson ${l.n} of Circuit Theory, with interactive figures, a solved problem and three questions.`,
      ld: { "@type": "LearningResource", name: l.title, learningResourceType: "Lesson", timeRequired: `PT${c.minutes}M`, educationalLevel: "Undergraduate", isPartOf: { "@type": "Course", name: "Circuit Theory", url: "https://peterishak.dev/ee/circuit-theory/" }, teaches: c.parts.map((p) => p.title) },
      scripts: katex + module(`figs/${l.slug}.js`) + module("ee.js") + module("lesson.js"),
      main: `${nav(lessonUrl(l), false)}
    <article data-lesson="${l.slug}">
      <header class="wrap ee-top lesson-top">
        <p class="trail"><a href="/ee/circuit-theory/">Circuit Theory</a> <a href="/ee/circuit-theory/#${l.sub}">${esc(subById.get(l.sub).name)}</a></p>
        <h1 class="display">${esc(l.title)}</h1>
        <p class="page-lede">${esc(c.lede)}</p>
        <p class="lesson-facts">Lesson ${l.n} of ${LESSONS.length}. About ${c.minutes} minutes. In the book: <a href="/ee/library/#alexander">Alexander &amp; Sadiku</a>, ${l.at}, pages ${c.pages}.</p>
      </header>
      ${steps(l.title, [...c.parts.map((p, i) => [`part-${i + 1}`, i + 1, p.title]), ["solve", "Solve", c.problem.title], ["check", "Check", "Check yourself"]])}
${c.parts.map((p, i) => `      <section class="wrap part" id="part-${i + 1}"><div class="part-text"><h2>${esc(p.title)}</h2>${p.text.map((t) => `<p>${rich(t)}</p>`).join("")}</div>${fig(p.fig, p.title, p.goals)}</section>`).join("\n")}
      ${solve(c.problem)}
      <section class="wrap check" id="check"><h2>Check yourself</h2><ol class="questions">${c.quiz.map(question).join("")}</ol></section>
      ${keep(c.sums)}
      <nav class="wrap onward" aria-label="Lessons">${prev ? `<a class="btn-second" href="${lessonUrl(prev)}">Back to ${esc(prev.title)}</a>` : ""}${next.slug ? `<a class="btn-primary" href="${lessonUrl(next)}">Next: ${esc(next.title)}</a>` : `<p>You now have the three laws that everything else in circuit theory is built on. Lesson ${next.n}, ${esc(next.title)}, isn't written yet.</p><a class="btn-primary" href="/ee/circuit-theory/">See the whole course</a>`}</nav>
    </article>`,
    });
  });
  return out;
};

export const EE_URLS = ["/ee/", "/ee/roadmap/", "/ee/library/", ...COURSES.map((c) => `/ee/${c.slug}/`), ...READY.map(lessonUrl)];
