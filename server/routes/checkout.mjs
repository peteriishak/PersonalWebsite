// POST /api/playbook/checkout { amount }: makes a Whop checkout for the price the buyer chose. The page shows
// it in place. Without JavaScript the form is sent the normal way and the buyer goes to Whop's own page.
// With an amount of 0 it also needs { email, note }, and the book goes out by email without a checkout.
//
// GET /api/playbook/sample: the free sample, no email needed. Both are counted in PostHog.

import fs from "node:fs";

import { clientIp, fail, json, rateLimit, sameOrigin } from "../http.mjs";
import { slugify } from "../links.mjs";
import { MAX, MIN_PAID, dollars, parseAmount } from "../price.mjs";
import { canMailBuyers, createCheckout, giveFree, salesConnected } from "../shop.mjs";
import { isBot, recordClick } from "../track.mjs";
import { cleanEmail } from "./newsletter.mjs";

const allow = rateLimit(20, 10 * 60000);
const HELP = "Write to peterishak.dev@gmail.com and I'll sort it out.";

const allowFree = rateLimit(5, 60 * 60000);
// Every free copy is an email with an attachment to an address nobody has checked, so there is a limit for the whole day too
const allowFreeToday = rateLimit(200, 24 * 60 * 60000);
// Control characters and the marks that flip or hide text have no place in a name or a note
const clean = (value) => String(value ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, " ").trim();

const free = async (req, res) => {
  const wantsJson = String(req.headers["content-type"]).includes("json");
  const done = () => (wantsJson ? json(res, 200, { free: true }) : res.writeHead(303, { Location: "/playbook/thanks/" }).end());
  const no = (field, error) => json(res, 400, { error, field });
  // People never see this field. Programs that fill in every field do.
  if (req.body.website) return done();

  const email = cleanEmail(req.body.email);
  const name = clean(req.body.name).replace(/\s+/g, " ").slice(0, 60);
  const note = clean(req.body.note).replace(/\n{3,}/g, "\n\n");
  if (!email) return no("email", "Add the email the book should go to.");
  if (note.length < 10) return no("note", "Leave me a short note first. One sentence is enough.");
  if (note.length > 1000) return no("note", "That's a bit long. Keep the note under 1,000 characters.");
  if (!allowFree(clientIp(req))) throw fail(429, "That's a lot of copies. Wait an hour, then try again.");
  if (!canMailBuyers()) throw fail(503, `I can't send free copies right now. ${HELP}`);
  if (!allowFreeToday("all")) throw fail(429, `A lot of free copies went out today. Try again tomorrow. ${HELP}`);

  await giveFree({ email, name, note, userAgent: req.headers["user-agent"] });
  recordClick(req, { link: "playbook-free", link_name: "Free copy for a note", kind: "download", destination: "Email", page: "playbook", placement: "price", amount: 0 });
  return done();
};

export const checkout = async (req, res) => {
  if (req.method !== "POST") return json(res, 405, { error: "Not allowed." });
  if (!sameOrigin(req)) return json(res, 403, { error: "Not allowed." });
  const cents = parseAmount(req.body?.amount);
  if (cents === null) throw fail(400, "Enter a price in dollars, for example 10.");
  if (cents === 0) return free(req, res);
  if (cents < MIN_PAID) throw fail(400, `Card payments start at ${dollars(MIN_PAID)}. You can also choose $0 and leave a note.`);
  if (cents > MAX) throw fail(400, `That's very kind, but the checkout stops at ${dollars(MAX)}.`);
  if (!allow(clientIp(req))) throw fail(429, "That's a lot of tries. Wait ten minutes, then try again.");
  if (!salesConnected()) throw fail(503, `The checkout isn't available right now. ${HELP}`);

  let made;
  try {
    made = await createCheckout(cents);
  } catch (err) {
    console.error("Checkout not created:", err.message);
    throw fail(502, `The checkout didn't open. Try again in a minute. ${HELP}`);
  }
  recordClick(req, {
    link: "playbook", link_name: "Playbook checkout", kind: "outbound", destination: "whop.com", page: "playbook",
    placement: slugify(req.body.placement) || "price", amount: cents / 100,
  });
  if (String(req.headers["content-type"]).includes("json")) return json(res, 200, { id: made.id, url: made.url, amount: cents / 100, price: dollars(cents) });
  return res.writeHead(303, { Location: made.url }).end();
};

const SAMPLE = new URL("../../assets/playbook/lab-from-scratch-sample.pdf", import.meta.url);

export const sample = (req, res) => {
  if (!["GET", "HEAD"].includes(req.method)) return json(res, 405, { error: "Not allowed." });
  const body = fs.readFileSync(SAMPLE);
  if (req.method === "GET" && !isBot(req)) {
    recordClick(req, { link: "playbook-sample", link_name: "Free sample", kind: "download", destination: "PDF", page: "playbook", placement: slugify(req.query.at) || "link" });
  }
  res.writeHead(200, { "Content-Type": "application/pdf", "Content-Length": body.length, "Content-Disposition": 'attachment; filename="Lab From Scratch - free sample.pdf"' });
  res.end(req.method === "HEAD" ? undefined : body);
};
