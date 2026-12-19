// Sign-in for /analytics. One password, kept in the ANALYTICS_PASSWORD environment variable and
// never in this repository, which is public. A signed cookie keeps the browser signed in.

import { createHash, createHmac, scryptSync, timingSafeEqual } from "node:crypto";

const COOKIE = "analytics_session";
const DAYS = 30;

const sha = (s) => createHash("sha256").update(String(s)).digest();
const same = (a, b) => timingSafeEqual(sha(a), sha(b));

export const passwordIsSet = () => Boolean(process.env.ANALYTICS_PASSWORD);
export const checkPassword = (given) =>
  passwordIsSet() && typeof given === "string" && same(given, process.env.ANALYTICS_PASSWORD);

// Changing the password or the PostHog key signs every browser out.
let cached;
const key = () => {
  const secret = `${process.env.ANALYTICS_PASSWORD}\n${process.env.POSTHOG_API_KEY || ""}`;
  if (cached?.secret !== secret) cached = { secret, key: scryptSync(secret, "peterishak.dev/analytics", 32) };
  return cached.key;
};
const sign = (expires) => createHmac("sha256", key()).update(String(expires)).digest("base64url");

const cookie = (value, maxAge) =>
  `${COOKIE}=${value}; Path=/api/analytics; Max-Age=${maxAge}; HttpOnly; SameSite=Strict${
    process.env.VERCEL_ENV ? "; Secure" : ""
  }`;

export const newSessionCookie = () => {
  const expires = Date.now() + DAYS * 86400000;
  return cookie(`${expires}.${sign(expires)}`, DAYS * 86400);
};
export const endedSessionCookie = () => cookie("", 0);

export const isSignedIn = (req) => {
  if (!passwordIsSet()) return false;
  const raw = (req.headers.cookie || "").split("; ").find((c) => c.startsWith(`${COOKIE}=`));
  const [expires, signature] = raw ? raw.slice(COOKIE.length + 1).split(".") : [];
  return Boolean(signature) && Number(expires) > Date.now() && same(signature, sign(expires));
};

// Wrong guesses: 8 per address, then a 15 minute wait. Counted per running server instance.
const LIMIT = 8;
const WINDOW = 15 * 60000;
const failures = new Map();

const recent = (ip) => (failures.get(ip) || []).filter((t) => Date.now() - t < WINDOW);
export const isLockedOut = (ip) => recent(ip).length >= LIMIT;
export const noteFailure = (ip) => {
  if (failures.size > 5000) failures.clear();
  failures.set(ip, [...recent(ip), Date.now()]);
};
export const clearFailures = (ip) => failures.delete(ip);
