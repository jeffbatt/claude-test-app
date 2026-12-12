"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BARBERS, DAYS_AHEAD, findBarber, findService } from "@/lib/config";
import { addDays, fmtDate, fmtTime, hoursFor, ymd } from "@/lib/time";
import DayStrip from "../DayStrip";

type Booking = {
  id: string; service: string; minutes: number; barber: string; date: string; start_min: number;
  name: string; phone: string; note: string; status: "booked" | "done" | "cancelled";
};

export default function ShopApp() {
  const today = useMemo(() => ymd(new Date()), []);
  const days = useMemo(() => [...Array(DAYS_AHEAD + 7)].map((_, i) => addDays(today, i - 7)), [today]);
  const [date, setDate] = useState(today);
  const [q, setQ] = useState("");
  const [list, setList] = useState<Booking[] | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async (signal?: AbortSignal) => {
    const url = q.trim() ? `/api/admin/bookings?q=${encodeURIComponent(q.trim())}` : `/api/admin/bookings?date=${date}`;
    try {
      const r = await fetch(url, { signal, cache: "no-store" });
      if (r.status === 401) { location.href = "/login"; return; }
      if (!r.ok) throw new Error();
      setList((await r.json()).bookings); setErr("");
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setErr("Couldn't load bookings. Retrying…");
    }
  }, [date, q]);

  useEffect(() => {
    const ctl = new AbortController();
    const t = setTimeout(() => load(ctl.signal), q ? 250 : 0);
    const iv = setInterval(() => load(), 30000); // pick up new online bookings
    return () => { ctl.abort(); clearTimeout(t); clearInterval(iv); };
  }, [load, q]);

  async function setStatus(id: string, status: Booking["status"]) {
    const prev = list;
    setList((l) => l?.map((b) => (b.id === id ? { ...b, status } : b)) ?? null);
    const r = await fetch(`/api/admin/bookings/${id}`, {
      method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status }),
    }).catch(() => null);
    if (!r?.ok) { setList(prev); setErr("Couldn't save that change. Try again."); }
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    location.href = "/";
  }

  const card = (b: Booking, showDate: boolean) => {
    const s = findService(b.service);
    return (
      <div key={b.id} className={`appt ${b.status}`}>
        <div className="t">{showDate ? `${fmtDate(b.date)}, ` : ""}{fmtTime(b.start_min)} – {fmtTime(b.start_min + b.minutes)}</div>
        <div className="who">{b.name}</div>
        <div className="meta">
          {s?.name ?? b.service} · ${s?.price ?? 0} · <a href={`tel:${b.phone}`}>{b.phone}</a>
          {showDate ? ` · ${findBarber(b.barber)?.name ?? b.barber}` : ""}
        </div>
        {b.note && <div className="meta">“{b.note}”</div>}
        <div className="acts">
          {b.status === "booked" ? (
            <>
              <button className="ghost" onClick={() => setStatus(b.id, "done")}>Mark done</button>
              <button className="ghost" onClick={() => setStatus(b.id, "cancelled")}>Cancel</button>
            </>
          ) : (
            <>
              <span className="meta">{b.status === "done" ? "Done" : "Cancelled"}</span>
              <button className="ghost" onClick={() => setStatus(b.id, "booked")}>Undo</button>
            </>
          )}
        </div>
      </div>
    );
  };

  const searching = !!q.trim();
  const live = (list ?? []).filter((b) => b.status !== "cancelled");
  const h = hoursFor(date);
  const cap = h ? (h[1] - h[0]) * BARBERS.length : 0;
  const mins = live.reduce((n, b) => n + b.minutes, 0);
  const takings = live.reduce((n, b) => n + (findService(b.service)?.price ?? 0), 0);

  return (
    <>
      <div className="bar">
        <h2>{searching ? `${list?.length ?? 0} match${list?.length === 1 ? "" : "es"}` : date === today ? "Today" : fmtDate(date)}</h2>
        <input type="search" placeholder="Search customers by name or phone" aria-label="Search customers"
          value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="ghost" onClick={logout}>Log out</button>
      </div>
      {err && <p className="err">{err}</p>}
      {searching ? (
        list === null ? <p className="empty">Searching…</p>
          : list.length ? list.map((b) => card(b, true)) : <p className="empty">No customers match that search.</p>
      ) : (
        <>
          <DayStrip days={days} value={date} onPick={(d) => { setList(null); setDate(d); }} />
          <div className="stats">
            <div className="stat"><b>{live.length}</b><span>appointments</span></div>
            <div className="stat"><b>{cap ? Math.round((mins / cap) * 100) : 0}%</b><span>of chair time booked</span></div>
            <div className="stat hot"><b>${takings}</b><span>expected takings</span></div>
          </div>
          {!h ? <p className="empty">The shop is closed on this day.</p> : list === null ? <p className="empty">Loading…</p> : (
            <div className="cols">
              {BARBERS.map((br) => {
                const mine = list.filter((b) => b.barber === br.id);
                return (
                  <div className="col" key={br.id}>
                    <h3>{br.name}<span>{mine.filter((b) => b.status !== "cancelled").length} booked</span></h3>
                    {mine.length ? mine.map((b) => card(b, false)) : <p className="empty">No appointments yet.</p>}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </>
  );
}
