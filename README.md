# Personal Website

Static personal site for Peter Ishak: plain HTML, CSS and JavaScript, no build step.

## Development

```bash
npm run dev   # serves the folder at http://localhost:5173 (python3 -m http.server)
```

## Structure

- `index.html`, `styles.css`, `script.js`: the site
- `assets/`: images and icons used by the page
- `Design/Reference/Profile/`: source profile photos (local only, never in git or the deployed site)
- `Dockerfile`, `nginx.conf`: the production image (nginx serving only `index.html`, `styles.css`, `script.js` and `assets/`)

## Deployment

Production is https://peterishak.dev: the Coolify resource `personal-web` (project `Personal`) on the Hetzner VPS, built from the `Dockerfile` on every push to `main`. Health check: `/healthz`.
