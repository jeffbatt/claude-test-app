"use client";
import { useEffect, useRef } from "react";
import { parseDate, hoursFor, fmtDate } from "@/lib/time";

export default function DayStrip({ days, value, onPick, disableClosed, counts }: {
  days: string[]; value: string; onPick: (d: string) => void; disableClosed?: boolean; counts?: Record<string, number>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? ref.current?.querySelectorAll<HTMLElement>(".day")[7];
    if (el && ref.current) ref.current.scrollLeft = el.offsetLeft - ref.current.offsetLeft;
  }, []);
  return (
    <div className="days" ref={ref}>
      {days.map((d) => {
        const x = parseDate(d), closed = !hoursFor(d);
        return (
          <button key={d} className="day" aria-pressed={value === d} disabled={disableClosed && closed}
            aria-label={`${fmtDate(d)}${closed ? ", closed" : ""}${counts?.[d] ? `, ${counts[d]} booked` : ""}`} onClick={() => onPick(d)}>
            <small>{x.toLocaleDateString("en-US", { weekday: "short" })}</small>
            <b>{x.getDate()}</b>
            <small>{x.toLocaleDateString("en-US", { month: "short" })}</small>
            {counts && <small className={counts[d] ? "count" : "count none"}>{counts[d] ? `${counts[d]} booked` : "–"}</small>}
          </button>
        );
      })}
    </div>
  );
}
