"use client";

import { useEffect, useState } from "react";
import { PageHead } from "@/components/ui";

const ROWS: { area: string; now: string; live: string; needs: string }[] = [
  { area: "AI scribe, Ask ARIYA, inbox drafts, booking agent", now: "Live Claude calls when an API key is set, canned answers otherwise", live: "Same, with a BAA-covered AI provider and audit logging", needs: "Anthropic or Vercel AI Gateway key; BAA for PHI" },
  { area: "Hosting and data", now: "Vercel preview; sample data stored in your browser only", live: "HIPAA-eligible hosting, encrypted Postgres, backups, access logs", needs: "Choice of HIPAA host (e.g. AWS, Aptible) and signed BAAs" },
  { area: "Patient payments", now: "Simulated charges, text-to-pay, memberships", live: "Card on file, tap to pay, payouts, take rate on volume", needs: "Stripe (or Adyen) platform account; sign-in currently expired" },
  { area: "Claims and eligibility", now: "Simulated 270/271, 837P, ERA posting, denials", live: "Real eligibility, claim submission, remits, prior auth", needs: "Clearinghouse contract (Availity, Change, Waystar, or Stedi)" },
  { area: "E-prescribing", now: "Simulated send with safety checks", live: "Surescripts routing, EPCS for controlled substances", needs: "Certified eRx partner (DoseSpot, ScriptSure) and identity proofing" },
  { area: "Supplement dispensing", now: "Simulated orders, autoship, margin", live: "Drop-ship catalog with practitioner pricing", needs: "Fullscript or Wellevate partnership, or own fulfillment" },
  { area: "Texts, email, calls, voicemail", now: "Simulated; nothing leaves the app", live: "Two-way SMS, email, VoIP numbers, voice agent", needs: "Twilio (or Telnyx) with 10DLC registration, email domain setup" },
  { area: "Partner booking API", now: "Simulated request and response", live: "Public API with keys, rate limits, and partner terms", needs: "API design review, partner agreements" },
  { area: "Bank accounts, bills, cards", now: "Sample balances, bills, and card spend", live: "Bank feeds, bill pay, corporate cards", needs: "Banking partner or Ramp/Plaid integration; Ramp sign-in expired" },
  { area: "Users and security", now: "No login, single demo user", live: "SSO, roles, MFA, audit trail, break-glass access", needs: "Auth provider choice (e.g. WorkOS, Clerk)" },
];

export default function Settings() {
  const [ai, setAi] = useState<{ live: boolean; model: string | null } | null>(null);
  useEffect(() => { fetch("/api/ai").then((r) => r.json()).then(setAi).catch(() => setAi({ live: false, model: null })); }, []);
  return (
    <div className="page stack s16">
      <PageHead title="Integrations" sub="What is real in this prototype, and what each piece needs to go live." />
      <div className="card row sb wrap">
        <div><div className="b">AI status</div><div className="small muted">{ai ? (ai.live ? `Live: ${ai.model}` : "Demo mode: canned responses. Add an API key to turn on live AI.") : "Checking…"}</div></div>
        <span className={`pill ${ai?.live ? "ok" : ""}`}>{ai?.live ? "Live AI" : "Demo AI"}</span>
      </div>
      <div className="card pad0 tw">
        <table className="t">
          <thead><tr><th>Area</th><th>In this prototype</th><th>Production version</th><th>Needs from you</th></tr></thead>
          <tbody>{ROWS.map((r) => <tr key={r.area}><td className="b">{r.area}</td><td className="small">{r.now}</td><td className="small">{r.live}</td><td className="small">{r.needs}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="small muted">All data here is fictional. Do not enter real patient information into this prototype.</p>
    </div>
  );
}
