// Sign-in for /student/, the maths lessons. It asks for the student's name and nothing else, so it keeps
// strangers out of the way but protects nothing private. The names are in the STUDENT_NAMES environment
// variable, separated by commas, because this repository is public.
//
// The cookie is the name itself. It lasts as long as browsers allow and starts again on every visit, so a
// student who comes back stays signed in, also after a new version of the site goes live.

import { fail, json, rateLimit, clientIp, sameOrigin } from "../http.mjs";
import { serveStatic } from "../static.mjs";

const COOKIE = "student";
const DAYS = 400; // The longest that Chrome keeps a cookie
// What the sign-in page needs. Everything else under /student/ waits for a name.
const OPEN = new Set(["/student/student.css", "/student/login.js"]);

const tidy = (s) => String(s ?? "").normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
const names = () => (process.env.STUDENT_NAMES || "").split(",").map((n) => n.trim()).filter(Boolean);
const find = (given) => names().find((n) => tidy(n) === tidy(given));

// Lax, not Strict: a link opened from a chat has to find the student signed in.
const cookie = (value, days) =>
  `${COOKIE}=${encodeURIComponent(value)}; Path=/student; Max-Age=${days * 86400}; SameSite=Lax${
    process.env.SITE_ENV === "production" ? "; Secure" : ""
  }`;

const signedIn = (req) => {
  const raw = (req.headers.cookie || "").split("; ").find((c) => c.startsWith(`${COOKIE}=`));
  try {
    return raw && find(decodeURIComponent(raw.slice(COOKIE.length + 1)));
  } catch (_) {
    return undefined;
  }
};

const tries = rateLimit(30, 10 * 60000);

export const session = (req, res) => {
  if (!sameOrigin(req)) throw fail(403, "Not allowed.");
  if (req.method === "DELETE") {
    res.setHeader("Set-Cookie", cookie("", 0));
    return json(res, 200, { ok: true });
  }
  if (req.method !== "POST") throw fail(405, "Not allowed.");
  if (!names().length) return json(res, 503, { error: "لم تُضَف أسماء الطلاب على الموقع بعد." });
  if (!tries(clientIp(req))) return json(res, 429, { error: "محاولات كثيرة. انتظر عشر دقائق ثم جرّب مرة أخرى." });
  const name = typeof req.body?.name === "string" && req.body.name.length <= 60 && find(req.body.name);
  if (!name) return json(res, 401, { error: "هذا الاسم غير مسجّل. راجع كتابته وجرّب مرة أخرى." });
  res.setHeader("Set-Cookie", cookie(name, DAYS));
  return json(res, 200, { name });
};

export const page = (req, res, url, root) => {
  const name = signedIn(req);
  if (name) {
    if (url.pathname === "/student/") res.setHeader("Set-Cookie", cookie(name, DAYS));
  } else if (url.pathname !== "/student" && !OPEN.has(url.pathname)) {
    url.pathname = "/student/login.html";
  }
  return serveStatic(req, res, url, root, "student");
};
