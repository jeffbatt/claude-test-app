import { NextRequest, NextResponse } from "next/server";
import { makeSession, sessionCookie, setAdminPassword, sha256 } from "@/lib/auth";
import { consumeResetToken } from "@/lib/db";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (password.length < 8) return NextResponse.json({ error: "Use at least 8 characters." }, { status: 400 });
  if (!/^[0-9a-f]{64}$/.test(token) || !(await consumeResetToken(sha256(token)))) {
    return NextResponse.json({ error: "This link has expired or was already used. Ask for a new one." }, { status: 400 });
  }
  await setAdminPassword(password);
  const s = await makeSession();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(sessionCookie(s.value, s.maxAge));
  return res;
}
