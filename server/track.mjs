// Records one "link_click" event in PostHog (project PersonalWebsite, 756507), tied to the same
// anonymous visitor and session as the page views. No IP address is sent or stored.

import { randomUUID } from "node:crypto";

// The public project token, the same one every page on the site carries.
const TOKEN = "phc_tjxj4igQS9c7KKEH4n5bKqQFxz8H4xR3vjUWCfRDXZCK";

// Only the live site reports. Setting POSTHOG_CAPTURE_HOST sends events elsewhere, for testing.
const captureHost = () =>
  process.env.POSTHOG_CAPTURE_HOST ||
  (process.env.VERCEL_ENV === "production" ? "https://us.i.posthog.com" : "");

const BOT =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|embedly|curl|wget|python|axios|node-fetch|go-http|headless|lighthouse|monitor|scan/i;

const header = (req, name) => {
  const v = req.headers[name];
  return Array.isArray(v) ? v[0] : v || "";
};

const visitor = (req) => {
  const name = `ph_${TOKEN}_posthog=`;
  const raw = header(req, "cookie").split("; ").find((c) => c.startsWith(name));
  if (!raw) return {};
  try {
    const data = JSON.parse(decodeURIComponent(raw.slice(name.length)));
    const session = Array.isArray(data.$sesid) ? data.$sesid[1] : undefined;
    return {
      id: typeof data.distinct_id === "string" ? data.distinct_id.slice(0, 200) : undefined,
      session: typeof session === "string" ? session.slice(0, 64) : undefined,
    };
  } catch (_) {
    return {};
  }
};

const device = (ua) =>
  /ipad|tablet/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua))
    ? "Tablet"
    : /mobi|iphone|android/i.test(ua)
      ? "Mobile"
      : "Desktop";

export const isBot = (req) => {
  const ua = header(req, "user-agent");
  const purpose = `${header(req, "sec-purpose")} ${header(req, "purpose")}`;
  return !ua || BOT.test(ua) || /prefetch|prerender/i.test(purpose);
};

/** The page on this site the visitor was on, or null when they came from somewhere else. */
export const refererPath = (req) => {
  try {
    const u = new URL(header(req, "referer"));
    return u.host === header(req, "host") ? u.pathname : null;
  } catch (_) {
    return null;
  }
};

const send = async (event) => {
  const host = captureHost();
  if (!host) return;
  try {
    const res = await fetch(`${host}/i/v0/e/`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(event),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) console.error(`PostHog capture failed: ${res.status}`);
  } catch (err) {
    console.error(`PostHog capture failed: ${err.message}`);
  }
};

/** Vercel finishes work passed to waitUntil after the response, so visitors never wait for it. */
const afterResponse = (promise) => {
  const ctx = globalThis[Symbol.for("@vercel/request-context")]?.get?.();
  if (ctx?.waitUntil) {
    ctx.waitUntil(promise);
    return Promise.resolve();
  }
  return promise;
};

export const recordClick = (req, click) => {
  if (isBot(req)) return Promise.resolve();
  const who = visitor(req);
  return afterResponse(
    send({
      api_key: TOKEN,
      event: "link_click",
      distinct_id: who.id || randomUUID(),
      timestamp: new Date().toISOString(),
      properties: {
        ...click,
        country: header(req, "x-vercel-ip-country") || null,
        device: device(header(req, "user-agent")),
        ...(who.session ? { $session_id: who.session } : {}),
        $process_person_profile: false,
        $geoip_disable: true,
        $ip: null,
      },
    })
  );
};
