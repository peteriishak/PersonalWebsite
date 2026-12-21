#!/usr/bin/env node
// Writes the parts that pages share, straight into the HTML files:
//   npm run build
//
//   header, newsletter, footer   from partials/, into every page between its @ markers
//   /work/ and /tools/...        whole pages, from site-data.mjs and partials/tools/
//   ?v= on CSS and JS            set from each file's content, so browsers never keep an old one
//   sitemap                      one entry per page
//
// Running it twice changes nothing the second time. Commit what it writes.

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ICONS } from "./icons.mjs";
import { BUILD_LOG, NAV, PROJECTS, TOOLS } from "./site-data.mjs";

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
const entry = ([date, title, text]) => `<li><time datetime="${date}">${month(date)}</time><h3>${esc(title)}</h3><p>${text}</p></li>`;
const footer = fill(read("partials/footer.html"), {
  latest: BUILD_LOG.slice(0, 4).map(entry).join("\n          "),
  older: BUILD_LOG.slice(4).map(entry).join("\n            "),
});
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

const page = ({ url, title, description, og, ogAlt, ld, active, main, styles = "", scripts = "" }) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} | Peter Ishak</title>
  <meta name="description" content="${esc(description)}">
  <meta name="author" content="Peter Ishak">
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

/* ------------------------------------------- the hand-written pages too */

const walk = (dir) => fs.readdirSync(at(dir), { withFileTypes: true }).flatMap((d) => {
  const p = path.posix.join(dir, d.name);
  return d.isDirectory() ? walk(p) : p.endsWith(".html") ? [p] : [];
});
const pages = ["index.html", "404.html", ...["blog", "picks", "me", "work", "tools", "newsletter", "admin"].flatMap(walk)];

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
const urls = ["/", "/work/", "/tools/", ...TOOLS.map((t) => `/tools/${t.slug}/`), "/blog/", "/blog/electronics-homelab/", "/picks/", "/me/"];
const dated = urls.map((u) => [u, touched.has(u) || !old.has(u) ? today : old.get(u)]);
write("pages-sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${dated.map(([u, d]) => `  <url>\n    <loc>https://peterishak.dev${u}</loc>\n    <lastmod>${d}</lastmod>\n  </url>`).join("\n")}
</urlset>
`);
write("sitemap.xml", read("sitemap.xml").replace(/<lastmod>.*?<\/lastmod>/, `<lastmod>${dated.map((d) => d[1]).sort().at(-1)}</lastmod>`));
