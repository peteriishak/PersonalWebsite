# The site and its server. Only what the server needs is copied in.
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY server/ server/
COPY index.html 404.html styles.css site.css script.js track.js robots.txt sitemap.xml pages-sitemap.xml ./
COPY assets/ assets/
COPY picks/ picks/
COPY blog/ blog/
COPY me/ me/
COPY work/ work/
COPY tools/ tools/
COPY newsletter/ newsletter/
COPY playbook/ playbook/
COPY build-log/ build-log/
COPY admin/ admin/
COPY student/ student/
COPY students/ students/
COPY ee/ ee/
COPY antenna/ antenna/
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:3000/healthz || exit 1
CMD ["node", "server/index.mjs"]
