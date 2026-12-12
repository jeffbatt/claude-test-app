import { NextRequest, NextResponse } from "next/server";
import { createBooking, SlotTaken, tz } from "@/lib/db";
import { DAYS_AHEAD, SLOT_STEP, findBarber, findService } from "@/lib/config";
import { addDays, hoursFor, isDateString, shopNow } from "@/lib/time";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const service = str(body.service, 40), barber = str(body.barber, 40), date = body.date;
  const start = Number(body.time);
  const name = str(body.name, 80), phone = str(body.phone, 30), note = str(body.note, 500);

  const svc = findService(service);
  if (!svc || (barber !== "any" && !findBarber(barber)) || !isDateString(date))
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const h = hoursFor(date);
  const today = shopNow(tz()).date;
  if (!h || date > addDays(today, DAYS_AHEAD) || !Number.isInteger(start) || start % SLOT_STEP !== 0 || start < h[0] || start + svc.minutes > h[1])
    return NextResponse.json({ error: "That time isn't available." }, { status: 400 });
  if (!name) return NextResponse.json({ error: "Please add your name." }, { status: 400 });
  if (phone.replace(/\D/g, "").length < 7)
    return NextResponse.json({ error: "Please add a phone number we can reach you on." }, { status: 400 });

  try {
    const b = await createBooking({ service, barber, date, start, name, phone, note });
    return NextResponse.json({ booking: b }, { status: 201 });
  } catch (e) {
    if (e instanceof SlotTaken)
      return NextResponse.json({ error: "That time was just taken. Please pick another." }, { status: 409 });
    console.error(e);
    return NextResponse.json({ error: "Could not save your booking. Please try again." }, { status: 500 });
  }
}
