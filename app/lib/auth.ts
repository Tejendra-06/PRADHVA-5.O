import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";

const COOKIE = "pradhva_admin";
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

function getConfig() {
  const password = process.env.ADMIN_PASSWORD ?? "";
  const secret = process.env.SESSION_SECRET ?? "";
  return password.length >= 12 && secret.length >= 32 ? { password, secret } : null;
}

/** Says which setting stops admin mode from unlocking, or null when all is well. */
export function getConfigProblem() {
  if (getConfig()) return null;
  const tooShort = (process.env.ADMIN_PASSWORD ?? "").length < 12
    ? "ADMIN_PASSWORD needs at least 12 characters"
    : "SESSION_SECRET needs at least 32 characters";
  return `Admin mode isn't set up: ${tooShort}. Fix it in .env.local, then restart the server.`;
}

// Hashing first gives both sides the same length, which timingSafeEqual needs.
function safeEqual(a: string, b: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

// The password is part of the key, so changing it signs everyone out.
function sign(expires: string, { password, secret }: { password: string; secret: string }) {
  return createHmac("sha256", `${secret}:${password}`).update(expires).digest("hex");
}

export async function isAdmin() {
  const token = (await cookies()).get(COOKIE)?.value;
  const config = getConfig();
  if (!token || !config) return false;
  await connection(); // The expiry check reads the clock, which must happen per request.
  const [expires, signature = ""] = token.split(".");
  return safeEqual(signature, sign(expires, config)) && Number(expires) > Date.now();
}

/** Call first in every admin query and action: actions can be reached without the UI. */
export async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("Admin mode is locked.");
}

export async function startSession(password: string) {
  const config = getConfig();
  if (!config || !safeEqual(password, config.password)) return false;
  const expires = String(Date.now() + MAX_AGE_SECONDS * 1000);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires, config)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
  return true;
}
