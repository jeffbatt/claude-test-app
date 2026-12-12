"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BARBERS, DAYS_AHEAD, findBarber, findService } from "@/lib/config";
import { addDays, fmtDate, fmtTime, hoursFor, ymd } from "@/lib/time";
import DayStrip from "../DayStrip";

type Booking = {
  id: string; service: string; minutes: number; barber: string; date: string; start_min: number;
  name: string; phone: string; note: string; status: "booked" | "done" | "cancelled";
};

const UPCOMING = "upcoming";

export default function ShopApp() {
  const today = useMemo(() => ymd(new Date()), []);
  const days = useMemo(() => [...Array(DAYS_AHEAD + 7)].map((_, i) => addDays(today, i - 7)), [today]);
  // view is "upcoming" (every booking from today on) or one date
  const [view, setView] = useState<string>(UPCOMING);
  const [q, setQ] = useState("");
  const [upcoming, setUpcoming] = useState<Booking[] | null>(null);
  const [list, setList] = useState<Booking[] | null>(null);
  const [err, setErr] = useState("");

  const get = useCallback(async (url: string, signal?: AbortSignal): Promise<Booking[] | null> => {
    const r = await fetch(url, { signal, cache: "no-store" });
    if (r.status === 401) { location.href = "/login"; return null; }
    if (!r.ok) throw new Error();
    return (await r.json()).bookings;
  }, []);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const up = await get("/api/admin/bookings?upcoming=1", signal);
      if (up) setUpcoming(up);
      if (q.trim()) setList(await get(`/api/admin/bookings?q=${encodeURIComponent(q.trim())}`, signal));
      else if (view !== UPCOMING) setList(await get(`/api/admin/bookings?date=${view}`, signal));
      setErr("");
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setErr("Couldn't load bookings. Retrying…");
    }
  }, [get, q, view]);

  useEffect(() => {
    const ctl = new AbortController();
    const t = setTimeout(() => load(ctl.signal), q ? 250 : 0);
    const iv = setInterval(() => load(), 20000); // pick up new online bookings
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => { ctl.abort(); clearTimeout(t); clearInterval(iv); window.removeEventListener("focus", onFocus); };
  }, [load, q]);

  async function setStatus(id: string, status: Booking["status"]) {
    const patch = (l: Booking[] | null) => l?.map((b) => (b.id === id ? { ...b, status } : b)) ?? null;
    const prev = [list, upcoming] as const;
    setList(patch); setUpcoming(patch);
    const r = await fetch(`/api/admin/bookings/${id}`, {
      method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status }),
    }).catch(() => null);
    if (!r?.ok) { setList(prev[0]); setUpcoming(prev[1]); setErr("Couldn't save that change. Try again."); }
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    location.href = "/";
  }

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const b of upcoming ?? []) if (b.status !== "cancelled") c[b.date] = (c[b.date] ?? 0) + 1;
    return c;
  }, [upcoming]);

  const card = (b: Booking, showDate: boolean) => {
    const s = findService(b.service);
    return (
      <div key={b.id} className={`appt ${b.status}`}>
        <div className="t">{showDate ? `${fmtDate(b.date)}, ` : ""}{fmtTime(b.start_min)} – {fmtTime(b.start_min + b.minutes)}</div>
        <div className="who">{b.name}</div>
        <div className="meta">
          {s?.name ?? b.service} · ${s?.price ?? 0} · <a href={`tel:${b.phone}`}>{b.phone}</a>
          {` · ${findBarber(b.barber)?.name ?? b.barber}`}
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
  const dayList = view === UPCOMING ? [] : list ?? [];
  const live = dayList.filter((b) => b.status !== "cancelled");
  const h = view === UPCOMING ? null : hoursFor(view);
  const cap = h ? (h[1] - h[0]) * BARBERS.length : 0;
  const mins = live.reduce((n, b) => n + b.minutes, 0);
  const takings = live.reduce((n, b) => n + (findService(b.service)?.price ?? 0), 0);

  const upLive = (upcoming ?? []).filter((b) => b.status !== "cancelled");
  const upByDay = upLive.reduce<Record<string, Booking[]>>((g, b) => ((g[b.date] ??= []).push(b), g), {});

  const title = searching ? `${list?.length ?? 0} match${list?.length === 1 ? "" : "es"}`
    : view === UPCOMING ? "Upcoming" : view === today ? "Today" : fmtDate(view);

  return (
    <>
      <div className="bar">
        <h2>{title}</h2>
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
          <div className="row" style={{ marginBottom: 10 }}>
            <button className="chip" aria-pressed={view === UPCOMING} onClick={() => setView(UPCOMING)}>
              All upcoming{upcoming ? ` (${upLive.length})` : ""}
            </button>
          </div>
          <DayStrip days={days} value={view} counts={counts} onPick={(d) => { setList(null); setView(d); }} />
          {view === UPCOMING ? (
            upcoming === null ? <p className="empty">Loading…</p>
              : !upLive.length ? <p className="empty">No upcoming appointments yet. New online bookings show up here automatically.</p>
              : Object.entries(upByDay).map(([d, bs]) => (
                <div key={d}>
                  <h3 className="group">{d === today ? "Today" : fmtDate(d)} · {bs.length} booked</h3>
                  <div className="cols">{bs.map((b) => card(b, false))}</div>
                </div>
              ))
          ) : (
            <>
              <div className="stats">
                <div className="stat"><b>{live.length}</b><span>appointments</span></div>
                <div className="stat"><b>{cap ? Math.round((mins / cap) * 100) : 0}%</b><span>of chair time booked</span></div>
                <div className="stat hot"><b>${takings}</b><span>expected takings</span></div>
              </div>
              {!h ? <p className="empty">The shop is closed on this day.</p> : list === null ? <p className="empty">Loading…</p> : (
                <div className="cols">
                  {BARBERS.map((br) => {
                    const mine = dayList.filter((b) => b.barber === br.id);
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
      )}
    </>
  );
}
