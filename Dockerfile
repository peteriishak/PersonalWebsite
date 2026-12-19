# Static site: only the files the page needs are copied into the image.
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html styles.css script.js robots.txt sitemap.xml pages-sitemap.xml /usr/share/nginx/html/
COPY assets/ /usr/share/nginx/html/assets/
COPY picks/ /usr/share/nginx/html/picks/
COPY blog/ /usr/share/nginx/html/blog/
COPY me/ /usr/share/nginx/html/me/
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1/healthz || exit 1
