"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/Brand";
import { completeSignup, me, signUp, type Me } from "@/lib/auth-client";

const PRICE = 199, TRIAL = 14, MIN_PW = 10;
const money = (n: number) => n.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** Sign-up: practice details and a password, then Stripe Checkout to start the trial. Back here, the account is signed in. */
export default function SignUp() {
  const [cfg, setCfg] = useState<Me | null>(null);
  const [practice, setPractice] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [seats, setSeats] = useState(1);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const session = q.get("session");
    if (q.get("canceled")) setErr("Checkout was canceled. Nothing was charged.");
    if (session) {
      setConfirming(true);
      completeSignup(session).then((r) => {
        history.replaceState(null, "", "/signup");
        setConfirming(false);
        if (r.ok) setDone(r.practice ?? "your practice");
        else setErr(r.reason ?? "We couldn't confirm that checkout. If you were charged, email team@runonarrow.com.");
      });
    }
    me().then(setCfg);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!practice.trim()) return setErr("Enter your practice's name.");
    if (!email.includes("@")) return setErr("Enter your work email.");
    if (pw.length < MIN_PW) return setErr(`Use a password of at least ${MIN_PW} characters.`);
    setBusy(true); setErr("");
    const r = await signUp({ practice, email, password: pw, seats });
    if (r.ok && r.url) { location.assign(r.url); return; }
    setBusy(false); setErr(r.reason ?? "Couldn't start checkout.");
  }

  const off = cfg?.mode === "off";
  return (
    <main className="si with-art">
      <div className="si-art" aria-hidden="true"><img src="/welcome/signin.webp" alt="" /></div>
      <div className="si-pane">
        <div className="si-card stack">
          <BrandLogo size={30} />
          {confirming && <div className="stack" role="status"><h1>Setting up your account…</h1><p className="small muted">Confirming your checkout with Stripe.</p></div>}
          {done && (
            <div className="stack">
              <h1>Welcome to Arrow</h1>
              <p className="small muted">{done} is set up and you&apos;re signed in. Your {TRIAL}-day free trial has started; your card is charged when it ends.</p>
              <Link className="btn cta" href="/onboarding">Set up your practice</Link>
              <Link className="btn ghost" href="/">Go to Today</Link>
            </div>
          )}
          {!done && !confirming && (
            <form onSubmit={submit} className="stack" aria-busy={busy}>
              <h1>Start your free trial</h1>
              <p className="small muted">{money(PRICE)} per clinician per month after a {TRIAL}-day free trial. Cancel anytime before it ends and you won&apos;t be charged.</p>
              {off && <p className="small muted" role="status">Sign-up isn&apos;t switched on yet. <a href="https://runonarrow.com/demo">Book a demo</a> and we&apos;ll set you up.</p>}
              <label className="stack tiny">Practice name<input className="in" autoComplete="organization" required maxLength={80} value={practice} onChange={(e) => setPractice(e.target.value)} disabled={off} /></label>
              <label className="stack tiny">Work email<input className="in" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={off} /></label>
              <label className="stack tiny">Password (at least {MIN_PW} characters)<input className="in" type="password" autoComplete="new-password" required minLength={MIN_PW} value={pw} onChange={(e) => setPw(e.target.value)} disabled={off} /></label>
              <label className="stack tiny">Clinicians<input className="in" type="number" inputMode="numeric" min={1} max={200} value={seats} onChange={(e) => setSeats(Math.max(1, Math.min(200, Math.floor(Number(e.target.value)) || 1)))} disabled={off} /></label>
              <p className="small"><b>{money(PRICE * seats)}</b> <span className="muted">per month after the trial · $0 today</span></p>
              {err && <p className="small" role="alert" style={{ color: "var(--bad)" }}>{err}</p>}
              <button className="btn cta" type="submit" disabled={busy || off || !cfg}>{busy ? "Opening checkout…" : "Continue to payment"}</button>
              {cfg?.mode === "test" && <p className="tiny muted">Test mode: use card 4242 4242 4242 4242, any future date and any CVC. No real charge.</p>}
            </form>
          )}
          {!done && <p className="small muted">Already have an account? <Link href="/signin">Sign in</Link></p>}
        </div>
      </div>
    </main>
  );
}
