"use client";

import { FormEvent, useState } from "react";

export function LoginGate({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || key.length < 1 || key.length > 512) return;
    setBusy(true);
    setError("");

    try {
      const r = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ accessKey: key })
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(typeof d?.message === "string" ? d.message : "Authentication failed.");
      setKey("");
      onAuthenticated();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <form className="auth-card" onSubmit={submit} autoComplete="off">
        <div className="auth-logo">
          <div className="auth-logo-mark" aria-hidden="true">P</div>
          <div><h1>PRMS</h1><p>Secure project workspace</p></div>
        </div>
        <p>Sign in to manage projects, Events, Actions and Gantt dependencies.</p>
        <label htmlFor="access-key">Access key
          <input
            id="access-key"
            type="password"
            value={key}
            onChange={e => setKey(e.target.value)}
            autoComplete="off"
            inputMode="text"
            maxLength={512}
            required
          />
        </label>
        {error && <div className="error-banner" role="alert">{error}</div>}
        <button className="primary" disabled={busy} type="submit">
          {busy ? "Signing in…" : "Sign in securely"}
        </button>
        <div className="auth-security">Protected by an HttpOnly session cookie, CSRF protection, origin validation and server-side rate limiting.</div>
      </form>
    </main>
  );
}
