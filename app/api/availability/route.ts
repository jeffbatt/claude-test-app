import { NextRequest, NextResponse } from "next/server";
import { availability } from "@/lib/db";
import { findBarber, findService } from "@/lib/config";
import { isDateString } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const date = p.get("date"), service = p.get("service") ?? "", barber = p.get("barber") ?? "any";
  if (!isDateString(date) || !findService(service) || (barber !== "any" && !findBarber(barber))) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  return NextResponse.json({ slots: await availability(date, service, barber) });
}
