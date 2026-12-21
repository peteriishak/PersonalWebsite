// Small helpers shared by the routes.

export const json = (res, status, data) => {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
};

export const fail = (status, message) => Object.assign(new Error(message), { status });

export const readRaw = async (req, limit) => {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw fail(413, "That is too large.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
};

export const readBody = async (req, limit = 256 * 1024) => {
  const text = (await readRaw(req, limit)).toString();
  const type = req.headers["content-type"] || "";
  if (!text) return null;
  if (type.includes("application/json")) {
    try {
      return JSON.parse(text);
    } catch (_) {
      throw fail(400, "That request could not be read.");
    }
  }
  if (type.includes("application/x-www-form-urlencoded")) return Object.fromEntries(new URLSearchParams(text));
  return text;
};

/** The visitor's address. The proxy in front adds the last entry, so that is the one to trust. */
export const clientIp = (req) =>
  String(req.headers["x-forwarded-for"] || "").split(",").pop().trim() || req.socket.remoteAddress || "local";

/** Browsers say where a request comes from. Anything that changes data must come from this site. */
export const sameOrigin = (req) => {
  const site = req.headers["sec-fetch-site"];
  if (site) return site === "same-origin";
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch (_) {
    return false;
  }
};

/** At most `limit` calls per address in `windowMs`. Counted in memory, which is enough for one server. */
export const rateLimit = (limit, windowMs) => {
  const hits = new Map();
  return (key) => {
    const now = Date.now();
    if (hits.size > 5000) for (const [k, list] of hits) if (now - list.at(-1) > windowMs) hits.delete(k);
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) return false;
    recent.push(now);
    hits.set(key, recent);
    return true;
  };
};
