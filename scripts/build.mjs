#!/usr/bin/env node
// Writes the parts that pages share, straight into the HTML files:
//   npm run build
//
//   header, newsletter, footer   from partials/, into every page between its @ markers
//   /work/, /tools/..., /playbook/, /build-log/, /students/, /ee/... and /antenna/...   whole pages, from site-data.mjs and partials/
//   ?v= on CSS and JS            set from each file's content, so browsers never keep an old one
//   sitemap                      one entry per page
//
// Running it twice changes nothing the second time. Commit what it writes.

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ICONS } from "./icons.mjs";
import { CHOICES, MIN, SUGGESTED, dollars } from "../server/price.mjs";
import { antennaPages } from "./antenna/pages.mjs";
import { EE_URLS, eePages } from "./ee/pages.mjs";
import { BUILD_LOG, NAV, PLAYBOOK, PROJECTS, TOOLS } from "./site-data.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = (...p) => path.join(ROOT, ...p);
const read = (...p) => fs.readFileSync(at(...p), "utf8");
const write = (p, s) => {
  fs.mkdirSync(path.dirname(at(p)), { recursive: true });
  if (!fs.existsSync(at(p)) || read(p) !== s) { fs.writeFileSync(at(p), s); console.log("wrote", p); }
};
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fill = (s, values) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in values)) throw new Error(`No value for {{${k}}}`); return values[k]; });

/* --------------------------------------------------------- shared blocks */

const header = (active) => {
  const link = ([name, href], extra = "") => `<a href="${href}"${href === active ? ' class="is-active" aria-current="page"' : ""}${extra}>${name}</a>`;
  return fill(read("partials/header.html"), {
    nav: NAV.map((n) => link(n)).join("\n        "),
    mobile: NAV.map((n) => `<li>${link(n)}</li>`).join("\n          "),
  });
};
const month = (d) => new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}-01T00:00:00Z`));
const footer = read("partials/footer.html");
const newsletter = (source) => fill(read("partials/newsletter.html"), { source });
const analytics = /<!-- PostHog[\s\S]*?<\/script>/.exec(read("index.html"))[0].replace(/<!-- PostHog[\s\S]*?-->/,
  "<!-- PostHog (project PersonalWebsite, 756507), through /ingest on this domain. Only the live site reports. -->");

const block = (html, name, content) => {
  const re = new RegExp(`( *)<!-- @${name}\\b([^>]*?) -->[\\s\\S]*?<!-- /@${name} -->`);
  return html.replace(re, (_, pad, args) => `${pad}<!-- @${name}${args} -->\n${content(args.trim()).trimEnd()}\n${pad}<!-- /@${name} -->`);
};
const shared = (html) => {
  let s = block(html, "header", header);
  s = block(s, "newsletter", newsletter);
  return block(s, "footer", () => footer);
};

/* --------------------------------------------------------- page template */

const page = ({ url, title, description, og, ogAlt, ld, active, main, robots, styles = "", scripts = "" }) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} | Peter Ishak</title>
  <meta name="description" content="${esc(description)}">
  <meta name="author" content="Peter Ishak">${robots ? `\n  <meta name="robots" content="${robots}">` : ""}
  <meta name="theme-color" content="#F1E7D8">
  <link rel="canonical" href="https://peterishak.dev${url}">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Peter Ishak">
  <meta property="og:url" content="https://peterishak.dev${url}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="https://peterishak.dev/assets/og/${og}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(ogAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:site" content="@peteriishak">
  <meta name="twitter:creator" content="@peteriishak">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="https://peterishak.dev/assets/og/${og}">
  <meta name="twitter:image:alt" content="${esc(ogAlt)}">

  <link rel="icon" href="/assets/favicon.svg?v=8" type="image/svg+xml">
  <link rel="preload" href="/assets/fonts/geist.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/styles.css">
  <link rel="stylesheet" href="/site.css">
${styles}
  <script>document.documentElement.classList.add("js");</script>
  ${analytics}
  <script type="application/ld+json">
${JSON.stringify(ld, null, 2).replace(/</g, "\\u003c").replace(/^/gm, "  ")}
  </script>
</head>
<body>
  <a class="skip" href="#main">Skip to the content</a>
${header(active).trimEnd()}

${main.trimEnd()}

${footer.trimEnd()}

  <script src="/script.js" defer></script>
  <script src="/track.js" defer></script>
${scripts}</body>
</html>
`;
const person = { "@type": "Person", name: "Peter Ishak", url: "https://peterishak.dev/" };
const crumbs = (...items) => ({
  "@type": "BreadcrumbList",
  itemListElement: [["Peter Ishak", "/"], ...items].map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, item: `https://peterishak.dev${url}` })),
});
const keepVersion = (file, fallback) => {
  // og/build.mjs adds ?v= to the image address. Keep it when the page is written again.
  const m = fs.existsSync(at(file)) && /assets\/og\/([^"]+)"/.exec(read(file));
  return m ? m[1] : fallback;
};

/* ------------------------------------------------------------------ work */

export const projectCard = (p, level = "h2") => `<article class="pj" id="${p.slug}">
            <a class="pj-shot" href="${p.url}" data-go="${p.slug}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><img src="/assets/work/${p.img}" width="${p.size[0]}" height="${p.size[1]}" alt="${esc(p.alt)}" loading="lazy"></a>
            <div class="pj-body">
              <${level}><a href="${p.url}" data-go="${p.slug}" target="_blank" rel="noopener">${p.name}</a></${level}>
              <p class="pj-line">${esc(p.line)}</p>
              <p class="pj-text">${esc(p.text)}</p>
              <p class="pj-facts">${p.facts.map((f) => `<span>${esc(f)}</span>`).join("")}</p>
              <span class="pj-go" aria-hidden="true">${esc(p.host)}</span>
            </div>
          </article>`;

const group = (kind) => PROJECTS.filter((p) => p.kind === kind).map((p) => `          ${projectCard(p, "h3")}`).join("\n");
write("work/index.html", page({
  url: "/work/", active: "/work/",
  title: "Work: Products and Open Source Apps",
  description: "Everything Peter Ishak has built and still runs: LarkLaunch, SignalBee, LarkBeat, LarkVeo, Roadmapit and three open source apps for Fedora Linux.",
  og: keepVersion("work/index.html", "work.png"), ogAlt: "Work by Peter Ishak: products and open source apps",
  ld: {
    "@context": "https://schema.org", "@type": "CollectionPage", name: "Work by Peter Ishak", url: "https://peterishak.dev/work/", author: person,
    breadcrumb: crumbs(["Work", "/work/"]),
    mainEntity: { "@type": "ItemList", itemListElement: PROJECTS.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: p.url, description: p.line })) },
  },
  main: `  <main id="main" class="surface-cream">
    <div class="wrap page-top" id="top">
      <h1 class="display">Everything I've built.</h1>
      <p class="page-lede">Five products you can use today and three open source apps for Fedora. Most of them started with a problem I ran into myself.</p>
    </div>
    <div class="wrap pj-group">
      <div class="pj-head"><h2>Products</h2><p>Live on the web. I design, build and run them.</p></div>
      <div class="pj-grid">
${group("web")}
      </div>
    </div>
    <div class="wrap pj-group">
      <div class="pj-head"><h2>Open source for Fedora</h2><p>Native Linux desktop apps. Read the code, install them, or improve them.</p></div>
      <div class="pj-grid pj-three">
${group("fedora")}
      </div>
    </div>
${newsletter("work").trimEnd()}
  </main>`,
}));

/* ----------------------------------------------------------------- tools */

export const toolCard = (t, level = "h3") => `<li class="tl-card"><a href="/tools/${t.slug}/"><span class="tl-art">${ICONS[t.icon]}</span><${level}>${esc(t.name)}</${level}><p>${esc(t.short)}</p></a></li>`;
const toolGroup = (g) => TOOLS.filter((t) => t.group === g).map((t) => `        ${toolCard(t)}`).join("\n");

write("tools/index.html", page({
  url: "/tools/", active: "/tools/",
  title: "Free Tools for Electronics and Software",
  description: "Ten free tools with no signup: resistor color code, LED resistor, Ohm's law, voltage divider, 555 timer, PDF toolkit, link preview, image compressor and more.",
  og: keepVersion("tools/index.html", "tools.png"), ogAlt: "Free tools by Peter Ishak for electronics and software",
  ld: {
    "@context": "https://schema.org", "@type": "CollectionPage", name: "Free tools", url: "https://peterishak.dev/tools/", author: person,
    breadcrumb: crumbs(["Tools", "/tools/"]),
    mainEntity: { "@type": "ItemList", itemListElement: TOOLS.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, url: `https://peterishak.dev/tools/${t.slug}/` })) },
  },
  main: `  <main id="main" class="surface-cream">
    <div class="wrap page-top" id="top">
      <h1 class="display">Free tools for the bench and the browser.</h1>
      <p class="page-lede">Ten small tools for jobs that come up all the time. They're free, there's no account to make, and your PDFs and images never leave your device.</p>
    </div>
    <div class="wrap tl-group">
      <h2>Electronics</h2>
      <ul class="tl-grid">
${toolGroup("electronics")}
      </ul>
    </div>
    <div class="wrap tl-group">
      <h2>Software</h2>
      <ul class="tl-grid">
${toolGroup("software")}
      </ul>
    </div>
${newsletter("tools").trimEnd()}
  </main>`,
}));

for (const t of TOOLS) {
  const same = TOOLS.filter((o) => o.group === t.group && o !== t);
  const start = TOOLS.filter((o) => o.group === t.group).indexOf(t);
  const more = [0, 1, 2].map((i) => same[(start + i) % same.length]);
  write(`tools/${t.slug}/index.html`, page({
    url: `/tools/${t.slug}/`, active: "/tools/", title: t.title, description: t.description,
    og: keepVersion(`tools/${t.slug}/index.html`, `tools/${t.slug}.png`), ogAlt: `${t.name}, a free tool by Peter Ishak`,
    ld: {
      "@context": "https://schema.org", "@type": "WebApplication", name: t.title, url: `https://peterishak.dev/tools/${t.slug}/`,
      description: t.description, applicationCategory: t.group === "software" ? "UtilitiesApplication" : "EducationalApplication",
      operatingSystem: "Any", browserRequirements: "Requires JavaScript", isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, author: person,
      breadcrumb: crumbs(["Tools", "/tools/"], [t.name, `/tools/${t.slug}/`]),
    },
    main: `  <main id="main" class="surface-cream tool-page">
    <div class="wrap tool-top" id="top">
      <a class="tool-back" href="/tools/">All tools</a>
      <h1>${esc(t.name)}</h1>
      <p>${esc(t.short)}</p>
    </div>
    <div class="wrap">
${read(`partials/tools/${t.slug}.html`).trimEnd()}
      <noscript><p class="tool-error">This tool needs JavaScript turned on.</p></noscript>
    </div>
    <div class="wrap tool-help">
${t.help.map(([q, a]) => `      <section><h2>${esc(q)}</h2><p>${esc(a)}</p></section>`).join("\n")}
    </div>
    <div class="wrap tl-group">
      <h2>More free tools</h2>
      <ul class="tl-grid">
${more.map((o) => `        ${toolCard(o)}`).join("\n")}
      </ul>
    </div>
${newsletter(`tools-${t.slug}`).trimEnd()}
  </main>`,
    styles: `  <link rel="stylesheet" href="/assets/tools/tools.css">\n`,
    scripts: `  <script type="module" src="/assets/tools/${t.slug}.js"></script>\n`,
  }));
}

/* -------------------------------------------------------------- playbook */

const bookTitle = `${PLAYBOOK.name}: Build an Electronics Lab at Home`;
const bookText = `A ${PLAYBOOK.pages} page guide for beginners. Which tools and parts an electronics lab at home needs, from a small desk to a full bench, and three projects to build. Pay what you want from ${dollars(MIN)}.`;
const bookFiles = {
  styles: `  <link rel="stylesheet" href="/assets/playbook/playbook.css">\n`,
  scripts: `  <script type="module" src="/assets/playbook/playbook.js"></script>\n`,
  og: keepVersion("playbook/index.html", "playbook.png"), ogAlt: `${PLAYBOOK.name} by Peter Ishak`,
};
const photos = PLAYBOOK.photos.map((p) => `          <li><figure><img src="/assets/playbook/photos/${p.img}" width="${p.size[0]}" height="${p.size[1]}" alt="${esc(p.alt)}" loading="lazy"><figcaption>${esc(p.caption)}</figcaption></figure></li>`).join("\n");
write("playbook/index.html", page({
  url: "/playbook/", active: "/playbook/", title: bookTitle, description: bookText, ...bookFiles,
  ld: {
    "@context": "https://schema.org", "@type": ["Product", "Book"], name: PLAYBOOK.name, alternateName: PLAYBOOK.oldName, url: "https://peterishak.dev/playbook/", description: bookText,
    image: "https://peterishak.dev/assets/playbook/cover.webp?v=3", author: person, brand: { "@type": "Brand", name: "Peter Ishak" },
    bookFormat: "https://schema.org/EBook", numberOfPages: PLAYBOOK.pages, inLanguage: "en",
    offers: {
      "@type": "Offer", price: String(MIN / 100), priceCurrency: "USD", availability: "https://schema.org/InStock", url: "https://peterishak.dev/playbook/", seller: person,
      priceSpecification: { "@type": "PriceSpecification", minPrice: String(MIN / 100), priceCurrency: "USD" },
    },
    breadcrumb: crumbs(["Playbook", "/playbook/"]),
  },
  main: fill(read("partials/playbook.html"), {
    pages: String(PLAYBOOK.pages), refundDays: String(PLAYBOOK.refundDays), min: dollars(MIN), suggested: String(SUGGESTED / 100), newsletter: newsletter("playbook").trimEnd(),
    choices: CHOICES.map((c) => `<button type="button" data-amount="${c / 100}" aria-pressed="${c === SUGGESTED}">${dollars(c)}</button>`).join(""),
    levels: PLAYBOOK.levels.map((l) => `          <li><img src="/assets/playbook/levels/${l.img}.webp" width="1200" height="800" alt="${esc(l.alt)}" loading="lazy"><h3>${esc(l.name)}</h3><p>${esc(l.text)}</p></li>`).join("\n"),
    shelf: PLAYBOOK.shelf.map(([img, name]) => `          <li><img src="/assets/lab/${img}.webp" width="960" height="720" alt="" loading="lazy"><span>${esc(name)}</span></li>`).join("\n"),
    projects: PLAYBOOK.projects.map((p) => `          <li><img src="/assets/playbook/projects/${p.img}.webp" width="1600" height="${p.img === "nibble" ? 1067 : 978}" alt="${esc(p.alt)}" loading="lazy"><div><p class="pb-level">${esc(p.level)}</p><h3>${esc(p.name)}</h3><p>${esc(p.text)}</p><ul>${p.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></div></li>`).join("\n"),
    previews: PLAYBOOK.previews.map((p) => `          <li><a href="/assets/playbook/pages/${p.img}.webp" target="_blank" data-look="${esc(p.name)}, page ${p.page}"><img src="/assets/playbook/pages/${p.img}.webp" width="1100" height="1556" alt="" loading="lazy"><span>${esc(p.name)}<small>Page ${p.page}</small></span></a></li>`).join("\n"),
    photos: photos ? `
    <section class="section surface-cream" id="photos" aria-labelledby="pb-photos">
      <div class="wrap">
        <h2 class="display" id="pb-photos">Built and working</h2>
        <ul class="pb-photos">
${photos}
        </ul>
      </div>
    </section>
` : "",
    faq: PLAYBOOK.faq.map(([q, a]) => `          <details><summary>${esc(q)}</summary><p>${a}</p></details>`).join("\n"),
  }),
}));

write("playbook/thanks/index.html", page({
  url: "/playbook/thanks/", active: "/playbook/", title: "Thank You", description: `Your copy of ${PLAYBOOK.name} is on its way by email.`, ...bookFiles, robots: "noindex, nofollow",
  ld: { "@context": "https://schema.org", "@type": "WebPage", name: "Thank you", url: "https://peterishak.dev/playbook/thanks/" },
  main: read("partials/playbook-thanks.html"),
}));

write("playbook/review/index.html", page({
  url: "/playbook/review/", active: "/playbook/", title: `Review ${PLAYBOOK.name}`,
  description: `Read ${PLAYBOOK.name}? Tell me what helped, where you got stuck and what to fix.`, ...bookFiles,
  ld: { "@context": "https://schema.org", "@type": "WebPage", name: `Review ${PLAYBOOK.name}`, url: "https://peterishak.dev/playbook/review/", breadcrumb: crumbs(["Playbook", "/playbook/"], ["Review", "/playbook/review/"]) },
  main: fill(read("partials/playbook-review.html"), {
    stars: [1, 2, 3, 4, 5].map((n) => `            <label><input type="radio" name="rating" value="${n}" aria-label="${n} ${n === 1 ? "star" : "stars"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2-5.6-3.1L6.4 20l1.2-6.2L3 9.5l6.3-.8z"/></svg></label>`).join("\n"),
  }),
}));

/* ------------------------------------------------------------- build log */

const moments = BUILD_LOG.map(([date, title, text, tag]) => `        <li><time datetime="${date}">${month(date)}</time><div class="log-text"><h2>${esc(title)}</h2><p>${text}</p></div><span class="log-tag">${esc(tag)}</span></li>`);
write("build-log/index.html", page({
  url: "/build-log/", active: "/build-log/", title: "Build Log: What I Launched and When",
  description: "The big launches, rebuilds and redesigns by Peter Ishak, newest first: LarkLaunch, SignalBee, LarkBeat, Roadmapit and Lab From Scratch.",
  og: keepVersion("build-log/index.html", "build-log.png"), ogAlt: "Build log by Peter Ishak",
  ld: { "@context": "https://schema.org", "@type": "CollectionPage", name: "Build log", url: "https://peterishak.dev/build-log/", author: person, breadcrumb: crumbs(["Build log", "/build-log/"]) },
  main: `  <main id="main" class="surface-cream">
    <div class="wrap page-top" id="top">
      <h1 class="display">Build log</h1>
      <p class="page-lede">The big launches, rebuilds and redesigns, newest first. Everything smaller is left out.</p>
    </div>
    <div class="wrap log-wrap">
      <ol class="log">
${moments.join("\n")}
      </ol>
    </div>
${newsletter("build-log").trimEnd()}
  </main>`,
}));

/* -------------------------------------------------------------- students */

// Peter's exam practice. Not linked from the site or listed in search.
write("students/index.html", page({
  url: "/students/", active: "/students/", title: "EEC 222 Exam Practice", description: "Exam practice for Advanced Industrial Electronics: AC choppers, buck and buck-boost regulators, and bridge inverters.",
  og: "home.png", ogAlt: "Peter Ishak", robots: "noindex, nofollow",
  ld: { "@context": "https://schema.org", "@type": "WebPage", name: "EEC 222 Exam Practice", url: "https://peterishak.dev/students/" },
  styles: `  <link rel="stylesheet" href="/assets/vendor/katex-0.19.3/katex.min.css">\n  <link rel="stylesheet" href="/students/students.css">\n`,
  scripts: `  <script src="/assets/vendor/katex-0.19.3/katex.min.js" defer></script>\n  <script type="module" src="/students/app.js"></script>\n`,
  main: read("partials/students.html"),
}));

/* -------------------------------------------------- electronics engineering */

for (const [file, html] of eePages({ page, esc, crumbs, person, keepVersion })) write(file, html);

/* -------------------------------------------------------------- antennas */

for (const [file, html] of antennaPages({ page, esc, crumbs, person })) write(file, html);

/* ------------------------------------------- the hand-written pages too */

const walk = (dir) => fs.readdirSync(at(dir), { withFileTypes: true }).flatMap((d) => {
  const p = path.posix.join(dir, d.name);
  return d.isDirectory() ? walk(p) : p.endsWith(".html") ? [p] : [];
});
const pages = ["index.html", "404.html", ...["blog", "picks", "me", "work", "tools", "newsletter", "admin", "playbook", "build-log", "student", "students", "ee", "antenna"].flatMap(walk)];

{
  let home = read("index.html");
  home = block(home, "tools", () => ["resistor-color-code", "led-resistor", "555-timer", "pdf-toolkit", "link-preview", "qr-code"]
    .map((slug) => `          ${toolCard(TOOLS.find((t) => t.slug === slug))}`).join("\n"));
  home = block(home, "work", () => ["larklaunch", "signalbee", "larkbeat", "roadmapit"]
    .map((slug) => `          ${projectCard(PROJECTS.find((p) => p.slug === slug), "h3")}`).join("\n"));
  write("index.html", home);
}
for (const f of pages) write(f, shared(read(f)));

const version = (file) => createHash("sha256").update(fs.readFileSync(at(file))).digest("hex").slice(0, 8);
for (const f of pages) {
  write(f, read(f).replace(/((?:href|src)=")(\/?)([\w./-]+\.(?:css|js))(?:\?v=[\w]+)?"/g, (all, pre, slash, file) => {
    if (!fs.existsSync(at(file))) throw new Error(`${f} links to ${file}, which doesn't exist`);
    return `${pre}/${file}?v=${version(file)}"`;
  }));
}

/* --------------------------------------------------------------- sitemap */

const old = new Map([...read("pages-sitemap.xml").matchAll(/<loc>https:\/\/peterishak\.dev(.*?)<\/loc>\s*<lastmod>(.*?)<\/lastmod>/g)].map((m) => [m[1], m[2]]));
const today = process.env.LASTMOD || new Date().toISOString().slice(0, 10);
const touched = new Set((process.env.TOUCHED || "").split(",").filter(Boolean));
const urls = ["/", "/work/", "/tools/", ...TOOLS.map((t) => `/tools/${t.slug}/`), "/playbook/", "/blog/", "/blog/electronics-homelab/", "/picks/", "/build-log/", "/me/", ...EE_URLS];
const dated = urls.map((u) => [u, touched.has(u) || !old.has(u) ? today : old.get(u)]);
write("pages-sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${dated.map(([u, d]) => `  <url>\n    <loc>https://peterishak.dev${u}</loc>\n    <lastmod>${d}</lastmod>\n  </url>`).join("\n")}
</urlset>
`);
write("sitemap.xml", read("sitemap.xml").replace(/<lastmod>.*?<\/lastmod>/, `<lastmod>${dated.map((d) => d[1]).sort().at(-1)}</lastmod>`));
