"use client";

import { useEffect, useState } from "react";
import posthog from "posthog-js";
import { PageHead } from "@/components/ui";
import { useStore } from "@/lib/store";
import { billingStatus, confirmCheckout, mySubscription, openPortal, startTrial, type BillingStatus, type Subscription } from "@/lib/billing-client";

const STATUS: Record<string, { label: string; tone: string }> = {
  trialing: { label: "Free trial", tone: "peri" },
  active: { label: "Active", tone: "ok" },
  past_due: { label: "Payment failed", tone: "bad" },
  unpaid: { label: "Unpaid", tone: "bad" },
  paused: { label: "Paused", tone: "warn" },
  incomplete: { label: "Incomplete", tone: "warn" },
  incomplete_expired: { label: "Expired", tone: "bad" },
  canceled: { label: "Canceled", tone: "" },
  none: { label: "No plan", tone: "" },
};
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "");
const money = (n: number) => n.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export default function Billing() {
  const { data, toast } = useStore();
  const [cfg, setCfg] = useState<BillingStatus | null>(null);
  const [sub, setSub] = useState<Subscription | null | undefined>(undefined);
  const [seats, setSeats] = useState(1);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => { setSeats(Math.max(1, data.providers.length)); }, [data.providers.length]);
  useEffect(() => {
    billingStatus().then(setCfg);
    const q = new URLSearchParams(window.location.search);
    const session = q.get("session");
    const clean = () => window.history.replaceState(null, "", "/billing");
    if (session) {
      confirmCheckout(session).then((s) => { setSub(s); if (s) posthog.capture("subscription_trial_started", { status: s.status, seats: s.seats }); if (s) toast(`Your ${s.status === "trialing" ? "free trial has started" : "subscription is active"}`); clean(); });
    } else {
      if (q.get("canceled")) { setErr("Checkout was canceled. Nothing was charged."); clean(); }
      mySubscription(q.get("from") === "portal").then(setSub);
      if (q.get("from")) clean();
    }
  }, [toast]);

  const per = cfg?.plan.perPractitioner ?? 199;
  const trial = cfg?.plan.trialDays ?? 14;
  const on = cfg && cfg.mode !== "off";
  const st = STATUS[sub?.status ?? "none"] ?? { label: sub?.status ?? "", tone: "" };
  const hasPlan = sub && sub.status !== "none" && sub.status !== "canceled" && sub.status !== "incomplete_expired";

  const go = async (fn: () => Promise<string | null>) => { setBusy(true); setErr(null); const e = await fn(); if (e) { setErr(e); setBusy(false); } };

  return (
    <div className="page stack s16">
      <PageHead title="Plan and billing" sub={`Arrow is ${money(per)} per clinician per month, with a ${trial}-day free trial. RCM is billed separately as a share of collections.`}>
        {cfg && <span className={`pill ${cfg.mode === "live" ? "ok" : cfg.mode === "test" ? "peri" : ""}`}>{cfg.mode === "live" ? "Stripe live" : cfg.mode === "test" ? "Stripe test mode" : "Billing off"}</span>}
      </PageHead>

      {err && <div className="note-warn small" role="alert">{err}</div>}
      {cfg && !on && <div className="note-warn small"><b>Billing isn&apos;t connected yet.</b> {cfg.reason}</div>}
      {cfg?.mode === "test" && <div className="note-ok small"><b>Test mode.</b> {cfg.reason}</div>}

      {sub === undefined ? (
        <div className="card small muted">Checking your plan…</div>
      ) : hasPlan ? (
        <div className="card stack">
          <div className="row sb wrap">
            <div>
              <div className="b">{sub.practice || data.practice}</div>
              <div className="small muted">{sub.email ?? ""}</div>
            </div>
            <span className={`pill ${st.tone}`}>{st.label}</span>
          </div>
          <div className="grid g3">
            <div className="kpi"><span className="l">Practitioners</span><span className="v">{sub.seats}</span></div>
            <div className="kpi"><span className="l">Monthly</span><span className="v">{money(sub.seats * per)}</span></div>
            <div className="kpi">
              <span className="l">{sub.status === "trialing" ? "Trial ends" : sub.cancelAtPeriodEnd ? "Ends" : "Renews"}</span>
              <span className="v">{day(sub.status === "trialing" ? sub.trialEnd : sub.periodEnd) || "—"}</span>
            </div>
          </div>
          {sub.status === "past_due" && <div className="note-warn small">Your last payment didn&apos;t go through. Update your card to keep Arrow running.</div>}
          {sub.cancelAtPeriodEnd && <div className="note-warn small">This plan is set to cancel on {day(sub.periodEnd)}. You can turn it back on in the billing portal.</div>}
          <div className="row wrap">
            <button className="btn cta" disabled={busy} onClick={() => { posthog.capture("billing_portal_opened", { status: sub.status }); go(openPortal); }}>Manage billing</button>
            <span className="small muted">Change practitioners, update your card, see invoices, or cancel.</span>
          </div>
        </div>
      ) : (
        <div className="card stack">
          <div className="b">Start your {trial}-day free trial</div>
          <p className="small muted">A card is required to start the trial. Nothing is charged for {trial} days, and you can cancel any time before then.</p>
          <div className="grid g3">
            <label className="field"><span>Practitioners</span><input className="in" type="number" min={1} max={200} value={seats} onChange={(e) => setSeats(Math.max(1, Math.min(200, Math.floor(Number(e.target.value)) || 1)))} /></label>
            <label className="field"><span>Billing email</span><input className="in" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="billing@yourpractice.com" /></label>
            <div className="kpi"><span className="l">After the trial</span><span className="v">{money(seats * per)}<span className="small muted">/mo</span></span></div>
          </div>
          <div className="row wrap">
            <button className="btn cta" disabled={!on || busy} onClick={() => { posthog.capture("subscription_checkout_started", { seats }); go(() => startTrial({ seats, email: email || undefined, practice: data.practice })); }}>{busy ? "Opening Stripe…" : "Start free trial"}</button>
            <span className="small muted">Secure checkout by Stripe.</span>
          </div>
        </div>
      )}
    </div>
  );
}
