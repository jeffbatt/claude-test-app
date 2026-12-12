import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { getSetting, setSettings } from "./db";

export const COOKIE = "shop_session";
const MAX_AGE = 60 * 60 * 24 * 14; // 14 days
const PW_HASH = "admin_password_hash";
const PW_VERSION = "admin_password_version";

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET must be set to a long random string");
  return s;
}

const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("hex");

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(pw, salt, 64).toString("hex")}`;
}

function verifyHash(pw: string, stored: string) {
  const [kind, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  return safeEqual(scryptSync(pw, salt, 64).toString("hex"), hash);
}

// A password set through "Forgot password" wins; until then ADMIN_PASSWORD on the host is used.
export async function checkPassword(pw: string) {
  const stored = await getSetting(PW_HASH);
  if (stored) return verifyHash(pw, stored);
  const real = process.env.ADMIN_PASSWORD;
  if (!real) return false;
  return safeEqual(sha256(pw), sha256(real));
}

// Changing the password bumps the version, which signs out every old session.
export async function setAdminPassword(pw: string) {
  const v = Number((await getSetting(PW_VERSION)) ?? "0") + 1;
  await setSettings({ [PW_HASH]: hashPassword(pw), [PW_VERSION]: String(v) });
}

const version = async () => (await getSetting(PW_VERSION)) ?? "0";

export async function makeSession() {
  const exp = String(Date.now() + MAX_AGE * 1000);
  const ver = await version();
  return { value: `${exp}.${ver}.${sign(`${exp}.${ver}`)}`, maxAge: MAX_AGE };
}

export async function isAdmin() {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const [exp, ver, sig] = v.split(".");
  if (!exp || !ver || !sig) return false;
  try {
    return safeEqual(sig, sign(`${exp}.${ver}`)) && Number(exp) > Date.now() && ver === (await version());
  } catch {
    return false;
  }
}

export function sessionCookie(value: string, maxAge: number) {
  return {
    name: COOKIE,
    value,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}
