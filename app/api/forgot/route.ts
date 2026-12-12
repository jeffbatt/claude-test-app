import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { sha256 } from "@/lib/auth";
import { saveResetToken } from "@/lib/db";
import { emailReady, sendEmail } from "@/lib/email";
import { SHOP } from "@/lib/config";

const MINUTES = 30;

function siteUrl(req: NextRequest) {
  const env = process.env.APP_URL || process.env.RENDER_EXTERNAL_URL;
  if (env) return env.replace(/\/$/, "");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const admin = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  // The answer is the same whether or not the email matched, so it can't be used to guess the address.
  const reply = NextResponse.json({ ok: true, emailReady: emailReady() && !!admin });

  if (!admin || email !== admin) return reply;
  const token = randomBytes(32).toString("hex");
  if (!(await saveResetToken(sha256(token), MINUTES))) return reply;
  const link = `${siteUrl(req)}/reset#${token}`;

  if (!emailReady()) {
    if (process.env.NODE_ENV !== "production") console.log(`[dev] Password reset link: ${link}`);
    return reply;
  }
  try {
    await sendEmail(
      admin,
      `Reset your ${SHOP.name} admin password`,
      `Someone asked to reset the admin password for ${SHOP.name}.\n\nSet a new password here (the link works once, for ${MINUTES} minutes):\n${link}\n\nIf this wasn't you, ignore this email: your password stays the same.`,
    );
  } catch (e) {
    console.error(e);
  }
  return reply;
}
