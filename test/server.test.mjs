// Runs the real server. The database tests need TEST_DATABASE_URL (an empty throwaway Postgres);
// without it they are skipped. Email goes to a fake Resend started here, never to the real one.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import { after, before, test } from "node:test";

import { isPublic, readMeta } from "../server/routes/link-preview.mjs";
import { toHtml } from "../server/mail.mjs";
import { onSale, pricing } from "../server/sale.mjs";

const PORT = 5391;
const BASE = `http://127.0.0.1:${PORT}`;
const DB = process.env.TEST_DATABASE_URL;
const mails = [];
let server;
let resend;

const call = (path, method = "GET", body, headers = {}) =>
  fetch(BASE + path, { method, redirect: "manual", headers: { ...(body ? { "content-type": "application/json" } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
const from = (ip) => ({ "x-forwarded-for": ip, "sec-fetch-site": "same-origin" });

before(async () => {
  resend = http.createServer((req, res) => {
    let s = "";
    req.on("data", (c) => { s += c; });
    req.on("end", () => {
      const mail = JSON.parse(s);
      if (mail.to[0].startsWith("broken")) return res.writeHead(422).end("bad address");
      mails.push({ ...mail, key: req.headers["idempotency-key"] });
      res.end("{}");
    });
  });
  await new Promise((r) => resend.listen(0, "127.0.0.1", r));
  server = spawn(process.execPath, ["server/index.mjs"], {
    env: {
      PATH: process.env.PATH, PORT, ADMIN_PASSWORD: "test password", NEWSLETTER_FROM: "Test <a@example.com>", RESEND_API_KEY: "x",
      RESEND_API_URL: `http://127.0.0.1:${resend.address().port}`, NEWSLETTER_GAP_MS: "5",
      ...(DB ? { DATABASE_URL: DB, MIGRATION_DATABASE_URL: DB } : {}),
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  await new Promise((done, stop) => { server.stdout.on("data", (d) => String(d).includes("Listening") && done()); server.on("exit", stop); });
});
after(() => { server.kill("SIGKILL"); resend.close(); });

test("pages load and private files don't", async () => {
  for (const p of ["/", "/work/", "/tools/", "/tools/pdf-toolkit/", "/blog/", "/picks/", "/me/", "/playbook/", "/playbook/review/", "/build-log/", "/admin/", "/pages-sitemap.xml"]) assert.equal((await call(p)).status, 200, p);
  for (const p of ["/server/auth.mjs", "/package.json", "/.env.local", "/DevSecrets.txt", "/assets/../package.json", "/assets/%2e%2e/package.json", "/assets/..%2fpackage.json", "/scripts/build.mjs", "/partials/footer.html", "/%00", "/%zz"]) {
    const res = await new Promise((done) => http.get({ port: PORT, host: "127.0.0.1", path: p }, done));
    assert.equal(res.statusCode, 404, p);
    res.resume();
  }
});

test("addresses without a slash redirect inside the site", async () => {
  assert.equal((await call("/tools?x=1")).headers.get("location"), "/tools/?x=1");
  assert.equal((await call("/analytics/")).headers.get("location"), "/admin/");
  const res = await new Promise((done) => http.get({ port: PORT, host: "127.0.0.1", path: "//tools" }, done));
  assert.ok(!String(res.headers.location || "").startsWith("//"));
  res.resume();
});

test("compression and caching", async () => {
  const res = await call("/styles.css", "GET", null, { "accept-encoding": "br" });
  assert.equal(res.headers.get("content-encoding"), "br");
  assert.match(await res.text(), /:root/);
  assert.equal((await call("/styles.css", "GET", null, { "accept-encoding": "br", "if-none-match": res.headers.get("etag") })).status, 304);
});

test("tracked links add UTM tags and only go to known places", async () => {
  const to = new URL((await call("/go/larklaunch?at=footer")).headers.get("location"));
  assert.equal(to.host, "larklaunch.com");
  assert.equal(to.searchParams.get("utm_source"), "peterishak.dev");
  assert.equal((await call("/go/https:%2F%2Fevil.example")).headers.get("location"), "/");
});

test("link preview refuses private addresses", async () => {
  for (const a of ["127.0.0.1", "10.0.0.5", "172.18.0.2", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "::ffff:10.0.0.1", "fd00::1", "fe80::1", "64:ff9b::a00:1", "2002:7f00:1::"]) assert.equal(isPublic(a), false, a);
  for (const a of ["1.1.1.1", "65.109.128.216", "2606:4700:4700::1111"]) assert.equal(isPublic(a), true, a);
  for (const [i, u] of ["http://127.0.0.1/", "http://localhost/", "http://[::1]/", "http://2130706433/", "http://0x7f.1/", "http://10.0.0.1/", "file:///etc/passwd", "http://example.com:8000/", "http://a:b@example.com/", ""].entries()) {
    const res = await call(`/api/link-preview?url=${encodeURIComponent(u)}`, "GET", null, from(`9.9.9.${i}`));
    assert.ok([400, 422].includes(res.status), `${u} gave ${res.status}`);
  }
});

test("page tags are read safely", () => {
  const m = readMeta(`<title>A &amp; B</title><meta content='Hi "you"' property=og:title><meta property="og:image" content="/i.png"><meta name="twitter:image" content="javascript:alert(1)"><link rel="shortcut icon" href="/f.ico">`, "https://e.com/x/");
  assert.equal(m.title, "A & B");
  assert.equal(m.og.title, 'Hi "you"');
  assert.equal(m.og.image, "https://e.com/i.png");
  assert.equal(m.twitter.image, null);
  assert.equal(m.icon, "https://e.com/f.ico");
});

test("newsletter text can't add its own HTML", () => {
  const html = toHtml('Hi <script>x</script> **bold** [a](https://e.com/"onx) [b](javascript:1)\n\n- one\n- two');
  assert.ok(!html.includes("<script>") && html.includes("<strong>bold</strong>") && html.includes("<li") && !html.includes('href="javascript'));
});

test("admin needs a password and locks out guessing", async () => {
  for (const p of ["analytics", "subscribers", "subscribers.csv", "issues"]) assert.equal((await call(`/api/admin/${p}`)).status, 401);
  assert.equal((await call("/api/admin/session", "POST", { password: "test password" }, { "sec-fetch-site": "cross-site" })).status, 403);
  const tries = await Promise.all(Array.from({ length: 8 }, () => call("/api/admin/session", "POST", { password: "no" }, from("8.8.4.4"))));
  assert.ok(tries.every((r) => r.status === 401));
  assert.equal((await call("/api/admin/session", "POST", { password: "test password" }, from("8.8.4.4"))).status, 429);
});

test("pages show one price, never both", async () => {
  const both = "a <!--sale-->$4.99<!--/sale--><!--regular-->$15<!--/regular--> b <!--sale-->x<!--/sale-->";
  assert.equal(pricing(both, true), "a $4.99 b x");
  assert.equal(pricing(both, false), "a $15 b ");
  for (const p of ["/", "/me/", "/playbook/", "/blog/electronics-homelab/"]) {
    const html = await (await call(p)).text();
    assert.ok(!/<!--\/?(sale|regular)-->/.test(html), p);
    assert.equal(html.includes("$4.99"), onSale(), p);
    for (const [, ld] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(ld);
  }
  assert.equal(new URL((await call("/go/playbook?at=hero")).headers.get("location")).host, "whop.com");
});

test("reviews wait for approval", { skip: !DB && "TEST_DATABASE_URL is not set" }, async () => {
  const send = (body, ip) => call("/api/reviews", "POST", { name: "Sam", rating: "4", body: "Built the night light. <b>Great</b>", ...body }, from(ip));
  for (const [i, bad] of [{ rating: 6 }, { rating: 4.5 }, { rating: "" }, { name: " " }, { name: "x".repeat(61) }, { body: "short" }, { body: "x".repeat(1501) }].entries()) assert.equal((await send(bad, `2.0.0.${i}`)).status, 400, JSON.stringify(bad));
  assert.equal((await call("/api/reviews", "POST", { name: "A", rating: 5, body: "from another site" }, { "sec-fetch-site": "cross-site" })).status, 403);
  assert.equal((await send({ website: "spam" }, "2.0.1.1")).status, 200);
  assert.equal((await send({}, "2.0.1.2")).status, 200);
  assert.equal((await send({ name: "Lee", rating: 1 }, "2.0.1.3")).status, 200);
  const flood = [];
  for (let i = 0; i < 6; i += 1) flood.push((await send({ name: "Flood" }, "2.0.1.4")).status);
  assert.deepEqual(flood, [200, 200, 200, 200, 429, 429]);
  assert.deepEqual(await (await call("/api/reviews")).json(), { count: 0, average: null, reviews: [] });

  assert.equal((await call("/api/admin/reviews")).status, 401);
  const login = await call("/api/admin/session", "POST", { password: "test password" }, from("2.0.1.9"));
  const h = { ...from("2.0.1.9"), cookie: login.headers.get("set-cookie").split(";")[0] };
  const { reviews } = await (await call("/api/admin/reviews", "GET", null, h)).json();
  assert.equal(reviews.length, 6);
  const of = (name) => reviews.find((r) => r.name === name).id;
  assert.equal((await call(`/api/admin/reviews/${of("Sam")}`, "PUT", { status: "public" }, h)).status, 200);
  assert.equal((await call(`/api/admin/reviews/${of("Lee")}`, "PUT", { status: "public" }, h)).status, 200);
  assert.equal((await call(`/api/admin/reviews/${of("Lee")}`, "PUT", { status: "new" }, h)).status, 400);
  const shown = await (await call("/api/reviews")).json();
  assert.deepEqual([shown.count, shown.average], [2, 2.5]);
  assert.ok(!("id" in shown.reviews[0]) && !("status" in shown.reviews[0]));
  assert.equal((await call(`/api/admin/reviews/${of("Lee")}`, "PUT", { status: "hidden" }, h)).status, 200);
  assert.equal((await call(`/api/admin/reviews/${of("Sam")}`, "DELETE", null, h)).status, 200);
  assert.equal((await (await call("/api/reviews")).json()).count, 0);
});

test("newsletter from sign-up to unsubscribe", { skip: !DB && "TEST_DATABASE_URL is not set" }, async () => {
  assert.deepEqual(await (await call("/healthz")).json(), { ok: true, database: true });
  const join = (email, ip, extra = {}) => call("/api/newsletter", "POST", { email, source: "home", ...extra }, from(ip));
  assert.equal((await join("nope", "1.0.0.1")).status, 400);
  assert.equal((await join("a@example.com", "1.0.0.2")).status, 200);
  assert.equal((await join("A@Example.com", "1.0.0.3")).status, 200);
  assert.equal((await join("bot@example.com", "1.0.0.4", { website: "spam" })).status, 200);
  assert.equal((await join("broken@example.com", "1.0.0.5")).status, 200);
  assert.equal((await call("/api/newsletter", "POST", { email: "x@example.com" }, { "sec-fetch-site": "cross-site" })).status, 403);
  const flood = [];
  for (let i = 0; i < 8; i += 1) flood.push((await join(`f${i}@example.com`, "1.0.0.6")).status);
  assert.deepEqual(flood, [200, 200, 200, 200, 200, 200, 429, 429]);

  const login = await call("/api/admin/session", "POST", { password: "test password" }, from("1.0.0.9"));
  assert.equal(login.status, 200);
  const h = { ...from("1.0.0.9"), cookie: login.headers.get("set-cookie").split(";")[0] };
  const list = await (await call("/api/admin/subscribers", "GET", null, h)).json();
  assert.equal(list.counts.active, 8);
  assert.ok(!list.subscribers.some((s) => s.email === "bot@example.com" || s.token));
  assert.match(await (await call("/api/admin/subscribers.csv", "GET", null, h)).text(), /"a@example\.com","active","home"/);

  const { id } = await (await call("/api/admin/issues", "POST", { subject: "First", body: "Hello **you**" }, h)).json();
  assert.equal((await call(`/api/admin/issues/${id}/test`, "POST", { email: "me@example.com" }, h)).status, 200);
  assert.equal(mails.pop().subject, "[Test] First");
  // Two sends at once must still reach each person once
  const sends = await Promise.all([1, 2].map(() => call(`/api/admin/issues/${id}/send`, "POST", {}, h)));
  assert.deepEqual(sends.map((r) => r.status).sort(), [202, 409]);
  let issue;
  for (let i = 0; i < 100 && issue?.status !== "sent"; i += 1) {
    await new Promise((r) => setTimeout(r, 50));
    issue = (await (await call("/api/admin/issues", "GET", null, h)).json()).issues[0];
  }
  assert.deepEqual([issue.status, issue.delivered, issue.failed], ["sent", 7, 1]);
  assert.equal(new Set(mails.map((m) => m.to[0])).size, 7);
  assert.equal(mails.length, 7);
  assert.equal((await call(`/api/admin/issues/${id}`, "PUT", { subject: "x", body: "y" }, h)).status, 409);
  assert.equal((await call(`/api/admin/issues/${id}`, "DELETE", null, h)).status, 409);

  const leave = new URL(mails.find((m) => m.to[0] === "a@example.com").headers["List-Unsubscribe"].slice(1, -1));
  // Mail apps post a form from another site
  const gone = await fetch(BASE + leave.pathname + leave.search, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "sec-fetch-site": "cross-site" }, body: "List-Unsubscribe=One-Click" });
  assert.equal(gone.status, 200);
  assert.equal((await call("/api/unsubscribe?t=abc", "POST")).status, 400);
  const later = await (await call("/api/admin/subscribers", "GET", null, h)).json();
  assert.deepEqual([later.counts.active, later.counts.left], [7, 1]);
  assert.equal((await join("a@example.com", "1.0.0.7")).status, 200);
  assert.equal((await (await call("/api/admin/subscribers", "GET", null, h)).json()).counts.active, 8);
  assert.equal((await call(`/api/admin/subscribers/${later.subscribers[0].id}`, "DELETE", null, h)).status, 200);
});
