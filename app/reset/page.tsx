"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function Reset() {
  const [token, setToken] = useState<string | null>(null);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // The token travels after "#", so it never reaches server logs; drop it from the address bar.
    setToken(location.hash.slice(1));
    history.replaceState(null, "", "/reset");
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (pw.length < 8) return setErr("Use at least 8 characters.");
    if (pw !== pw2) return setErr("The two passwords don't match.");
    setBusy(true);
    const r = await fetch("/api/reset", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, password: pw }),
    }).catch(() => null);
    setBusy(false);
    if (r?.ok) { location.href = "/shop"; return; }
    setErr(r ? (await r.json().catch(() => ({}))).error || "Couldn't reset the password." : "Couldn't reach the server.");
  }

  return (
    <main>
      <form className="login" onSubmit={submit}>
        <h2>Set a new password</h2>
        {token === "" ? (
          <p>This link is incomplete. <Link href="/forgot">Ask for a new one</Link>.</p>
        ) : (
          <>
            <label htmlFor="pw">New password</label>
            <input id="pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
            <label htmlFor="pw2">Type it again</label>
            <input id="pw2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
            <button className="go" disabled={busy || !pw || !pw2}>{busy ? "Saving…" : "Save and log in"}</button>
            <p className="err" role="alert">{err}</p>
            <p className="note">Saving signs out everyone who is logged in with the old password.</p>
          </>
        )}
      </form>
    </main>
  );
}
