// Runs the real server. The database tests need TEST_DATABASE_URL (an empty throwaway Postgres);
// without it they are skipped. Email and sales use a fake Resend and Whop started here, never the real ones.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import { after, before, test } from "node:test";

import { isPublic, readMeta } from "../server/routes/link-preview.mjs";
import { toHtml } from "../server/mail.mjs";
import { MIN, MIN_PAID, dollars, parseAmount } from "../server/price.mjs";
import { fill, firstName, toOrder } from "../server/shop.mjs";

const PORT = 5391;
const BASE = `http://127.0.0.1:${PORT}`;
const DB = process.env.TEST_DATABASE_URL;
const mails = [];
const buyerMails = [];
const events = {};
let failNext = 0;
const PRODUCT = "prod_0ZuHkLJHWmnEx";
const OLD_PRODUCT = "prod_LzwZN6noiOoiL";
const usd = (amount) => ({ currency: "usd", amount });
const payment = (id, extra = {}) => ({
  id, product_id: PRODUCT, status: "paid", user: { name: "sam lee" }, customer_email: `${id}@example.com`, usd_total: usd("4.99"), amount_after_fees: usd("4.40"),
  refunded_amount: usd("0.00"), billing_address: { country: "AU", line1: "1 Private Street" }, user_agent: "Mozilla/5.0 (iPhone)", ip_address: "203.0.113.9", paid_at: new Date().toISOString(), ...extra,
});
let payments = [];
let oldPayments = [];
const checkouts = [];
let whopDown = false;
let whop;
let server;
let resend;
let posthog;
const asked = [];

const call = (path, method = "GET", body, headers = {}) =>
  fetch(BASE + path, { method, redirect: "manual", headers: { ...(body ? { "content-type": "application/json" } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
const from = (ip) => ({ "x-forwarded-for": ip, "sec-fetch-site": "same-origin" });

before(async () => {
  resend = http.createServer((req, res) => {
    let s = "";
    req.on("data", (c) => { s += c; });
    req.on("end", () => {
      if (req.method === "GET") return res.end(JSON.stringify({ last_event: events[req.url.split("/").pop()] || "sent" }));
      const mail = JSON.parse(s);
      if (mail.from.startsWith("Shop")) {
        if (failNext > 0) { failNext -= 1; return res.writeHead(503).end("try later"); }
        buyerMails.push({ ...mail, key: req.headers["idempotency-key"] });
        return res.end(JSON.stringify({ id: `m-${buyerMails.length}` }));
      }
      if (mail.to[0].startsWith("broken")) return res.writeHead(422).end("bad address");
      mails.push({ ...mail, key: req.headers["idempotency-key"] });
      res.end("{}");
    });
  });
  await new Promise((r) => resend.listen(0, "127.0.0.1", r));
  whop = http.createServer((req, res) => {
    const url = new URL(req.url, "http://whop.local");
    if (url.pathname === "/book.pdf") return res.end("%PDF-1.7 the book");
    if (url.pathname === "/code.zip") return res.end("PK the code");
    const old = req.headers.authorization === "Bearer old-key";
    // The old account may only be read, and each key only sees its own account
    if (old && (req.method !== "GET" || url.pathname !== "/payments")) return res.writeHead(403).end();
    if (!old && req.headers.authorization !== "Bearer whop-key") return res.writeHead(401).end();
    if (url.pathname === "/payments" && (url.searchParams.get("account_id") !== (old ? "biz_old" : "biz_test") || url.searchParams.get("product_id") !== (old ? OLD_PRODUCT : PRODUCT))) return res.writeHead(403).end();
    if (req.method === "POST" && url.pathname === "/checkout_configurations") {
      let s = "";
      req.on("data", (c) => { s += c; });
      req.on("end", () => {
        if (whopDown) return res.writeHead(500).end("down");
        const got = JSON.parse(s);
        checkouts.push(got);
        res.end(JSON.stringify({ id: `ch_${checkouts.length}`, purchase_url: `https://whop.com/checkout/ch_${checkouts.length}`, variant: { initial_price: got.variant.initial_price } }));
      });
      return;
    }
    if (url.pathname.startsWith("/course_lessons/")) {
      const at = `http://127.0.0.1:${whop.address().port}`;
      return res.end(JSON.stringify({ attachments: [{ content_type: "application/pdf", url: `${at}/book.pdf` }, { content_type: "application/zip", url: `${at}/code.zip` }] }));
    }
    // Two per page, to prove that every page is read
    const from = Number(url.searchParams.get("after") || 0);
    const list = old ? oldPayments : payments;
    res.end(JSON.stringify({ data: list.slice(from, from + 2), page_info: { has_next_page: from + 2 < list.length, end_cursor: String(from + 2) } }));
  });
  await new Promise((r) => whop.listen(0, "127.0.0.1", r));
  posthog = http.createServer((req, res) => {
    let s = "";
    req.on("data", (c) => { s += c; });
    req.on("end", () => {
      const sql = JSON.parse(s).query.query;
      asked.push(sql);
      const rows = (results) => res.end(JSON.stringify({ results }));
      const day = new Date().toISOString().slice(0, 10);
      if (sql.includes("$exception'")) return res.writeHead(500).end("no such thing");
      if (sql.includes("interval 30 minute")) return rows([[40, "/playbook/", "secret-person", "AU", "Desktop", null, "t.co"], [900, "/", "secret-person", "AU", "Desktop", null, "peterishak.dev"]]);
      if (sql.includes("'link_click'")) return rows([[`${day} 09:30`, "github", "GitHub", "outbound", "github.com", "home", "footer", null, "Mobile", null, "www.google.com", "secret-person"]]);
      if (sql.includes("argMinIf")) return rows([[`${day} 09`, "secret-person", 2, 75, "/", "/playbook/"]]);
      if (sql.includes("$prev_pageview")) return rows([[day, "/", "secret-person", 1, 30, 0.8]]);
      if (sql.includes("group by person_id")) return rows([["secret-person", "2026-12-01"], ["someone-else", "2026-12-01"]]);
      if (sql.includes("$web_vitals")) return rows([[1800, 90, 0.02, 900, 12]]);
      return rows([[`${day} 09`, "/", "secret-person", 1, "AU", "Mobile", null, "www.google.com", null, "Sydney", "Chrome", "Android"], [`${day} 09`, "/playbook/", "secret-person", 1, "AU", "Mobile", null, "peterishak.dev", null, "Sydney", "Chrome", "Android"]]);
    });
  });
  await new Promise((r) => posthog.listen(0, "127.0.0.1", r));
  server = spawn(process.execPath, ["server/index.mjs"], {
    env: {
      PATH: process.env.PATH, PORT, ADMIN_PASSWORD: "test password", STUDENT_NAMES: "Test Student, تجربة", POSTHOG_API_KEY: "ph-key", POSTHOG_API_HOST: `http://127.0.0.1:${posthog.address().port}`, NEWSLETTER_FROM: "Test <a@example.com>", RESEND_API_KEY: "x",
      RESEND_API_URL: `http://127.0.0.1:${resend.address().port}`, NEWSLETTER_GAP_MS: "5",
      SHOP_FROM: "Shop <shop@example.com>", SHOP_EVERY_MS: "150", SHOP_CHECK_AFTER_S: "0", WHOP_API_KEY: "whop-key", WHOP_ACCOUNT_ID: "biz_test", WHOP_OLD_API_KEY: "old-key", WHOP_OLD_ACCOUNT_ID: "biz_old", WHOP_API_URL: `http://127.0.0.1:${whop.address().port}`,
      ...(DB ? { DATABASE_URL: DB, MIGRATION_DATABASE_URL: DB } : {}),
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  await new Promise((done, stop) => { server.stdout.on("data", (d) => String(d).includes("Listening") && done()); server.on("exit", stop); });
});
after(() => { server.kill("SIGKILL"); resend.close(); whop.close(); posthog.close(); });

test("pages load and private files don't", async () => {
  for (const p of ["/", "/work/", "/tools/", "/tools/pdf-toolkit/", "/blog/", "/picks/", "/me/", "/playbook/", "/playbook/review/", "/playbook/thanks/", "/build-log/", "/students/", "/students/app.js", "/ee/", "/ee/roadmap/", "/ee/library/", "/ee/software/", "/ee/circuit-theory/ohms-law/", "/assets/ee/ee.css", "/antenna/", "/antenna/directivity/", "/antenna/sheet-3/", "/antenna/formulas/", "/assets/antenna/antenna.css", "/admin/", "/pages-sitemap.xml"]) assert.equal((await call(p)).status, 200, p);
  for (const p of ["/server/auth.mjs", "/package.json", "/.env.local", "/DevSecrets.txt", "/assets/../package.json", "/assets/%2e%2e/package.json", "/assets/..%2fpackage.json", "/scripts/build.mjs", "/scripts/ee/data.mjs", "/Electronics%20Engineering/", "/Antenna/", "/scripts/antenna/lessons.mjs", "/%73tudent/index.html", "/partials/footer.html", "/%00", "/%zz"]) {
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

test("the lessons ask for a name and remember it", async () => {
  const closed = await call("/student/");
  assert.equal(closed.status, 200);
  assert.equal(closed.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.match(await closed.text(), /id="login"/);
  for (const p of ["/student/index.html", "/student/app.js", "/student//index.html"]) assert.match(await (await call(p)).text(), /id="login"/, p);
  assert.match((await call("/student/student.css")).headers.get("content-type"), /css/);
  assert.equal((await call("/api/student/session", "POST", { name: "someone else" })).status, 401);
  assert.equal((await call("/api/student/session", "POST", { name: ["Test Student"] })).status, 401);
  assert.equal((await call("/api/student/session", "POST", { name: "Test Student" }, { "sec-fetch-site": "cross-site" })).status, 403);
  for (const name of ["  test   STUDENT ", "تجربة"]) {
    const res = await call("/api/student/session", "POST", { name });
    assert.equal(res.status, 200);
    const cookie = res.headers.get("set-cookie");
    assert.match(cookie, /Path=\/student; Max-Age=34560000; SameSite=Lax/);
    const open = await call("/student/", "GET", null, { cookie: cookie.split(";")[0] });
    assert.match(open.headers.get("set-cookie"), /Max-Age=34560000/, "every visit starts the 400 days again");
    assert.match(await open.text(), /app\.js/);
  }
  assert.match(await (await call("/student/", "GET", null, { cookie: "student=nobody" })).text(), /id="login"/);
  assert.match(await (await call("/student/", "GET", null, { cookie: "student=%zz" })).text(), /id="login"/);
});

test("admin needs a password and locks out guessing", async () => {
  for (const p of ["analytics", "subscribers", "subscribers.csv", "issues", "sales", "sales.csv", "emails", "overview"]) assert.equal((await call(`/api/admin/${p}`)).status, 401);
  assert.equal((await call("/api/admin/session", "POST", { password: "test password" }, { "sec-fetch-site": "cross-site" })).status, 403);
  const tries = await Promise.all(Array.from({ length: 8 }, () => call("/api/admin/session", "POST", { password: "no" }, from("8.8.4.4"))));
  assert.ok(tries.every((r) => r.status === 401));
  assert.equal((await call("/api/admin/session", "POST", { password: "test password" }, from("8.8.4.4"))).status, 429);
});

test("analytics answer the owner only, without naming anyone", async () => {
  for (const p of ["analytics?days=30", "live"]) assert.equal((await call(`/api/admin/${p}`)).status, 401, p);
  const signIn = await call("/api/admin/session", "POST", { password: "test password" }, from("203.0.113.77"));
  const cookie = { cookie: signIn.headers.get("set-cookie").split(";")[0] };
  const res = await call("/api/admin/analytics?days=30&tz=Africa/Cairo", "GET", null, cookie);
  assert.equal(res.status, 200);
  const text = await res.text();
  assert.ok(!text.includes("secret-person"), "people are only numbers");
  const got = JSON.parse(text);
  assert.deepEqual(got.missing, ["errors"], "a part that fails doesn't take the others down");
  assert.deepEqual(got.views.map((v) => [v.page, v.source, v.hour, v.os]), [["home", "Google", 9, "Android"], ["playbook", "Google", 9, "Android"]], "moving inside the site keeps the first source");
  assert.equal(got.clicks[0].country, "AU");
  assert.deepEqual(got.visits.map((v) => [v.pages, v.seconds, v.entry, v.exit]), [[2, 75, "home", "playbook"]]);
  assert.deepEqual([got.reading[0].page, got.reading[0].depth, got.vitals.lcp], ["home", 0.8, 1800]);
  assert.deepEqual(got.firsts, [[0, "2026-12-01"]], "only people in the report");
  // Asked again within a minute, PostHog is left alone. A time zone can't carry anything else into the query.
  const before = asked.length;
  await call("/api/admin/analytics?days=30&tz=Africa/Cairo", "GET", null, cookie);
  assert.equal(asked.length, before);
  await call(`/api/admin/analytics?days=9999&tz=${encodeURIComponent("UTC') or 1=1 --")}`, "GET", null, cookie);
  assert.ok(asked.length > before && asked.slice(before).every((q) => !q.includes("1=1") && !q.includes("9999")));
  assert.ok(asked.every((q) => /limit \d+$/.test(q.trim())), "without a limit PostHog only sends 100 rows");
  const live = await (await call("/api/admin/live", "GET", null, cookie)).json();
  assert.deepEqual(live.views.map((v) => [v.ago, v.page, v.person, v.source]), [[40, "playbook", 0, "X"], [900, "home", 0, "Direct"]]);
});

test("pages show pay what you want, with no old price, name or countdown", async () => {
  for (const p of ["/", "/me/", "/playbook/", "/blog/electronics-homelab/"]) {
    const html = await (await call(p)).text();
    assert.ok(!/<!--\/?(sale|regular)-->|\$4\.99|holiday price|data-until|\{\{/.test(html), p);
    assert.ok(html.includes("Lab From Scratch") && html.includes("Pay what you want"), p);
    for (const [, ld] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(ld);
  }
  // The old name stays in one answer, for people who bought it or saw it before
  const book = await (await call("/playbook/")).text();
  assert.equal(book.replace(/<head>[\s\S]*<\/head>/, "").match(/Homelab Playbook/g).length, 1);
  assert.match(book, /within 30 days/);
  assert.ok(!book.includes("id=\"photos\""), "no photo section without photos");
  assert.equal((await call("/go/playbook?at=hero")).headers.get("location"), "/playbook/#get");
});

test("prices are read the way people type them", () => {
  for (const [typed, cents] of [["5", 500], ["$10", 1000], [" 7.5 ", 750], ["7,50", 750], [12.34, 1234], ["", null], ["abc", null], ["-5", null], ["1e3", null], ["5.999", null], [null, null], [{}, null]]) assert.equal(parseAmount(typed), cents, String(typed));
  assert.equal(dollars(500), "$5");
  assert.equal(dollars(1250), "$12.50");
  assert.deepEqual([MIN, MIN_PAID, dollars(MIN)], [0, 100, "$0"]);
});

test("the checkout charges what the buyer chose, and $0 needs a note", async () => {
  const buy = (amount, ip = "5.0.0.1") => call("/api/playbook/checkout", "POST", { amount }, from(ip));
  for (const bad of ["0.50", "0.99", "0", "$0", "", "-10", "501", "free"]) assert.equal((await buy(bad)).status, 400, bad);
  assert.equal(checkouts.length, 0, "nothing reached Whop");
  assert.equal((await call("/api/playbook/checkout", "POST", { amount: "10" }, { "sec-fetch-site": "cross-site" })).status, 403);
  assert.equal((await call("/api/playbook/checkout")).status, 405);

  whopDown = true;
  assert.equal((await buy("10")).status, 502);
  whopDown = false;
  const got = await (await buy("$12.50")).json();
  assert.deepEqual([got.price, got.url], ["$12.50", "https://whop.com/checkout/ch_1"]);
  const sent = checkouts[0];
  assert.deepEqual([sent.variant.initial_price, sent.variant.currency, sent.variant.billing_type, sent.variant.product_id, sent.redirect_url], [12.5, "usd", "one_time", PRODUCT, "https://peterishak.dev/playbook/thanks/"]);
  await buy("12.5", "5.0.0.2");
  assert.equal(checkouts.length, 1, "the same price is reused");

  const plain = await fetch(`${BASE}/api/playbook/checkout`, { method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded", ...from("5.0.0.3") }, body: "amount=5" });
  assert.equal(plain.status, 303);
  assert.equal(plain.headers.get("location"), "https://whop.com/checkout/ch_2");
  const flood = [];
  for (let i = 0; i < 21; i += 1) flood.push((await buy("5", "5.0.0.4")).status);
  assert.equal(flood.at(-1), 429);
});

test("the free sample needs nothing, and is not the whole book", async () => {
  const res = await call("/api/playbook/sample?at=top");
  assert.match(res.headers.get("content-disposition"), /free sample\.pdf"$/);
  const body = Buffer.from(await res.arrayBuffer());
  assert.ok(body.subarray(0, 4).toString() === "%PDF" && body.length < 2000000, "the whole book is about 9 MB");
});

test("buyer emails use safe names, and orders leave private details out", () => {
  for (const [name, shown] of [["sam lee", "Sam"], ["ANNA B", "Anna"], ["José", "José"], ["", "there"], [null, "there"], ["x](https://evil.example)", "there"], ["<b>Al</b>", "there"], ["user_123", "there"]]) assert.equal(firstName(name), shown, String(name));
  assert.equal(fill("Hi {first_name} {unknown}", { name: "sam", token: "t" }), "Hi Sam {unknown}");
  const row = toOrder(payment("pay_1", { usd_total: usd("4.99"), refunded_amount: usd("4.99") }));
  assert.deepEqual(row.slice(0, 9), ["pay_1", "sam lee", "pay_1@example.com", 499, 440, 499, "refunded", "AU", "Mobile"]);
  assert.equal(row[10], null);
  assert.equal(toOrder(payment("pay_2", { usd_total: usd("12.10"), subtotal: usd("10.00") }))[10], 1000);
  assert.equal(toOrder(payment("pay_3", { subtotal: 7.5 }))[10], 750);
  assert.ok(!JSON.stringify(row).includes("Private") && !JSON.stringify(row).includes("203.0"));
  const html = toHtml("# Hi\n\n[Get it](https://e.com/a?b=1&c=2)\n\n1. one\n2. two");
  assert.ok(html.includes("<h1") && html.includes("border-radius:99px") && html.includes('href="https://e.com/a?b=1&amp;c=2"') && html.includes("<ol"));
});

test("a sale is emailed once, tracked, and refunds stop the downloads", { skip: !DB && "TEST_DATABASE_URL is not set" }, async () => {
  const until = async (what, check) => {
    for (let i = 0; i < 100; i += 1) { const got = await check(); if (got) return got; await new Promise((r) => setTimeout(r, 60)); }
    throw new Error(`Timed out: ${what}`);
  };
  const login = await call("/api/admin/session", "POST", { password: "test password" }, from("3.0.0.9"));
  const h = { ...from("3.0.0.9"), cookie: login.headers.get("set-cookie").split(";")[0] };
  const get = async (path) => (await call(`/api/admin/${path}`, "GET", null, h)).json();

  failNext = 0;
  payments = [
    payment("pay_new", { subtotal: usd("4.50") }), payment("pay_two", { user: { name: "Ana" } }), payment("pay_other", { product_id: "prod_other" }), payment("pay_unpaid", { paid_at: null }),
    payment("pay_noemail", { customer_email: null }),
  ];
  // Bought in the old account, before automatic emails were turned on
  oldPayments = [payment("pay_old", { product_id: OLD_PRODUCT, paid_at: "2026-12-22T00:38:10Z" })];
  await until("two emails", () => buyerMails.length >= 2);
  await new Promise((r) => setTimeout(r, 700));
  assert.deepEqual(buyerMails.map((m) => m.to[0]).sort(), ["pay_new@example.com", "pay_two@example.com"]);
  const mail = buyerMails.find((m) => m.to[0] === "pay_new@example.com");
  assert.match(mail.html, /Thank you for buying Lab From Scratch[\s\S]*Hi Sam,/);
  assert.equal(mail.subject, "Thank you! Lab From Scratch is here");
  assert.ok(!mail.text.includes("Homelab"));
  assert.ok(!/\{\w+\}/.test(mail.html + mail.text + mail.subject), "every blank is filled in");
  assert.equal(Buffer.from(mail.attachments[0].content, "base64").toString(), "%PDF-1.7 the book");
  assert.equal(mail.reply_to, "peterishak.dev@gmail.com");

  let sales = await get("sales");
  assert.deepEqual(sales.orders.map((o) => o.id).sort(), ["pay_new", "pay_noemail", "pay_old", "pay_two"]);
  assert.ok(!JSON.stringify(sales).includes("token"));
  assert.equal(sales.orders.find((o) => o.id === "pay_new").price_cents, 450);

  const link = (kind) => { const u = new URL(new RegExp(`https://peterishak\\.dev(/api/playbook/${kind}\\?t=[0-9a-f-]+)`).exec(mail.text)[0]); return u.pathname + u.search; };
  const ua = { ...from("3.0.0.1"), "user-agent": "Mozilla/5.0 Firefox/140.0" };
  const pdf = await call(link("pdf"), "GET", null, ua);
  assert.equal(pdf.headers.get("content-disposition"), 'attachment; filename="Lab From Scratch.pdf"');
  assert.equal(await pdf.text(), "%PDF-1.7 the book");
  assert.equal(await (await call(link("code"), "GET", null, ua)).text(), "PK the code");
  await call(link("pdf"), "GET", null, { ...ua, "user-agent": "SomeScanner bot" });
  for (const bad of ["/api/playbook/pdf", "/api/playbook/pdf?t=abc", "/api/playbook/pdf?t=00000000-0000-4000-8000-000000000000"]) assert.equal((await call(bad, "GET", null, ua)).status, 404, bad);
  sales = await get("sales");
  assert.equal(sales.orders.find((o) => o.id === "pay_new").downloads, 2);

  events["m-1"] = "delivered"; events["m-2"] = "bounced";
  const log = await until("results from Resend", async () => { const e = await get("emails"); return e.log.every((m) => ["delivered", "bounced"].includes(m.status)) && e; });
  const t = log.templates.find((x) => x.key === "playbook");
  assert.deepEqual([t.sent, t.delivered, t.problems], [2, 1, 1]);
  const seen = await get("overview");
  assert.equal(seen.counts.not_emailed, 3);
  assert.ok(["sale", "email", "download"].every((k) => seen.activity.some((a) => a.kind === k)));

  // By hand, with Resend down for one try: it stays queued, and a double click doesn't send two
  failNext = 1;
  const [a, b] = await Promise.all([1, 2].map(() => call("/api/admin/sales/pay_old/email", "POST", { template: "playbook" }, h)));
  assert.ok([a.status, b.status].includes(200));
  assert.equal((await get("emails")).log.filter((m) => m.recipient === "pay_old@example.com").length, 1);
  assert.equal((await get("emails")).log.find((m) => m.recipient === "pay_old@example.com").status, "queued");
  assert.equal((await call("/api/admin/sales/pay_noemail/email", "POST", { template: "playbook" }, h)).status, 409);

  const text = { subject: "Hello {first_name}", body: "# Hi\n\nText", auto: true };
  assert.equal((await call("/api/admin/emails/templates/playbook", "PUT", { ...text, body: "Hi {frist_name}" }, h)).status, 400);
  assert.equal((await call("/api/admin/emails/templates/review", "PUT", text, h)).status, 200);
  assert.equal((await call("/api/admin/emails/templates/nope", "PUT", text, h)).status, 404);
  assert.match((await (await call("/api/admin/emails/templates/preview", "POST", { ...text, body: "<script>x</script>" }, h)).json()).html, /&lt;script&gt;/);
  assert.equal((await call("/api/admin/emails/templates/playbook/test", "POST", { ...text, email: "me@example.com" }, h)).status, 200);
  assert.equal(buyerMails.at(-1).subject, "[Test] Hello Sam");
  const count = buyerMails.length;

  payments[0] = payment("pay_new", { refunded_amount: usd("4.99") });
  await until("the refund", async () => (await get("sales")).orders.find((o) => o.id === "pay_new").status === "refunded");
  assert.equal((await call(link("pdf"), "GET", null, ua)).status, 404);
  assert.equal(buyerMails.length, count, "nothing else was sent");
  assert.match(await (await call("/api/admin/sales.csv", "GET", null, h)).text(), /"pay_new"/);

  oldPayments = [{ ...oldPayments[0], refunded_amount: usd("4.99") }];
  await until("the refund in the old account", async () => (await get("sales")).orders.find((o) => o.id === "pay_old").status === "refunded");
  payments = [];
  oldPayments = [];
});

test("a $0 copy costs a note, is emailed once, and is not a sale", { skip: !DB && "TEST_DATABASE_URL is not set" }, async () => {
  const note = "I teach a class of twelve and we want to build the night light.";
  const ask = (body, ip = "6.0.0.1") => call("/api/playbook/checkout", "POST", { amount: "0", email: "maker@example.com", name: "mona", note, ...body }, from(ip));
  for (const [body, field] of [[{ email: "" }, "email"], [{ email: "not an email" }, "email"], [{ note: "" }, "note"], [{ note: " \u200b short " }, "note"], [{ note: "x".repeat(1001) }, "note"]]) {
    const res = await ask(body);
    assert.deepEqual([res.status, (await res.json()).field], [400, field], JSON.stringify(body).slice(0, 60));
  }
  assert.equal((await ask({ email: "robot@example.com", website: "spam" })).status, 200, "programs think it worked");
  const before = buyerMails.length;
  const opened = checkouts.length;
  assert.deepEqual(await (await ask()).json(), { free: true });
  for (let i = 0; i < 100 && buyerMails.length === before; i += 1) await new Promise((r) => setTimeout(r, 40));
  // The same address again, in capitals: nothing more is sent today
  assert.equal((await ask({ email: "MAKER@example.com" }, "6.0.0.2")).status, 200);
  await new Promise((r) => setTimeout(r, 500));
  const got = buyerMails.slice(before);
  assert.deepEqual(got.map((m) => m.to[0]), ["maker@example.com"]);
  assert.match(got[0].html, /Thank you for your note!<[\s\S]*Hi Mona,/);
  assert.ok(!/buying|bought/.test(got[0].text), "a free copy is not called a purchase");
  assert.equal(Buffer.from(got[0].attachments[0].content, "base64").toString(), "%PDF-1.7 the book");
  assert.equal(checkouts.length, opened, "Whop is not asked");
  const link = new URL(/https:\/\/peterishak\.dev(\/api\/playbook\/code\?t=[0-9a-f-]+)/.exec(got[0].text)[0]);
  assert.equal(await (await call(link.pathname + link.search, "GET", null, from("6.0.0.3"))).text(), "PK the code");

  const plain = await fetch(`${BASE}/api/playbook/checkout`, { method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded", ...from("6.0.0.4") }, body: new URLSearchParams({ amount: "0", email: "plain@example.com", note }) });
  assert.deepEqual([plain.status, plain.headers.get("location")], [303, "/playbook/thanks/"]);
  const flood = [];
  for (let i = 0; i < 6; i += 1) flood.push((await ask({}, "6.0.0.5")).status);
  assert.deepEqual(flood, [200, 200, 200, 200, 200, 429]);

  const login = await call("/api/admin/session", "POST", { password: "test password" }, from("6.0.0.9"));
  const { orders } = await (await call("/api/admin/sales", "GET", null, { ...from("6.0.0.9"), cookie: login.headers.get("set-cookie").split(";")[0] })).json();
  const mine = orders.filter((o) => o.note);
  assert.deepEqual(mine.map((o) => o.email).sort(), ["maker@example.com", "plain@example.com"]);
  assert.ok(mine.every((o) => o.amount_cents === 0 && o.price_cents === 0 && o.id.startsWith("free_")));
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
