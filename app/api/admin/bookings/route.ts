import { NextRequest, NextResponse } from "next/server";
import { bookingsOn, searchBookings } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { isDateString } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  const p = req.nextUrl.searchParams;
  const q = (p.get("q") ?? "").trim().slice(0, 80);
  if (q) return NextResponse.json({ bookings: await searchBookings(q) });
  const date = p.get("date");
  if (!isDateString(date)) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  return NextResponse.json({ bookings: await bookingsOn(date) });
}
