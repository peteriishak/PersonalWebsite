# peterishak.dev

Source of [peterishak.dev](https://peterishak.dev), the personal website of Peter Ishak: independent software
developer, digital product designer and electrical engineer, building
[LarkLaunch](https://larklaunch.com), [LarkBeat](https://larkbeat.com), [LarkVeo](https://larkveo.com) and
[Roadmapit](https://roadmapit.xyz).

The site is plain HTML, CSS and JavaScript. There is no framework and no build step: what is in the repository is what
the browser gets.

## Pages

| Page | File | What it is |
| :--- | :--- | :--- |
| Home | `index.html` | Expertise, selected work, about, experience, the journey timeline, latest writing, three picks for today and contact |
| Blog | `blog/index.html` | All posts, newest first, with an RSS feed at `blog/rss.xml` |
| Blog posts | `blog/<slug>/index.html` | One page per post |
| Picks | `picks/index.html` | Software, hardware and books I use or recommend, with category filters and search |
| Me | `me/index.html` | Every link in one place, for social bios: products, open source, writing and profiles |
| Pick share pages | `picks/<slug>/index.html` | One small page per pick so each can be shared with its own preview card (generated) |

## Project structure

```text
.
├── index.html            Home page
├── styles.css            All styles
├── script.js             Navigation, picks filter and search, today's picks, share links, blog helpers
├── blog/                 Blog index, posts (blog/<slug>/) and the RSS feed
├── picks/                Picks page, plus generated share pages (picks/<slug>/)
├── me/                   Links page and its styles (me.css)
├── assets/
│   ├── art/              Artwork and hero images
│   ├── fonts/            Self-hosted web fonts (woff2)
│   ├── me/               Photo and product icons for the links page
│   ├── og/               Generated link-preview cards (1200 x 630 PNG)
│   └── work/             Project screenshots
├── tools/og/build.mjs    Generator for the preview cards and share pages
├── robots.txt            Crawl rules
├── sitemap.xml           Sitemap index
├── pages-sitemap.xml     Page sitemap
├── vercel.json           Hosting config: build, headers, redirects, PostHog proxy
├── Dockerfile            Previous nginx image (kept for rollback)
└── nginx.conf            Previous nginx configuration (kept for rollback)
```

## Running locally

Any static file server works. With Python 3:

```bash
npm run dev
# serves the folder at http://localhost:5173
```

## Editing picks

`picks/index.html` is the single source of truth for picks. After adding, removing or changing a pick, regenerate
the preview cards and share pages and commit the output:

```bash
npm run og
```

The generator has no npm dependencies. It renders each card with a headless Chromium: set `OG_CHROME` to a Chrome or
Chromium binary, or it falls back to Playwright's cached headless shell, then `chromium` or `google-chrome` on the
`PATH`. Don't edit files under `assets/og/` or `picks/<slug>/` by hand; they are overwritten on every run.

Why share pages exist: a link like `/picks/#arduino-starter-kit` can't have its own preview card, because crawlers
never see the part after `#`. `/picks/arduino-starter-kit/` is a real URL with that pick's card, and it forwards
visitors to the right spot on the Picks page.

## Writing a blog post

1. Copy `blog/how-to-build-a-homelab/` to `blog/<new-slug>/` and replace the content. Keep the
   `<h1>`, the `og:description` meta tag and the SVG in `figure.post-art`: the preview-card generator
   reads them.
2. Add the post to `blog/index.html` (newest first), to `blog/rss.xml`, and to `pages-sitemap.xml`.
3. Point the Writing card on the home page at the newest post.
4. Run `npm run og` to render the post's preview card, and commit the output.

## Journey timeline

The Journey section on the home page lists only the biggest launches, rebuilds and redesigns, taken
from the commit history of each product. Add an entry when something big ships; leave small fixes
out. An entry in the same month as the one before it gets the `is-cont` class, which hides the
repeated date, and the newest entry is the one marked `is-now`.

## SEO files

`sitemap.xml` is an index that points to `pages-sitemap.xml`, and `robots.txt` names only the index. When a page's
content changes, update its `<lastmod>` in `pages-sitemap.xml` and in the index.

## Deployment

The site is hosted on Vercel and deploys on every push to `main`. `vercel.json` copies only the files the site
serves into `dist/`, so nothing else in the repository is public. It also sets the security and cache headers,
redirects folder URLs to their trailing-slash form, and proxies `/ingest` to PostHog so privacy-respecting
analytics aren't dropped by ad blockers.

Until 2026-12-09 the site ran as an nginx container (`Dockerfile`, `nginx.conf`). Those files are kept for now and
can still build and run the site:

```bash
docker build -t peterishak-dev .
docker run --rm -p 8080:80 peterishak-dev
# http://localhost:8080
```

## Fonts

Self-hosted under the SIL Open Font License 1.1: [Geist](https://github.com/vercel/geist-font),
[IBM Plex Mono](https://github.com/IBM/plex) and [Silkscreen](https://fonts.google.com/specimen/Silkscreen).

## License

The code is published so others can read it and learn from it. The photos, artwork, project screenshots and
written content are © Peter Ishak, all rights reserved, and may not be reused without permission.

## Contact

[peterishak.dev](https://peterishak.dev) · [GitHub](https://github.com/peteriishak) ·
[LinkedIn](https://www.linkedin.com/in/peteriishak) · [X](https://x.com/peteriishak)
