"use client";

import { useEffect, useState } from "react";
import { PageHead } from "@/components/ui";
import { useStore } from "@/lib/store";
import { usePlaidStatus } from "@/components/Bank";
import { useFinStatus } from "@/components/FinConnect";

/* eslint-disable @next/next/no-img-element */
// Each partner's own logo from Brandfetch (brand/marks/brandfetch/), resized only, with its white file in dark mode.
function Wordmark({ light, dark, alt, w, h, height = 22 }: { light: string; dark?: string; alt: string; w: number; h: number; height?: number }) {
  return (
    <picture>
      {dark && <source srcSet={dark} media="(prefers-color-scheme: dark)" />}
      <img className="int-mark" src={light} alt={alt} width={Math.round((w / h) * height)} height={height} style={{ height }} />
    </picture>
  );
}
const Icon = ({ src, alt }: { src: string; alt: string }) => <img className="int-icon" src={src} alt={alt} width={22} height={22} />;

const ROWS: { area: string; now: string; live: string; needs: string }[] = [
  { area: "AI scribe, Ask Anna, inbox drafts, booking agent", now: "Live Claude calls when an API key is set, canned answers otherwise", live: "Same, with a BAA-covered AI provider and audit logging", needs: "Anthropic or Vercel AI Gateway key; BAA for PHI" },
  { area: "Hosting and data", now: "Vercel preview; sample data stored in your browser only", live: "HIPAA-eligible hosting, encrypted Postgres, backups, access logs", needs: "Choice of HIPAA host (e.g. AWS, Aptible) and signed BAAs" },
  { area: "Arrow subscription", now: "Plan and billing page: $249 per clinician per month, 14-day trial (card required, no charge for 14 days), Stripe Checkout, Billing portal, and webhooks. Live when ARROW_BILLING_LIVE=true", live: "Same flow on live keys once ARROW_BILLING_LIVE=true is set", needs: "STRIPE_SECRET_KEY, NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY and STRIPE_WEBHOOK_SECRET in Vercel (test keys first)" },
  { area: "Locations", now: "Each sample practice has two locations. Switch between them or see all at once from the top bar; the schedule shows that site's clinicians and the owner view compares sites side by side. Patients, the inbox and billing are shared across sites", live: "Same, with locations added and named in setup", needs: "Nothing extra" },
  { area: "Patient payments", now: "Patient app checkout runs on Stripe test mode when a test key is set (live keys are refused); otherwise simulated", live: "Stripe Connect: card on file, tap to pay, daily payouts, Arrow fee as an application fee", needs: "Stripe platform account, Connect onboarding for each practice, a test key to try it now (STRIPE_SECRET_KEY=sk_test_…)" },
  { area: "Claims and eligibility", now: "Simulated 270/271 checks 7 days, 72 hours and the morning before each visit (replacement plans, coverage discovery, member ID, auth, payer order, estimates); diagnosis specificity scrub; 837P, ERA posting, denials", live: "Real-time eligibility with each payer, Medicare through HETS, claim submission, remits, prior auth", needs: "Clearinghouse contract: Stedi (JSON API for 270/271 and claims), Availity, Waystar or Optum (Change Healthcare); each also routes Medicare HETS checks" },
  { area: "E-prescribing", now: "Simulated send with safety checks", live: "Surescripts routing, EPCS for controlled substances", needs: "Certified eRx partner (DoseSpot, ScriptSure) and identity proofing" },
  { area: "Supplement dispensing", now: "Simulated orders, autoship, margin", live: "Drop-ship catalog with practitioner pricing", needs: "Fullscript or Wellevate partnership, or own fulfillment" },
  { area: "Texts, email, calls, voicemail", now: "Simulated; nothing leaves the app", live: "Two-way SMS, email, VoIP numbers, voice agent", needs: "Twilio (or Telnyx) with 10DLC registration, email domain setup" },
  { area: "Sending patients their records", now: "Send records on the chart emails a link that opens after a texted code. The email and text are simulated and the records stay in this browser", live: "Records held and codes checked on the server, real email and text, and a PDF attachment when the patient asks for one", needs: "The database, plus email and text providers that sign a BAA" },
  { area: "Partner booking API", now: "Simulated request and response", live: "Public API with keys, rate limits, and partner terms", needs: "API design review, partner agreements" },
  { area: "Bank accounts and bank feeds", now: "Plaid: Connect a bank in Finance opens Plaid Link (sandbox) when keys are set, then balances and transactions sync and reconcile against Stripe payouts, insurance deposits and bills. Sample accounts otherwise", live: "Same, on Plaid production, with transactions kept in Arrow's database and a webhook for new transactions", needs: "PLAID_CLIENT_ID and PLAID_SECRET (sandbox) in Vercel; production access from Plaid, then PLAID_ENV=production and ARROW_PLAID_LIVE=true" },
  { area: "Card spend", now: "Finance connects Ramp and Brex through their APIs when keys are set, and Amex and bank-issued business cards through Plaid with the bank accounts (credit accounts in a Plaid connection land in Card spend). Each charge is categorized and flows into the P&L. Sample transactions otherwise", live: "Same, with a daily sync and receipts matched to each charge", needs: "Ramp: RAMP_CLIENT_ID and RAMP_CLIENT_SECRET (scope transactions:read). Brex: BREX_API_TOKEN (transactions.card.readonly). Amex and bank cards: the Plaid keys above" },
  { area: "Bill pay and Arrow cards", now: "Sample bills with approvals; paying is simulated", live: "Bill pay and Arrow-issued cards", needs: "Bill pay partner and a card issuing program" },
  { area: "Users and security", now: "Team page with roles, invites, two-step sign-in settings and an activity log on sample data; the sign-in screen is a preview and the app does not require a login yet", live: "Enforced sign-in, SSO, passkeys, role permissions on every screen, break-glass access", needs: "Auth provider choice (e.g. WorkOS, Clerk)" },
  { area: "Video visits", now: "Video room uses this device's camera and microphone; the other side is simulated", live: "Two-way encrypted video with a waiting room and a link texted to the patient", needs: "Video provider with a BAA (e.g. Daily, Twilio Video, Zoom Video SDK)" },
  { area: "Faxes", now: "Sample fax inbox and sending", live: "Dedicated fax number, inbound faxes read and matched to charts, outbound referrals", needs: "Fax provider with a BAA (e.g. Documo, Phaxio, SRFax)" },
  { area: "Imaging orders", now: "Simulated orders and reports", live: "Orders sent to imaging centers, reports returned to the chart", needs: "Radiology interfaces (HL7) or a fax workflow per imaging center" },
  { area: "Payroll", now: "Finance reads payroll runs (wages, employer taxes, benefits) from Gusto's API when keys are set, and they flow into the P&L, the cash forecast and the bank feed. ADP RUN, Rippling and Paychex Flex connect with sample payrolls. Timesheets, overtime and commissions export as CSV", live: "Payroll from Gusto, ADP, Rippling and Paychex synced daily, and hours and commissions sent straight to payroll, until Arrow runs payroll itself", needs: "Gusto: GUSTO_ACCESS_TOKEN and GUSTO_COMPANY_UUID (demo first; GUSTO_ENV=production for live), then Gusto's OAuth app review. ADP Marketplace, Rippling and Paychex partner listings" },
];

export default function Settings() {
  const [ai, setAi] = useState<{ live: boolean; model: string | null } | null>(null);
  const [pay, setPay] = useState<{ mode: string; reason: string } | null>(null);
  const { reset, toast, data } = useStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const plaid = usePlaidStatus();
  const fin = useFinStatus();
  useEffect(() => {
    fetch("/api/ai").then((r) => r.json()).then(setAi).catch(() => setAi({ live: false, model: null }));
    fetch("/api/stripe").then((r) => r.json()).then(setPay).catch(() => setPay({ mode: "off", reason: "Couldn't reach the payments service." }));
  }, []);
  return (
    <div className="page stack s16">
      <PageHead title="Integrations" sub="What is connected today, and what each piece needs." />
      <div className="card row sb wrap">
        <div className="int-src"><span className="int-icons" aria-hidden="true" /><div><div className="b">AI status</div><div className="small muted">{ai ? (ai.live ? `Live: ${ai.model}` : "Demo mode: canned responses. Add an API key to turn on live AI.") : "Checking…"}</div></div></div>
        <span className={`pill ${ai?.live ? "ok" : ""}`}>{ai?.live ? "Live AI" : "Demo AI"}</span>
      </div>
      <div className="card row sb wrap">
        <div className="int-src"><Wordmark light="/partners/stripe.svg" dark="/partners/stripe-white.svg" alt="Stripe" w={468} h={222.5} height={30} /><div><div className="b">Payments status</div><div className="small muted">{pay ? pay.reason : "Checking…"}</div></div></div>
        <span className={`pill ${pay?.mode === "test" ? "ok" : ""}`}>{pay?.mode === "test" ? "Stripe test mode" : "Simulated"}</span>
      </div>
      <div className="card row sb wrap">
        <div className="int-src"><span className="int-icons" aria-hidden="true" /><div><div className="b">Bank feeds status</div><div className="small muted">{plaid ? plaid.reason : "Checking…"}</div></div></div>
        <span className={`pill ${plaid && plaid.mode !== "off" ? "ok" : ""}`}>{plaid?.mode === "sandbox" ? "Plaid sandbox" : plaid?.mode === "production" ? "Plaid live" : "Sample banks"}</span>
      </div>
      <div className="card row sb wrap">
        <div className="int-src"><span className="int-icons"><Icon src="/partners/gusto-icon.jpg" alt="Gusto" /><Icon src="/partners/ramp.jpg" alt="Ramp" /><Icon src="/partners/brex.jpg" alt="Brex" /></span><div><div className="b">Payroll and cards status</div><div className="small muted">{fin ? `Gusto: ${fin.gusto.live ? fin.gusto.reason : "sample payrolls"}. Ramp: ${fin.ramp.live ? "live" : "sample"}. Brex: ${fin.brex.live ? "live" : "sample"}. Amex and bank cards: ${plaid && plaid.mode !== "off" ? "through Plaid" : "sample"}.` : "Checking…"}</div></div></div>
        <span className={`pill ${fin && (fin.gusto.live || fin.ramp.live || fin.brex.live) ? "ok" : ""}`}>{fin && (fin.gusto.live || fin.ramp.live || fin.brex.live) ? "Live sources" : "Sample payroll and cards"}</span>
      </div>
      <div className="card row sb wrap">
        <div><div className="b">Sample data</div><div className="small muted">{data.practice} is fictional. Your changes are kept in this browser and roll forward each day. Reset to start the demo fresh.</div></div>
        {confirmReset
          ? <span className="row"><button className="btn" onClick={() => setConfirmReset(false)}>Keep my changes</button><button className="btn cta" onClick={() => { reset(); setConfirmReset(false); toast("Sample data reset"); }}>Yes, reset</button></span>
          : <button className="btn" onClick={() => setConfirmReset(true)}>Reset sample data</button>}
      </div>
      <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Integrations">
        <table className="t resp">
          <thead><tr><th>Area</th><th>Today</th><th>Production version</th><th>Needs from you</th></tr></thead>
          <tbody>{ROWS.map((r) => <tr key={r.area}><td className="b">{r.area}</td><td className="small">{r.now}</td><td className="small">{r.live}</td><td className="small">{r.needs}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}
