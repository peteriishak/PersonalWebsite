// The private side of /analytics. POST signs in, DELETE signs out, GET returns the numbers.

import {
  checkPassword, clearFailures, endedSessionCookie, isLockedOut, isSignedIn, newSessionCookie,
  noteFailure, passwordIsSet,
} from "../server/auth.mjs";
import { LINKS, pageName } from "../server/links.mjs";

const PROJECT = process.env.POSTHOG_PROJECT_ID || "756507";
const API = process.env.POSTHOG_API_HOST || "https://us.posthog.com";
const RANGES = new Set([1, 7, 30, 90]);
const MAX_ROWS = 20000;

const json = (res, status, data) => {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
};

const timeZone = (tz) => {
  if (!/^[A-Za-z0-9_+-]+(\/[A-Za-z0-9_+-]+){0,2}$/.test(tz || "")) return "UTC";
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return tz;
  } catch (_) {
    return "UTC";
  }
};

const query = async (sql) => {
  const res = await fetch(`${API}/api/projects/${PROJECT}/query/`, {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.POSTHOG_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ query: { kind: "HogQLQuery", query: sql }, refresh: "force_blocking" }),
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) {
    console.error(`PostHog query failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
    throw new Error(
      res.status === 401 || res.status === 403
        ? "PostHog refused the key. Check that POSTHOG_API_KEY is a personal API key with Query Read access to the PersonalWebsite project."
        : `PostHog returned an error (${res.status}). Try again in a minute.`
    );
  }
  return (await res.json()).results || [];
};

const report = async (days, tz) => {
  const since = `timestamp >= toStartOfDay(toTimeZone(now(), '${tz}')) - interval ${days - 1} day`;
  const local = `formatDateTime(toTimeZone(timestamp, '${tz}'), '%Y-%m-%d %H:%i')`;

  const [clicks, views] = await Promise.all([
    query(`select ${local}, properties.link, properties.link_name, properties.kind, properties.destination,
             properties.page, properties.placement, properties.country, properties.device,
             session.$entry_utm_source, session.$entry_referring_domain, toString(person_id)
           from events where event = 'link_click' and ${since}
           order by timestamp desc limit ${MAX_ROWS}`),
    query(`select formatDateTime(toTimeZone(timestamp, '${tz}'), '%Y-%m-%d'), properties.$pathname, toString(person_id), count()
           from events where event = '$pageview' and ${since}
           group by 1, 2, 3 order by 1 desc limit ${MAX_ROWS}`),
  ]);

  // People become plain numbers here: the page needs to count them, not know who they are.
  const ids = new Map();
  const person = (id) => {
    if (!ids.has(id)) ids.set(id, ids.size);
    return ids.get(id);
  };
  const source = (utm, domain) =>
    utm || (!domain || domain === "$direct" ? "Direct" : domain.replace(/^www\./, ""));

  return {
    days,
    today: new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date()),
    truncated: clicks.length === MAX_ROWS || views.length === MAX_ROWS,
    links: Object.entries(LINKS).map(([slug, l]) => ({
      link: slug, name: l.name, destination: new URL(l.url).hostname.replace(/^www\./, ""),
    })),
    clicks: clicks.map(([at, link, name, kind, destination, page, placement, country, device, utm, domain, id]) => ({
      at, link, name, kind, destination, page, placement, country, device,
      source: source(utm, domain), person: person(id),
    })),
    views: views.map(([day, path, id, count]) => ({ day, page: pageName(path), person: person(id), count })),
  };
};

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");

  if (req.method === "POST" || req.method === "DELETE") {
    const site = req.headers["sec-fetch-site"];
    if (site && site !== "same-origin") return json(res, 403, { error: "Not allowed." });
  }

  if (req.method === "POST") {
    if (!passwordIsSet()) return json(res, 503, { error: "Set ANALYTICS_PASSWORD in Vercel, then redeploy." });
    const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "local").split(",")[0].trim();
    if (isLockedOut(ip)) return json(res, 429, { error: "Too many wrong tries. Wait 15 minutes, then try again." });
    let given;
    try {
      given = req.body?.password;
    } catch (_) {}
    if (!checkPassword(given)) {
      noteFailure(ip);
      await new Promise((r) => setTimeout(r, 800));
      return json(res, 401, { error: "That password is not right." });
    }
    clearFailures(ip);
    res.setHeader("Set-Cookie", newSessionCookie());
    return json(res, 200, { ok: true });
  }

  if (req.method === "DELETE") {
    res.setHeader("Set-Cookie", endedSessionCookie());
    return json(res, 200, { ok: true });
  }

  if (req.method !== "GET") return json(res, 405, { error: "Not allowed." });
  if (!isSignedIn(req)) return json(res, 401, { error: "Sign in first." });
  if (!process.env.POSTHOG_API_KEY) return json(res, 503, { error: "Set POSTHOG_API_KEY in Vercel, then redeploy." });

  const days = RANGES.has(Number(req.query.days)) ? Number(req.query.days) : 30;
  try {
    json(res, 200, await report(days, timeZone(req.query.tz)));
  } catch (err) {
    json(res, 502, {
      error: err.name === "TimeoutError" ? "PostHog took too long to answer. Try again in a minute." : err.message,
    });
  }
}
