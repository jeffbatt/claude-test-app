"use client";
import { useEffect, useRef } from "react";
import { parseDate, hoursFor, fmtDate } from "@/lib/time";

export default function DayStrip({ days, value, onPick, disableClosed }: {
  days: string[]; value: string; onPick: (d: string) => void; disableClosed?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && ref.current) ref.current.scrollLeft = el.offsetLeft - ref.current.offsetLeft;
  }, []);
  return (
    <div className="days" ref={ref}>
      {days.map((d) => {
        const x = parseDate(d), closed = !hoursFor(d);
        return (
          <button key={d} className="day" aria-pressed={value === d} disabled={disableClosed && closed}
            aria-label={`${fmtDate(d)}${closed ? ", closed" : ""}`} onClick={() => onPick(d)}>
            <small>{x.toLocaleDateString("en-US", { weekday: "short" })}</small>
            <b>{x.getDate()}</b>
            <small>{x.toLocaleDateString("en-US", { month: "short" })}</small>
          </button>
        );
      })}
    </div>
  );
}
