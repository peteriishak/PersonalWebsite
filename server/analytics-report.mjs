// Reads the site's traffic from PostHog for /admin/. A report loads twice the chosen period, so the
// page can compare it with the one before. The page views and clicks are needed; everything else
// is a bonus, and a part that fails only leaves its own card empty.

import { json } from "./http.mjs";
import { COUNTED, LINKS, pageName } from "./links.mjs";

const PROJECT = process.env.POSTHOG_PROJECT_ID || "756507";
const API = process.env.POSTHOG_API_HOST || "https://us.posthog.com";
const RANGES = new Set([1, 7, 30, 90, 365]);
const MAX_ROWS = 50000;
const KEEP_MS = 60000;

const timeZone = (tz) => {
  if (!/^[A-Za-z0-9_+-]+(\/[A-Za-z0-9_+-]+){0,2}$/.test(tz || "")) return "UTC";
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return tz;
  } catch (_) {
    return "UTC";
  }
};

// PostHog runs three queries of one project at a time, so more would only wait there and time out.
let running = 0;
const waiting = [];
const query = async (sql) => {
  if (running >= 3) await new Promise((go) => waiting.push(go));
  else running += 1;
  try { return await ask(sql); } finally { if (waiting.length) waiting.shift()(); else running -= 1; }
};
const ask = async (sql) => {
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
        : res.status === 429 ? "PostHog has answered too many questions this hour. Try again in a few minutes."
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

const named = (utm, domain) => {
  if (utm) return friendly(utm);
  if (!domain || domain === "$direct") return "Direct";
  return /(^|\.)peterishak\.dev$/.test(domain) ? null : friendly(domain);
};

const load = async (days, tz) => {
  const since = `timestamp >= toStartOfDay(toTimeZone(now(), '${tz}')) - interval ${days * 2 - 1} day`;
  const local = (what, format) => `formatDateTime(toTimeZone(${what}, '${tz}'), '${format}')`;
  const missing = [];
  const bonus = (part, sql) => query(sql).catch((err) => {
    console.error(`Analytics: no ${part}: ${err.message}`);
    missing.push(part);
    return [];
  });

  const [clicks, views, visits, reading, firsts, vitals, errors] = await Promise.all([
    query(`select ${local("timestamp", "%Y-%m-%d %H:%i")}, properties.link, properties.link_name, properties.kind, properties.destination,
             properties.page, properties.placement, properties.country, properties.device,
             session.$entry_utm_source, session.$entry_referring_domain, toString(person_id)
           from events where event = 'link_click' and ${since}
           order by timestamp desc limit ${MAX_ROWS}`),
    query(`select ${local("timestamp", "%Y-%m-%d %H")}, properties.$pathname, toString(person_id), count(),
             any(properties.$geoip_country_code), any(properties.$device_type),
             any(session.$entry_utm_source), any(session.$entry_referring_domain),
             any(session.$entry_utm_campaign), any(properties.$geoip_city_name), any(properties.$browser), any(properties.$os)
           from events where event = '$pageview' and ${since}
           group by 1, 2, 3 order by 1 desc limit ${MAX_ROWS}`),
    // One row per visit. Leaving a page is counted too, so a visit to one page still has a length.
    bonus("visits", `select ${local("min(timestamp)", "%Y-%m-%d %H")}, toString(any(person_id)), countIf(event = '$pageview'),
             dateDiff('second', min(timestamp), max(timestamp)),
             argMinIf(properties.$pathname, timestamp, event = '$pageview'), argMaxIf(properties.$pathname, timestamp, event = '$pageview')
           from events where event in ('$pageview', '$pageleave') and ${since} and properties.$session_id != ''
           group by properties.$session_id having countIf(event = '$pageview') > 0 order by 1 desc limit ${MAX_ROWS}`),
    // How long each page was open and how far down people got. The next event reports it.
    bonus("reading", `select ${local("timestamp", "%Y-%m-%d")}, properties.$prev_pageview_pathname, toString(person_id), count(),
             sum(least(toFloat(properties.$prev_pageview_duration), 1800)), avg(least(toFloat(properties.$prev_pageview_max_content_percentage), 1))
           from events where event in ('$pageview', '$pageleave') and ${since} and properties.$prev_pageview_pathname != ''
           group by 1, 2, 3 order by 1 desc limit ${MAX_ROWS}`),
    bonus("firsts", `select toString(person_id), ${local("min(timestamp)", "%Y-%m-%d")}
           from events where event = '$pageview' and timestamp >= now() - interval 3 year
           group by person_id having max(timestamp) >= toStartOfDay(toTimeZone(now(), '${tz}')) - interval ${days * 2 - 1} day limit ${MAX_ROWS}`),
    bonus("vitals", `select ${["LCP", "INP", "CLS", "FCP"].map((m) => `quantile(0.75)(toFloat(properties.$web_vitals_${m}_value))`).join(", ")}, count()
           from events where event = '$web_vitals' and timestamp >= now() - interval ${days} day limit 1`),
    bonus("errors", `select toString(properties.$exception_types), toString(properties.$exception_values), any(properties.$pathname), count(),
             count(distinct person_id), ${local("max(timestamp)", "%Y-%m-%d %H:%i")}
           from events where event = '$exception' and timestamp >= now() - interval ${days} day
           group by 1, 2 order by 4 desc limit 20`),
  ]);

  // People become plain numbers here: the page needs to count them, not know who they are.
  const ids = new Map();
  const person = (id) => {
    if (!ids.has(id)) ids.set(id, ids.size);
    return ids.get(id);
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
  const list = (value) => { try { return [JSON.parse(value)].flat().join(", "); } catch (_) { return String(value ?? "").replace(/^\['?|'?\]$/g, ""); } };
  const [lcp, inp, cls, fcp, samples] = vitals[0] || [];

  return {
    days,
    today: new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date()),
    hour: Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23" }).format(new Date())),
    truncated: [clicks, views, visits].some((rows) => rows.length === MAX_ROWS),
    missing,
    links: [
      ...Object.entries(LINKS).map(([slug, l]) => ({ link: slug, name: l.name, destination: new URL(l.url).hostname.replace(/^www\./, "") })),
      ...Object.entries(COUNTED).map(([slug, l]) => ({ link: slug, ...l })),
    ],
    clicks: clicks.map(([at, link, name, kind, destination, page, placement, country, device, utm, domain, id]) => ({
      at, link, name, kind, destination, page, placement, device,
      country: country || homes.get(id) || null, source: source(utm, domain, id), person: person(id),
    })),
    views: views.map(([at, path, id, count, country, device, utm, domain, campaign, city, browser, os]) => ({
      day: at.slice(0, 10), hour: Number(at.slice(11, 13)), page: pageName(path), person: person(id), count, country, device,
      source: source(utm, domain, id), campaign: campaign || null, city: city || null, browser: browser || null, os: os || null,
    })),
    visits: visits.map(([at, id, pages, seconds, entry, exit]) => ({
      day: at.slice(0, 10), hour: Number(at.slice(11, 13)), person: person(id), pages, seconds: Math.max(0, Number(seconds) || 0), entry: pageName(entry), exit: pageName(exit),
    })),
    reading: reading.map(([day, path, id, count, seconds, depth]) => ({ day, page: pageName(path), person: person(id), count, seconds: Number(seconds) || 0, depth: depth === null ? null : Number(depth) })),
    firsts: firsts.filter(([id]) => ids.has(id)).map(([id, day]) => [person(id), day]),
    vitals: samples ? { lcp, inp, cls, fcp, samples } : null,
    errors: errors.map(([type, text, path, count, people, at]) => ({ type: list(type), text: list(text).slice(0, 300), page: pageName(path), count, people, at })),
  };
};

// Several tabs ask for the same report, and one report is seven questions. Keep it for a minute.
const kept = new Map();
const remember = (key, ms, make) => {
  const hit = kept.get(key);
  if (hit && Date.now() - hit.at < ms) return hit.data;
  const data = make();
  kept.set(key, { at: Date.now(), data });
  data.catch(() => kept.delete(key));
  for (const [k, v] of kept) if (Date.now() - v.at > 10 * KEEP_MS) kept.delete(k);
  return data;
};

const answer = async (res, make) => {
  if (!process.env.POSTHOG_API_KEY) return json(res, 503, { error: "POSTHOG_API_KEY is not set on the server." });
  try {
    json(res, 200, await make());
  } catch (err) {
    json(res, 502, {
      error: err.name === "TimeoutError" ? "PostHog took too long to answer. Try again in a minute." : err.message,
    });
  }
};

export const report = (req, res) => {
  const days = RANGES.has(Number(req.query.days)) ? Number(req.query.days) : 30;
  const tz = timeZone(req.query.tz);
  return answer(res, () => remember(`${days} ${tz}`, req.query.fresh ? 5000 : KEEP_MS, () => load(days, tz)));
};

/** Page views of the last half hour, newest first. */
export const live = (req, res) => answer(res, () => remember("live", 20000, async () => {
  const rows = await query(`select dateDiff('second', timestamp, now()), properties.$pathname, toString(person_id), properties.$geoip_country_code,
      properties.$device_type, session.$entry_utm_source, session.$entry_referring_domain
    from events where event = '$pageview' and timestamp >= now() - interval 30 minute order by timestamp desc limit 2000`);
  const ids = new Map();
  return {
    views: rows.map(([ago, path, id, country, device, utm, domain]) => {
      if (!ids.has(id)) ids.set(id, ids.size);
      return { ago: Math.max(0, Number(ago)), page: pageName(path), person: ids.get(id), country, device, source: named(utm, domain) || "Direct" };
    }),
  };
}));
