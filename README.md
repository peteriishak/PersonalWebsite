# peterishak.dev

Source of [peterishak.dev](https://peterishak.dev), the personal website of Peter Ishak: independent software
developer, digital product designer and electrical engineer, building
[LarkLaunch](https://larklaunch.com), [LarkBeat](https://larkbeat.com), [LarkVeo](https://larkveo.com) and
[Roadmapit](https://roadmapit.xyz).

The pages are plain HTML, CSS and JavaScript with no framework. A small Node server serves them, counts link clicks,
checks links for the link preview tool, keeps the newsletter list in Postgres and runs the private admin panel.
Its only dependency is `pg`.

## Pages

| Page | File | What it is |
| :--- | :--- | :--- |
| Home | `index.html` | Selected work, free tools, about, latest writing, three picks for today, newsletter and contact |
| Work | `work/index.html` | Every product and open source app (generated) |
| Tools | `tools/index.html`, `tools/<slug>/` | Ten free tools for electronics and for the browser (generated) |
| Blog | `blog/index.html`, `blog/<slug>/` | All posts, newest first, with an RSS feed at `blog/rss.xml` |
| Picks | `picks/index.html` | Software, hardware and books, with filters and search. `picks/<slug>/` are generated share pages |
| Me | `me/index.html` | Every link in one place, for social bios |
| Electronics engineering | `ee/index.html`, `ee/<course>/`, `ee/roadmap/`, `ee/library/` | A roadmap of six courses in levels, a library of their books, and interactive circuit theory lessons (generated) |
| Student | `student/index.html` | Interactive maths lessons in Arabic, opened with a student's name. Not linked from the site or listed in search |
| Students | `students/index.html` | Peter's exam practice for EEC 222 (power electronics). Open to anyone with the address, but not linked from the site or listed in search |
| Antennas | `antenna/index.html`, `antenna/<lesson>/`, `antenna/sheet-3/`, `antenna/formulas/` | Interactive lessons on antenna fundamentals and types, with a practice sheet and all formulas (generated). Open to anyone with the address, but not linked from the site or listed in search |
| Admin | `admin/index.html` | Private: overview, analytics, sales, buyer emails, reviews, subscribers and newsletter issues |

## Project structure

```text
.
├── index.html, blog/, picks/, me/, newsletter/, 404.html    Pages written by hand
├── work/, tools/, playbook/, build-log/, ee/, antenna/, picks/<slug>/    Generated pages: don't edit these
├── styles.css, site.css            Styles
├── script.js, track.js             Page behavior and click tracking
├── admin/                          The admin panel
├── student/                        The maths lessons
├── students/                       Peter's exam practice
├── partials/                       Header, footer, newsletter box, and each tool's form
├── scripts/build.mjs               Fills in the partials and writes the generated pages
├── scripts/site-data.mjs           Projects, tools, the playbook and the build log
├── scripts/ee/                     Courses, roadmap, books and lesson text of /ee/, and the pages made from them
├── scripts/antenna/                Lesson text and questions of /antenna/, and the pages made from them
├── scripts/og/build.mjs            Preview cards (1200 x 630) and pick share pages
├── server/                         The Node server: routes, tracking, newsletter, admin, migrations
├── assets/tools/                   One script per tool, plus shared styles and helpers
├── assets/ee/                      The figures and styles of /ee/
├── assets/antenna/                 The figures and styles of /antenna/
├── assets/vendor/                  pdf-lib, pdf.js and qrcode-generator, with their licenses
├── test/                           Server tests, and tests that work out every maths answer again
└── Dockerfile
```

## Running locally

Needs Node 22 or newer:

```bash
npm install
npm run dev
# http://localhost:5173
npm test
```

Without a database everything works except newsletter sign-ups, the subscriber pages and reviews. Settings go in `.env.local`
(never committed) or, on the server, in Coolify:

| Variable | What it does |
| :--- | :--- |
| `DATABASE_URL` | Postgres for the newsletter and the reviews |
| `MIGRATION_DATABASE_URL` | Owner role that creates the tables at start. Falls back to `DATABASE_URL` |
| `ADMIN_PASSWORD` | Password for `/admin/` |
| `STUDENT_NAMES` | Names that open `/student/`, separated by commas. Without it nobody can sign in |
| `WHOP_API_KEY`, `WHOP_ACCOUNT_ID` | The Peter Ishak account on Whop: making checkouts, reading playbook sales once a minute, and the PDF and prompts that buyers get |
| `WHOP_OLD_API_KEY`, `WHOP_OLD_ACCOUNT_ID` | Optional. The account that sold the book until December 2026, only read so that refunds of old sales show up |
| `RESEND_API_KEY`, `SHOP_FROM` | Emails to buyers, for example `LarkLabs <support@example.com>` |
| `POSTHOG_API_KEY` | Personal API key with Query Read access, for the analytics tab |
| `SITE_ENV` | `production` on the live site. Click tracking only reports there |
| `RESEND_API_KEY`, `NEWSLETTER_FROM` | Turn on newsletter sending. Until both are set, issues can only be saved as drafts |
| `NEWSLETTER_REPLY_TO` | Optional reply address |

The newsletter test needs an empty throwaway Postgres in `TEST_DATABASE_URL` and is skipped without one.

## Changing the site

After changing a partial, `scripts/site-data.mjs`, a tool or any style or script, run `npm run build` and commit the
result. It also updates the `?v=` on every file so browsers fetch the new one. To add a project, a tool or a build log
entry, add it to `scripts/site-data.mjs`. A new tool also needs `partials/tools/<slug>.html`, `assets/tools/<slug>.js`
and a drawing in `scripts/icons.mjs`. Then run `npm run og` and `npm run build`.

The build log page lists only the biggest launches and redesigns, newest first.

## The playbook

`/playbook/` sells Lab From Scratch, a PDF, through Whop. The full PDF is not in this repository. The text, projects,
page previews and questions are in `PLAYBOOK` in `scripts/site-data.mjs` and `partials/playbook.html`.

Buyers choose the price, from $0. The lowest card payment, the highest one and the suggested ones are in `server/price.mjs`; run
`npm run build` after changing them. `POST /api/playbook/checkout` checks the price, makes a Whop checkout for exactly that
amount, and the page shows it in place. If that can't load, or without JavaScript, the buyer goes to Whop's own page. Whop
sends people back to `/playbook/thanks/`. With an amount of 0 there is no Whop checkout: the form asks for an email and a note, and the
book goes out with the "Free copy delivery" email. The notes are in `/admin/#sales`. Free copies never count as sales. The Whop key needs permission to create checkouts and plans.

The free sample, 11 pages about building the lab, is `assets/playbook/lab-from-scratch-sample.pdf`, sent by `/api/playbook/sample` so that it is counted. The
sample, the cover, the page previews, the lab levels, the project pictures and everything in `assets/lab/` are made from the
book by its own `source/web.py`. The files in `assets/lab/` share one size and background, and are also used on `/picks/` and in
the lab guide on the blog. They are computer made pictures, not photos.

To show photos of finished projects, put them in `assets/playbook/photos/` and list them in `PLAYBOOK.photos`. The section
appears when there is at least one.

`/admin/#sales` shows visitors, presses on Get the Playbook, checkouts opened, sales, free samples, the average price, what
people chose and the revenue per visitor. Reviews sent from `/playbook/review/` are read in `/admin/` and are not shown on the site.

## The maths lessons

`/student/` teaches the straight line for the third preparatory year (first term): slope, parallel and perpendicular lines, intercepts,
and the equation of a line. The student types a name from `STUDENT_NAMES` and stays signed in for 400 days, counted again
from every visit. The name is a simple door, not a password, so nothing private belongs there. Progress is kept in the browser.

- `unit1.js` and `unit2.js` hold the lessons, `questions.js` makes the exercises with new numbers each time, and `math.js` does the
  arithmetic in exact fractions. `graph.js` and `ui.js` are the shared pieces.
- Maths is written between dollar signs: `$y = {2|3}x + 1$` shows a real fraction and `$m_1$` a small 1.
- After changing an exercise run `npm test`. It makes thousands of questions and works out each answer a second way.

## Peter's exam practice

`/students/` covers four questions from the EEC 222 exam sheets and nothing else. Explanation mode goes through each one step by
step beside the circuit and its curves. Full answer mode is one page to write the whole answer on, then check it or see the model
answer. What is written stays in the browser.

- `questions.js` holds the questions as printed, their explanation and their answers, and `values.js` works out every number from
  what the sheet gives. `check.js` reads answers with their units and names common mistakes.
- `diagrams.js` draws the circuits the way the sheets print them, and the waveforms. Maths is KaTeX, kept in `assets/vendor/katex-0.19.3/`.
- The page itself is `partials/students.html`, written into `students/index.html` by `npm run build`.

## Electronics engineering

`/ee/` is a roadmap through six courses (levels, subcourses, topics), a library of the books behind them, and lessons. Circuit
Theory has its first five lessons; the rest are listed as planned.

- `scripts/ee/data.mjs` holds the courses, subcourses, topics, prerequisites, books and the list of lessons. A subcourse may only
  need subcourses from lower levels. `scripts/ee/pages.mjs` writes the pages. Book chapters stay folded under "Where to read it".
- The covers show old engravings from the Pearson Scott Foresman archive (public domain). `scripts/ee/animals.mjs` lists the animal and
  the source file of each one, and `scripts/ee/ink.sh` turns a scan into a transparent picture in `assets/ee/animals/`. A new course
  or subcourse needs one.
- `scripts/ee/lessons.mjs` holds the text, solved problem and questions of each lesson. Maths goes between dollar signs, with `\cv`,
  `\ci`, `\cp` and `\cq` for the colours of voltage, current, power and charge. Those colours mean nothing else on these pages.
- `assets/ee/figs/<lesson>.js` holds the figures of a lesson. `assets/ee/lib/` has what they share: circuit symbols (`draw.js`),
  graphs (`plot.js`), sliders and goals (`ui.js`), numbers with units (`format.js`) and a circuit solver (`solve.js`).
- To add a lesson: give it a `slug` in `data.mjs`, a small drawing in `art.mjs`, its text in `lessons.mjs` and its figures in `figs/<slug>.js`, add it to `ORDER` in
  `assets/ee/ee.js`, then run `npm run build` and `npm test`.
- The books are references only. Their files stay in `Electronics Engineering/`, which git and the server both leave out.

## Antennas

`/antenna/` explains antenna fundamentals and types in ten lessons, with an interactive figure for every idea, the worked examples,
a practice sheet and a page with all formulas. It reuses the lesson system of `/ee/`.

- `scripts/antenna/lessons.mjs` holds the lessons and `sheet.mjs` the practice sheet. `pages.mjs` writes the pages, with the
  building blocks it shares with `/ee/` in `scripts/ee/blocks.mjs`. A `note` in a lesson marks a place where the slides need care.
- `\cv` is the electric field, `\ci` current and magnetic field, `\cp` power and patterns, `\cq` wavelength and size.
- `assets/antenna/figs/<lesson>.js` holds the figures. `assets/antenna/lib/` has the formulas (`model.js`), polar plots (`polar.js`),
  shapes you can turn (`solid.js`) and moving waves (`field.js`).
- The lecture files stay in `Antenna/`, which git and the server both leave out.

## Link tracking

`server/links.mjs` lists every outbound link. In the HTML a link keeps its real address and carries `data-go="<slug>"`.
When it is clicked, `track.js` switches it to `/go/<slug>`, which records a `link_click` event in PostHog, adds the UTM
tags and redirects:

| Tag | Value |
| :--- | :--- |
| `utm_source` | `peterishak.dev` |
| `utm_medium` | `referral` |
| `utm_campaign` | The page the click came from, such as `me` or `home` |
| `utm_content` | The spot on that page, such as `featured` or `footer` |

To post a tracked link somewhere else, name the place with `from`: `https://peterishak.dev/go/larklaunch?from=x-bio`.

To add a link, add it to `server/links.mjs` and put its `data-go` on the `<a>`. Links without one still open and are
still counted, but get no UTM tags. That is deliberate for Amazon affiliate links, which must stay unchanged.

The Analytics pages in `/admin/` show the results: visits, pages, sources, audience, clicks and who is on the site now.

## Editing picks

`picks/index.html` is the single source of truth for picks. After adding, removing or changing a pick, regenerate
the preview cards and share pages and commit the output:

```bash
npm run og && npm run build
```

The generator renders each card with a headless Chromium: set `OG_CHROME` to a Chrome or
Chromium binary, or it falls back to Playwright's cached headless shell, then `chromium` or `google-chrome` on the
`PATH`. Don't edit files under `assets/og/` or `picks/<slug>/` by hand; they are overwritten on every run.

Why share pages exist: a link like `/picks/#arduino-starter-kit` can't have its own preview card, because crawlers
never see the part after `#`. `/picks/arduino-starter-kit/` is a real URL with that pick's card, and it forwards
visitors to the right spot on the Picks page.

## Writing a blog post

1. Copy `blog/electronics-homelab/` to `blog/<new-slug>/` and replace the content. Keep the
   `<h1>`, the `og:description` meta tag and the SVG in `figure.post-art`: the preview-card generator
   reads them.
2. Add the post to `blog/index.html` (newest first), to `blog/rss.xml`, and to the list of addresses in
   `scripts/build.mjs`.
3. Point the blog card on the home page at the newest post.
4. Run `npm run og` to render the post's preview card, then `npm run build`, and commit the output.

## SEO files

`sitemap.xml` is an index that points to `pages-sitemap.xml`, and `robots.txt` names only the index. `npm run build`
writes `pages-sitemap.xml`. When a page's content changes, name it so its date moves:

```bash
TOUCHED=/blog/,/work/ npm run build
```

## Deployment

The site runs in Docker on my own server. Coolify builds the `Dockerfile` on every push to `main` and swaps containers
once `/healthz` answers. Only the files named in `.dockerignore` reach the image, and the server refuses to serve
anything outside its list of public files. The server adds the tables it needs when it starts, compresses text files,
sets the security headers and forwards `/ingest` to PostHog.

## Fonts

Self-hosted under the SIL Open Font License 1.1: [Geist](https://github.com/vercel/geist-font) and
[IBM Plex Mono](https://github.com/IBM/plex). The maths lessons use [Readex Pro](https://github.com/ThomasJockin/readexpro) and
[STIX Two](https://github.com/stipub/stixfonts).

## License

The code is published so others can read it and learn from it. The photos, artwork, project screenshots and
written content are © Peter Ishak, all rights reserved, and may not be reused without permission.

## Contact

[peterishak.dev](https://peterishak.dev) · [GitHub](https://github.com/peteriishak) ·
[LinkedIn](https://www.linkedin.com/in/peteriishak) · [X](https://x.com/peteriishak)

## Sales and buyer emails

`server/shop.mjs` copies playbook sales from Whop into Postgres every minute, then sends each new buyer the
"Playbook delivery" email with the PDF attached and private download links. Nobody gets the same automatic email twice.
Texts are edited in `/admin/#emails`, where every email and its result is listed. The PDF and the prompts are read from the
Whop lesson when they are needed and are never stored in this repository. A refund turns the download links off.
