// POST /api/playbook/checkout { amount }: makes a Whop checkout for the price the buyer chose. The page shows
// it in place. Without JavaScript the form is sent the normal way and the buyer goes to Whop's own page.
//
// GET /api/playbook/sample: the free sample, no email needed. Both are counted in PostHog.

import fs from "node:fs";

import { clientIp, fail, json, rateLimit, sameOrigin } from "../http.mjs";
import { slugify } from "../links.mjs";
import { MAX, MIN, dollars, parseAmount } from "../price.mjs";
import { createCheckout, salesConnected } from "../shop.mjs";
import { isBot, recordClick } from "../track.mjs";

const allow = rateLimit(20, 10 * 60000);
const HELP = "Write to peterishak.dev@gmail.com and I'll sort it out.";

export const checkout = async (req, res) => {
  if (req.method !== "POST") return json(res, 405, { error: "Not allowed." });
  if (!sameOrigin(req)) return json(res, 403, { error: "Not allowed." });
  const cents = parseAmount(req.body?.amount);
  if (cents === null) throw fail(400, "Enter a price in dollars, for example 10.");
  if (cents < MIN) throw fail(400, `The lowest price is ${dollars(MIN)}.`);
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
