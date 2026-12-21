// GET /api/link-preview?url=...: reads a public page's title, description and image for the
// Link Preview tool. Visitors choose the address, so this must never reach anything private:
// every address is resolved first, checked, and the connection is pinned to the checked result.

import dns from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import net from "node:net";

import { clientIp, fail, json, rateLimit } from "../http.mjs";

const MAX_BYTES = 768 * 1024;
const MAX_REDIRECTS = 5;
const TIMEOUT = 8000;
const allow = rateLimit(20, 60000);

const blocked = new net.BlockList();
for (const [range, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
]) blocked.addSubnet(range, bits, "ipv4");

/** Only plain public IPv4, or IPv6 from the global range without the parts that wrap an IPv4 address. */
export const isPublic = (address) => {
  if (net.isIPv4(address)) return !blocked.check(address, "ipv4");
  if (!net.isIPv6(address)) return false;
  const global = new net.BlockList();
  global.addSubnet("2000::", 3, "ipv6");
  const wrapped = new net.BlockList();
  for (const [range, bits] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16]]) wrapped.addSubnet(range, bits, "ipv6");
  return global.check(address, "ipv6") && !wrapped.check(address, "ipv6");
};

const parseUrl = (value, base) => {
  let url;
  try {
    url = new URL(value, base);
  } catch (_) {
    throw fail(400, "That does not look like a web address.");
  }
  if (!/^https?:$/.test(url.protocol)) throw fail(400, "Only http and https addresses work here.");
  if (url.port || url.username || url.password) throw fail(400, "Addresses with a port or a login are not supported.");
  return url;
};

const resolve = async (hostname) => {
  const host = hostname.replace(/^\[|\]$/g, "");
  let found;
  try {
    found = net.isIP(host) ? [{ address: host, family: net.isIP(host) }] : await dns.lookup(host, { all: true });
  } catch (_) {
    throw fail(422, `${host} could not be found. Check the spelling.`);
  }
  if (!found.length || !found.every((a) => isPublic(a.address))) throw fail(400, "That address is not on the public web.");
  return found.find((a) => a.family === 4) || found[0];
};

const get = (url, target, deadline) =>
  new Promise((done, stop) => {
    const lib = url.protocol === "https:" ? https : http;
    const req = lib.get(url, {
      agent: false,
      lookup: (_host, options, cb) =>
        options.all ? cb(null, [target]) : cb(null, target.address, target.family),
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; LinkPreviewTool/1.0)",
        accept: "text/html,application/xhtml+xml",
        "accept-encoding": "identity",
      },
    });
    const timer = setTimeout(() => req.destroy(fail(504, "That page took too long to answer.")), Math.max(1, deadline - Date.now()));
    req.on("close", () => clearTimeout(timer));
    req.on("error", (err) => stop(err.status ? err : fail(502, "That page could not be reached.")));
    req.on("response", (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        done({ redirect: res.headers.location });
        return res.destroy();
      }
      if (!/html|xml/i.test(res.headers["content-type"] || "text/html")) {
        done({ status: res.statusCode, html: "", notHtml: res.headers["content-type"] });
        return res.destroy();
      }
      const chunks = [];
      let size = 0;
      const finish = () => done({ status: res.statusCode, html: Buffer.concat(chunks).toString("utf8") });
      res.on("data", (chunk) => {
        chunks.push(chunk);
        size += chunk.length;
        if (size > MAX_BYTES) { finish(); res.destroy(); }
      });
      res.on("end", finish);
      res.on("error", () => finish());
    });
  });

const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", mdash: "\u2014", ndash: "\u2013", hellip: "\u2026", rsquo: "\u2019", lsquo: "\u2018", rdquo: "\u201d", ldquo: "\u201c" };
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]+);/gi, (all, code) => {
    if (code[0] !== "#") return NAMED[code.toLowerCase()] ?? all;
    const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
  }).replace(/\s+/g, " ").trim();

const attributes = (tag) => {
  const out = {};
  for (const m of tag.matchAll(/([a-z][\w:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)) {
    out[m[1].toLowerCase()] ??= decode(m[2] ?? m[3] ?? m[4] ?? "");
  }
  return out;
};

export const readMeta = (html, base) => {
  const page = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, "");
  const meta = {};
  for (const [tag] of page.matchAll(/<meta\b[^>]*>/gi)) {
    const a = attributes(tag);
    const name = (a.property || a.name || "").toLowerCase();
    if (name && a.content && !(name in meta)) meta[name] = a.content.slice(0, 1000);
  }
  const links = [...page.matchAll(/<link\b[^>]*>/gi)].map(([tag]) => attributes(tag));
  const web = (value) => {
    try {
      const u = new URL(value, base);
      return value && /^https?:$/.test(u.protocol) ? u.href : null;
    } catch (_) {
      return null;
    }
  };
  const rel = (re) => links.find((l) => re.test(l.rel || "") && l.href)?.href;
  return {
    title: decode(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(page)?.[1] || "").slice(0, 500),
    description: meta.description || "",
    canonical: web(rel(/^canonical$/i)),
    icon: web(rel(/\bicon\b/i)) || web("/favicon.ico"),
    og: {
      title: meta["og:title"] || "", description: meta["og:description"] || "", image: web(meta["og:image"]),
      type: meta["og:type"] || "", siteName: meta["og:site_name"] || "", url: meta["og:url"] || "",
      imageWidth: meta["og:image:width"] || "", imageHeight: meta["og:image:height"] || "", imageAlt: meta["og:image:alt"] || "",
    },
    twitter: {
      card: meta["twitter:card"] || "", title: meta["twitter:title"] || "",
      description: meta["twitter:description"] || "", image: web(meta["twitter:image"] || meta["twitter:image:src"]),
    },
  };
};

export default async function handler(req, res) {
  if (req.method !== "GET") return json(res, 405, { error: "Not allowed." });
  if (!allow(clientIp(req))) return json(res, 429, { error: "That is a lot of links. Wait a minute, then try again." });
  const given = String(req.query.url || "").trim();
  if (!given || given.length > 2000) return json(res, 400, { error: "Paste a web address first." });

  let url = parseUrl(/^[a-z][a-z0-9+.-]*:\/\//i.test(given) ? given : `https://${given}`);
  const deadline = Date.now() + TIMEOUT;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const page = await get(url, await resolve(url.hostname), deadline);
    if (page.redirect) {
      url = parseUrl(page.redirect, url);
      continue;
    }
    if (page.notHtml) throw fail(422, `That address is a file (${page.notHtml.split(";")[0].slice(0, 60)}), not a web page.`);
    return json(res, 200, { url: url.href, host: url.hostname.replace(/^www\./, ""), status: page.status, ...readMeta(page.html, url) });
  }
  throw fail(422, "That address keeps redirecting.");
}
