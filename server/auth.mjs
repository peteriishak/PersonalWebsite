// Sign-in for /admin/. One password, kept in the ADMIN_PASSWORD environment variable and
// never in this repository, which is public. A signed cookie keeps the browser signed in.

import { createHash, createHmac, scryptSync, timingSafeEqual } from "node:crypto";

const COOKIE = "admin_session";
const DAYS = 30;

const sha = (s) => createHash("sha256").update(String(s)).digest();
const same = (a, b) => timingSafeEqual(sha(a), sha(b));

export const passwordIsSet = () => Boolean(process.env.ADMIN_PASSWORD);
export const checkPassword = (given) =>
  passwordIsSet() && typeof given === "string" && same(given, process.env.ADMIN_PASSWORD);

// Changing the password or the PostHog key signs every browser out.
let cached;
const key = () => {
  const secret = `${process.env.ADMIN_PASSWORD}\n${process.env.POSTHOG_API_KEY || ""}`;
  if (cached?.secret !== secret) cached = { secret, key: scryptSync(secret, "peterishak.dev/admin", 32) };
  return cached.key;
};
const sign = (expires) => createHmac("sha256", key()).update(String(expires)).digest("base64url");

const cookie = (value, maxAge) =>
  `${COOKIE}=${value}; Path=/api/admin; Max-Age=${maxAge}; HttpOnly; SameSite=Strict${
    process.env.SITE_ENV === "production" ? "; Secure" : ""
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

// The session cookie only goes to /api/admin. This second one goes everywhere, and only says "this is the
// owner's browser", so that a checkout Peter opens himself is not reported as a customer's.
const OWNER = "site_owner";
export const ownerCookie = () =>
  `${OWNER}=${sign("owner")}; Path=/; Max-Age=${365 * 86400}; HttpOnly; SameSite=Lax${process.env.SITE_ENV === "production" ? "; Secure" : ""}`;
export const isOwner = (req) => {
  const raw = (req.headers.cookie || "").split("; ").find((c) => c.startsWith(`${OWNER}=`));
  return passwordIsSet() && Boolean(raw) && same(raw.slice(OWNER.length + 1), sign("owner"));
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
