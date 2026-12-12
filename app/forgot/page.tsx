"use client";
import { useState } from "react";
import Link from "next/link";

export default function Forgot() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<null | { emailReady: boolean }>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await fetch("/api/forgot", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }),
    }).catch(() => null);
    setBusy(false);
    if (!r?.ok) return setErr("Couldn't reach the server. Try again.");
    setSent(await r.json());
  }

  return (
    <main>
      <div className="login">
        <h2>Forgot password</h2>
        {sent ? (
          <>
            <p>If that is the shop&apos;s admin email, a reset link is on its way. It works once, for 30 minutes. Check your spam folder too.</p>
            {!sent.emailReady && (
              <p className="note">Email sending isn&apos;t set up for this shop yet, so no email will arrive. The owner can still change ADMIN_PASSWORD on the hosting service (on Render: the service&apos;s Environment page).</p>
            )}
          </>
        ) : (
          <form onSubmit={submit}>
            <label htmlFor="email">Admin email</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
            <button className="go" disabled={busy || !email.includes("@")}>{busy ? "Sending…" : "Email me a reset link"}</button>
            <p className="err" role="alert">{err}</p>
          </form>
        )}
        <p className="note"><Link href="/login">Back to login</Link></p>
      </div>
    </main>
  );
}
