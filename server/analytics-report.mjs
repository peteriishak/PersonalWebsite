// Reads clicks and page views from PostHog for the Analytics tab in /admin/. It loads twice the
// chosen period, so the page can compare it with the one before.

import { json } from "./http.mjs";
import { COUNTED, LINKS, pageName } from "./links.mjs";

const PROJECT = process.env.POSTHOG_PROJECT_ID || "756507";
const API = process.env.POSTHOG_API_HOST || "https://us.posthog.com";
const RANGES = new Set([1, 7, 30, 90]);
const MAX_ROWS = 20000;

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

// Apps and short links report odd names. Show the one people know.
const SITES = [
  [/^(t\.co|x|x\.com|twitter|twitter\.com|com\.twitter\.android)$/, "X"],
  [/(^|\.)linkedin\.|^linkedin$|^lnkd\.in$/, "LinkedIn"],
  [/(^|\.)google\.[a-z.]+$|googlequicksearchbox/, "Google"],
  [/(^|\.)bing\.com$/, "Bing"],
  [/(^|\.)duckduckgo\./, "DuckDuckGo"],
  [/(^|\.)github\.com$|^github$/, "GitHub"],
  [/(^|\.)medium\.com$|^medium$/, "Medium"],
  [/(^|\.)reddit\.|^reddit$/, "Reddit"],
  [/(^|\.)youtube\.|^youtu\.be$/, "YouTube"],
  [/(^|\.)facebook\./, "Facebook"],
  [/(^|\.)instagram\./, "Instagram"],
];
const friendly = (name) => SITES.find(([test]) => test.test(name.toLowerCase()))?.[1] || name.replace(/^www\./, "");

const load = async (days, tz) => {
  const since = `timestamp >= toStartOfDay(toTimeZone(now(), '${tz}')) - interval ${days * 2 - 1} day`;
  const local = `formatDateTime(toTimeZone(timestamp, '${tz}'), '%Y-%m-%d %H:%i')`;

  const [clicks, views] = await Promise.all([
    query(`select ${local}, properties.link, properties.link_name, properties.kind, properties.destination,
             properties.page, properties.placement, properties.country, properties.device,
             session.$entry_utm_source, session.$entry_referring_domain, toString(person_id)
           from events where event = 'link_click' and ${since}
           order by timestamp desc limit ${MAX_ROWS}`),
    query(`select formatDateTime(toTimeZone(timestamp, '${tz}'), '%Y-%m-%d'), properties.$pathname, toString(person_id), count(),
             any(properties.$geoip_country_code), any(properties.$device_type),
             any(session.$entry_utm_source), any(session.$entry_referring_domain),
             any(session.$entry_utm_campaign), any(properties.$geoip_city_name), any(properties.$browser)
           from events where event = '$pageview' and ${since}
           group by 1, 2, 3 order by 1 desc limit ${MAX_ROWS}`),
  ]);

  // People become plain numbers here: the page needs to count them, not know who they are.
  const ids = new Map();
  const person = (id) => {
    if (!ids.has(id)) ids.set(id, ids.size);
    return ids.get(id);
  };
  const named = (utm, domain) => {
    if (utm) return friendly(utm);
    if (!domain || domain === "$direct") return "Direct";
    return /(^|\.)peterishak\.dev$/.test(domain) ? null : friendly(domain);
  };
  // Someone moving between pages here still came from wherever they first arrived
  const arrived = new Map();
  for (const v of views) {
    const name = named(v[6], v[7]);
    if (name && (!arrived.has(v[2]) || arrived.get(v[2]) === "Direct")) arrived.set(v[2], name);
  }
  const source = (utm, domain, id) => named(utm, domain) || arrived.get(id) || "Direct";

  // Clicks are counted without an address, so their country comes from the same person's page views.
  const homes = new Map(views.filter((v) => v[4]).map((v) => [v[2], v[4]]));

  return {
    days,
    today: new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date()),
    truncated: clicks.length === MAX_ROWS || views.length === MAX_ROWS,
    links: [
      ...Object.entries(LINKS).map(([slug, l]) => ({ link: slug, name: l.name, destination: new URL(l.url).hostname.replace(/^www\./, "") })),
      ...Object.entries(COUNTED).map(([slug, l]) => ({ link: slug, ...l })),
    ],
    clicks: clicks.map(([at, link, name, kind, destination, page, placement, country, device, utm, domain, id]) => ({
      at, link, name, kind, destination, page, placement, device,
      country: country || homes.get(id) || null, source: source(utm, domain, id), person: person(id),
    })),
    views: views.map(([day, path, id, count, country, device, utm, domain, campaign, city, browser]) => ({
      day, page: pageName(path), person: person(id), count, country, device, source: source(utm, domain, id),
      campaign: campaign || null, city: city || null, browser: browser || null,
    })),
  };
};

export const report = async (req, res) => {
  if (!process.env.POSTHOG_API_KEY) return json(res, 503, { error: "POSTHOG_API_KEY is not set on the server." });
  const days = RANGES.has(Number(req.query.days)) ? Number(req.query.days) : 30;
  try {
    json(res, 200, await load(days, timeZone(req.query.tz)));
  } catch (err) {
    json(res, 502, {
      error: err.name === "TimeoutError" ? "PostHog took too long to answer. Try again in a minute." : err.message,
    });
  }
};
