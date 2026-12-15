"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/Brand";
import { me, safeNext, signIn, type Me } from "@/lib/auth-client";

// The open sample-data demo lives on its own host; "/" here is the signed-in app and would loop back to this page.
const DEMO_URL = process.env.NEXT_PUBLIC_ARROW_DEMO_URL || "https://demo.runonarrow.com";

/** Staff sign-in: work email and password, checked on the server against the practice's Arrow account. */
export default function SignIn() {
  const [cfg, setCfg] = useState<Me | null>(null);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    me().then((m) => {
      if (m.signedIn) location.replace(safeNext(new URLSearchParams(location.search).get("next")));
      else setCfg(m);
    });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes("@") || !pw) { setErr("Enter your work email and password."); return; }
    setBusy(true); setErr("");
    const r = await signIn(email, pw);
    if (r.ok) { location.replace(safeNext(new URLSearchParams(location.search).get("next"))); return; }
    setBusy(false); setPw(""); setErr(r.reason ?? "Couldn't sign in.");
  }

  const off = cfg?.mode === "off";
  return (
    <main className="si with-art">
      <div className="si-art" aria-hidden="true"><img src="/welcome/signin.webp" alt="" /></div>
      <div className="si-pane">
        <div className="si-card stack">
          <BrandLogo size={30} />
          <form onSubmit={submit} className="stack" aria-busy={busy}>
            <h1>Sign in to Arrow</h1>
            {off && <p className="small muted" role="status">Sign-in isn&apos;t switched on yet. You can still open the demo below.</p>}
            <label className="stack tiny">Work email<input className="in" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={off} /></label>
            <label className="stack tiny">Password<input className="in" type="password" autoComplete="current-password" required value={pw} onChange={(e) => setPw(e.target.value)} disabled={off} /></label>
            {err && <p className="small" role="alert" style={{ color: "var(--bad)" }}>{err}</p>}
            <button className="btn cta" type="submit" disabled={busy || off || !cfg}>{busy ? "Signing in…" : "Sign in"}</button>
          </form>
          <p className="small muted">New to Arrow? <Link href="/signup">Start your 14-day free trial</Link></p>
          <p className="tiny muted">Forgot your password? Email <a href="mailto:team@runonarrow.com?subject=Password%20reset">team@runonarrow.com</a>. Just looking? <a href={DEMO_URL}>Open the demo</a> with sample patients.</p>
          {cfg?.mode === "test" && <p className="tiny muted">Test mode: accounts here are separate from live billing.</p>}
        </div>
      </div>
    </main>
  );
}
