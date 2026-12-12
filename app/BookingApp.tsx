"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { BARBERS, DAYS_AHEAD, SERVICES, findBarber, findService } from "@/lib/config";
import { fmtDate, fmtTime, hoursFor, ymd } from "@/lib/time";
import DayStrip from "./DayStrip";

type Slot = { t: number; free: boolean };
type Booked = { barber: string; date: string; start_min: number; name: string; service: string };

export default function BookingApp() {
  const days = useMemo(() => [...Array(DAYS_AHEAD)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return ymd(d); }), []);
  const [service, setService] = useState(SERVICES[0].id);
  const [barber, setBarber] = useState("any");
  const [date, setDate] = useState(() => days.find((d) => hoursFor(d)) ?? days[0]);
  const [time, setTime] = useState<number | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [loadErr, setLoadErr] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Booked | null>(null);
  const [reload, setReload] = useState(0);
  const skipped = useRef(false);

  useEffect(() => {
    setTime(null);
    if (!hoursFor(date)) { setSlots([]); return; }
    const ctl = new AbortController();
    setSlots(null); setLoadErr("");
    fetch(`/api/availability?date=${date}&service=${service}&barber=${barber}`, { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j: { slots: Slot[] }) => {
        // Late in the day today may have nothing left: move once to the next open day.
        if (date === days[0] && !skipped.current && !j.slots.some((s) => s.free)) {
          skipped.current = true;
          const next = days.slice(1).find((d) => hoursFor(d));
          if (next) { setDate(next); return; }
        }
        setSlots(j.slots);
      })
      .catch((e) => { if (e?.name !== "AbortError") setLoadErr("Couldn't load times. Check your connection and try again."); });
    return () => ctl.abort();
  }, [date, service, barber, reload]);

  const svc = findService(service)!;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (time === null) return setErr("Pick a time first.");
    if (!name.trim()) return setErr("Please add your name.");
    if (phone.replace(/\D/g, "").length < 7) return setErr("Please add a phone number we can reach you on.");
    setBusy(true);
    try {
      const r = await fetch("/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ service, barber, date, time, name, phone, note }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(j.error || "Could not save your booking."); if (r.status === 409) setReload((n) => n + 1); return; }
      setDone(j.booking); setName(""); setPhone(""); setNote(""); setReload((n) => n + 1);
    } catch {
      setErr("Could not reach the shop. Check your connection and try again.");
    } finally { setBusy(false); }
  }

  return (
    <div className="book">
      <div>
        <section>
          <h2>Pick a service</h2>
          <div className="svcs">
            {SERVICES.map((s) => (
              <button key={s.id} className="opt" aria-pressed={service === s.id} onClick={() => setService(s.id)}>
                <b>{s.name}</b><span>{s.minutes} min · ${s.price}</span>
              </button>
            ))}
          </div>
        </section>
        <section>
          <h2>Pick a barber</h2>
          <div className="row">
            {[{ id: "any", name: "Any barber" }, ...BARBERS].map((b) => (
              <button key={b.id} className="chip" aria-pressed={barber === b.id} onClick={() => setBarber(b.id)}>{b.name}</button>
            ))}
          </div>
        </section>
        <section>
          <h2>Pick a day</h2>
          <DayStrip days={days} value={date} onPick={setDate} disableClosed />
        </section>
        <section>
          <h2>Pick a time</h2>
          {!hoursFor(date) ? <p className="empty">Closed on Sundays. Pick another day.</p>
            : loadErr ? <p className="empty">{loadErr}</p>
            : slots === null ? <p className="empty">Loading times…</p>
            : !slots.some((s) => s.free) ? <p className="empty">No free times left this day. Try another day or barber.</p>
            : (
              <div className="times">
                {slots.map((s) => (
                  <button key={s.t} className="time" aria-pressed={time === s.t} disabled={!s.free}
                    aria-label={s.free ? undefined : `${fmtTime(s.t)} taken`} onClick={() => setTime(s.t)}>
                    {fmtTime(s.t)}
                  </button>
                ))}
              </div>
            )}
        </section>
      </div>
      <aside>
        {done ? (
          <div className="ok">
            <h3>You&apos;re booked</h3>
            <dl>
              <dt>Service</dt><dd>{findService(done.service)?.name}</dd>
              <dt>Barber</dt><dd>{findBarber(done.barber)?.name}</dd>
              <dt>When</dt><dd>{fmtDate(done.date)}, {fmtTime(done.start_min)}</dd>
              <dt>Name</dt><dd>{done.name}</dd>
              <dt>Total</dt><dd className="total">${findService(done.service)?.price}</dd>
            </dl>
            <p className="note">Pay at the shop. To change or cancel, call the shop.</p>
            <button className="go" onClick={() => setDone(null)}>Book another</button>
          </div>
        ) : (
          <>
            <h2>Your booking</h2>
            <dl>
              <dt>Service</dt><dd>{svc.name}</dd>
              <dt>Barber</dt><dd>{barber === "any" ? "Any barber" : findBarber(barber)?.name}</dd>
              <dt>When</dt><dd>{fmtDate(date)}{time === null ? "" : `, ${fmtTime(time)}`}</dd>
              <dt>Length</dt><dd>{svc.minutes} min</dd>
              <dt>Total</dt><dd className="total">${svc.price}</dd>
            </dl>
            <form onSubmit={submit} noValidate>
              <label htmlFor="name">Name</label>
              <input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
              <label htmlFor="phone">Phone</label>
              <input id="phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} />
              <label htmlFor="note">Note for your barber (optional)</label>
              <textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
              <button className="go" type="submit" disabled={time === null || busy}>
                {busy ? "Booking…" : time === null ? "Pick a time first" : "Book appointment"}
              </button>
              <p className="err" role="alert">{err}</p>
            </form>
          </>
        )}
      </aside>
    </div>
  );
}
