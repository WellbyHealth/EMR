"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { logAudit } from "@/lib/extras";
import { BrandLogo } from "@/components/Brand";
import { Icon } from "@/components/Icon";

/** Staff sign-in with a second step: a code from an authenticator app, or a passkey. */
export default function SignIn() {
  const { data, update } = useStore();
  const me = data.team?.[0];
  const [step, setStep] = useState<"pw" | "code" | "done">("pw");
  const [email, setEmail] = useState(me?.email ?? "");
  const [pw, setPw] = useState("");
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [err, setErr] = useState("");
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  function next(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes("@") || pw.length < 4) { setErr("Enter your work email and password."); return; }
    setErr(""); setStep("code");
    setTimeout(() => refs.current[0]?.focus(), 50);
  }
  function type(i: number, v: string) {
    const digits = v.replace(/\D/g, "");
    const c = [...code];
    if (digits.length > 1) { digits.slice(0, 6).split("").forEach((d, k) => { if (i + k < 6) c[i + k] = d; }); }
    else c[i] = digits;
    setCode(c);
    const nx = Math.min(5, i + Math.max(1, digits.length));
    if (digits) refs.current[nx]?.focus();
    if (c.every((x) => x)) verify();
  }
  function verify() {
    update((d) => logAudit(d, "Signed in", "Two-step code", me?.name));
    setStep("done");
  }

  return (
    <main className="si with-art">
      <div className="si-art" aria-hidden="true"><img src="/welcome/signin.webp" alt="" /></div>
      <div className="si-pane">
      <div className="si-card stack">
        <BrandLogo size={30} />
        {step === "pw" && (
          <form onSubmit={next} className="stack">
            <h1>Sign in to {data.practice}</h1>
            <label className="stack tiny">Work email<input className="in" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label className="stack tiny">Password<input className="in" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Any password works in the demo" /></label>
            {err && <p className="small" role="alert" style={{ color: "var(--bad)" }}>{err}</p>}
            <button className="btn cta" type="submit">Continue</button>
            <button className="btn" type="button" onClick={() => { setEmail(me?.email ?? email); verify(); }}><Icon name="lock" /> Sign in with a passkey</button>
          </form>
        )}
        {step === "code" && (
          <div className="stack">
            <h1>Enter your code</h1>
            <p className="small muted">Open your authenticator app and type the 6-digit code for {data.practice}.</p>
            <div className="si-code" role="group" aria-label="6-digit code">
              {code.map((c, i) => (
                <input key={i} ref={(el) => { refs.current[i] = el; }} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} maxLength={6} value={c} aria-label={`Digit ${i + 1}`}
                  onChange={(e) => type(i, e.target.value)} onKeyDown={(e) => { if (e.key === "Backspace" && !c && i) refs.current[i - 1]?.focus(); }} />
              ))}
            </div>
            <p className="tiny muted">Any 6 digits work in the demo. Lost your phone? An owner can reset two-step sign-in from Team.</p>
            <button className="btn ghost" onClick={() => setStep("pw")}>Back</button>
          </div>
        )}
        {step === "done" && (
          <div className="stack">
            <h1>You&apos;re signed in</h1>
            <p className="small muted">This device stays signed in until {data.security?.sessionMinutes ?? 30} minutes without activity.</p>
            <Link className="btn cta" href="/">Go to Today</Link>
            <Link className="btn ghost" href="/team?tab=roles">Back to sign-in settings</Link>
          </div>
        )}
      </div>
      </div>
    </main>
  );
}
