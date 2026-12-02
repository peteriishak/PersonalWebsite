# Personal Website

Static personal site for Peter Ishak: plain HTML, CSS and JavaScript, no build step.

## Development

```bash
npm run dev   # serves the folder at http://localhost:5173 (python3 -m http.server)
```

## Structure

- `index.html`, `styles.css`, `script.js`: the site
- `picks/index.html`: the Picks page (software, hardware and books, with affiliate links and per-pick share anchors); its filter, search, share links, and the landing page's daily 3-pick rotation live in `script.js`
- `robots.txt`, `sitemap.xml` (index) and `pages-sitemap.xml`: crawl files, same layout as the Lark Labs sites. Update `lastmod` in `pages-sitemap.xml` (and the index) when a page's content changes
- `assets/`: images and icons used by the page
- `Design/Reference/Profile/`: source profile photos (local only, never in git or the deployed site)
- `Dockerfile`, `nginx.conf`: the production image (nginx serving only the files above and `assets/`)

## Deployment

Production is https://peterishak.dev: the Coolify resource `personal-web` (project `Personal`) on the Hetzner VPS, built from the `Dockerfile` on every push to `main`. Health check: `/healthz`.
