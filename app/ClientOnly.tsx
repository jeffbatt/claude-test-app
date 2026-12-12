"use client";
import { useEffect, useState } from "react";

// Renders its children only in the browser. Used for screens that depend on
// "today", which the server (in UTC, at build time) can't know for the visitor.
export default function ClientOnly({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready ? <>{children}</> : <p className="empty">Loading…</p>;
}
