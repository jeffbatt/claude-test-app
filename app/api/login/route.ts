import { NextRequest, NextResponse } from "next/server";
import { checkPassword, makeSession, sessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const pw = typeof body?.password === "string" ? body.password : "";
  if (!(await checkPassword(pw))) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }
  const s = await makeSession();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(sessionCookie(s.value, s.maxAge));
  return res;
}
