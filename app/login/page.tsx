"use client";
import { useState } from "react";
import Link from "next/link";

export default function Login() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await fetch("/api/login", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: pw }),
    }).catch(() => null);
    setBusy(false);
    if (r?.ok) location.href = "/shop";
    else setErr(r ? "Wrong password." : "Couldn't reach the server.");
  }

  return (
    <main>
      <form className="login" onSubmit={submit}>
        <h2>Shop login</h2>
        <label htmlFor="pw">Admin password</label>
        <input id="pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
        <button className="go" disabled={busy || !pw}>{busy ? "Checking…" : "Log in"}</button>
        <p className="err" role="alert">{err}</p>
        <details className="note">
          <summary>Forgot the password?</summary>
          <p>
            The shop owner sets it on the hosting service. On Render: open the barbershop-booking service,
            go to Environment, and look at or change ADMIN_PASSWORD, then save. The app restarts in a minute
            or two with the new password.
          </p>
        </details>
        <p className="note"><Link href="/">Back to booking</Link></p>
      </form>
    </main>
  );
}
