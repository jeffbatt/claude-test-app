import { NextRequest, NextResponse } from "next/server";
import { setStatus } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

const STATUSES = ["booked", "done", "cancelled"] as const;
const UUID = /^[0-9a-f-]{36}$/i;

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const status = body?.status;
  if (!UUID.test(id) || !STATUSES.includes(status)) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const b = await setStatus(id, status);
  if (!b) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ booking: b });
}
