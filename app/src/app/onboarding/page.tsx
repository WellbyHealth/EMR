"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import posthog from "posthog-js";
import { useStore } from "@/lib/store";
import { SPECIALTIES, SPECIALTY_LIST } from "@/lib/specialties";
import { stripeStatus, type StripeStatus } from "@/lib/pay-client";
import { uid } from "@/lib/format";
import type { Patient, SpecialtyId } from "@/lib/types";
import { BrandLogo } from "@/components/Brand";
import { BrandIcon, BrandName } from "@/components/BrandIcon";

const SOURCES: Record<string, string[]> = {
  insurance: ["athenahealth", "Tebra (Kareo)", "eClinicalWorks", "DrChrono", "Elation", "ModMed"],
  cash: ["Boulevard", "Zenoti", "Mindbody", "Jane", "Practice Better", "Vagaro"],
  vet: ["ezyVet", "Cornerstone", "AVImark", "Shepherd", "Digitail", "Vetspire"],
};
const STEPS = ["Your practice", "Bring your data", "Get paid", "Phones and AI", "Go live"];
const SAMPLE_CSV = `first_name,last_name,phone,email,dob
Avery,Sample,(555) 201-0001,avery.sample@example.com,1984-03-12
Jordan,Testcase,(555) 201-0002,jordan.t@example.com,1979-11-02
Riley,Demo,(555) 201-0003,riley.demo@example.com,1992-07-25
Casey,Fictional,(555) 201-0004,casey.f@example.com,1968-01-30
Morgan,Placeholder,(555) 201-0005,morgan.p@example.com,2001-05-18`;

interface Row { name: string; first: string; phone: string; email: string; dob: string }

/** Age from a date of birth in YYYY-MM-DD, MM/DD/YYYY or DD.MM.YYYY form. Unknown or impossible dates fall back to null. */
function ageFrom(dob: string): number | null {
  const v = dob.trim();
  let y: number, m: number, d: number;
  let x = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (x) { y = +x[1]; m = +x[2]; d = +x[3]; }
  else if ((x = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/))) { m = +x[1]; d = +x[2]; y = +x[3]; if (y < 100) y += y > new Date().getFullYear() % 100 ? 1900 : 2000; }
  else return null;
  const born = new Date(y, m - 1, d);
  if (isNaN(born.getTime()) || born.getMonth() !== m - 1) return null;
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() < m - 1 || (now.getMonth() === m - 1 && now.getDate() < d)) age--;
  return age >= 0 && age <= 120 ? age : null;
}

function parseCsv(text: string): { rows: Row[]; mapped: Record<string, string> } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return { rows: [], mapped: {} };
  const split = (l: string) => l.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
  const head = split(lines[0]).map((h) => h.toLowerCase());
  const find = (...keys: RegExp[]) => head.findIndex((h) => keys.some((k) => k.test(h)));
  const ix = { first: find(/^first/, /given/), last: find(/^last/, /surname|family/), name: find(/^(full_?)?name$/, /patient/), phone: find(/phone|mobile|cell/), email: find(/mail/), dob: find(/dob|birth/) };
  const mapped: Record<string, string> = {};
  Object.entries(ix).forEach(([k, i]) => { if (i >= 0) mapped[k] = head[i]; });
  const rows = lines.slice(1, 501).map(split).map((c) => {
    const first = ix.first >= 0 ? c[ix.first] : (ix.name >= 0 ? (c[ix.name] ?? "").split(" ")[0] : "");
    const name = ix.first >= 0 ? `${c[ix.first] ?? ""} ${ix.last >= 0 ? c[ix.last] ?? "" : ""}`.trim() : ix.name >= 0 ? c[ix.name] ?? "" : "";
    return { name, first, phone: ix.phone >= 0 ? c[ix.phone] ?? "" : "", email: ix.email >= 0 ? c[ix.email] ?? "" : "", dob: ix.dob >= 0 ? c[ix.dob] ?? "" : "" };
  }).filter((r) => r.name);
  return { rows, mapped };
}

export default function Onboarding() {
  const { specialty, setSpecialty, update } = useStore();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [spec, setSpec] = useState<SpecialtyId>(specialty);
  const [name, setName] = useState(SPECIALTIES[specialty].practice);
  const [providers, setProviders] = useState(3);
  const [stateCode, setStateCode] = useState("CA");
  const [source, setSource] = useState("");
  const [csv, setCsv] = useState("");
  const [migrating, setMigrating] = useState<number | null>(null);
  const [stripe, setStripe] = useState<StripeStatus | null>(null);
  const [opts, setOpts] = useState({ cardOnFile: true, textToPay: true, memberships: true, deposits: false });
  const [phone, setPhone] = useState("");
  const [agents, setAgents] = useState({ voice: true, chat: true, partner: true, scribe: true });
  const [invites, setInvites] = useState("");
  const cfg = SPECIALTIES[spec];
  const parsed = useMemo(() => parseCsv(csv), [csv]);
  const area = { CA: "415", NY: "212", TX: "512", FL: "305", IL: "312", WA: "206" }[stateCode] ?? "555";
  const numbers = [`(${area}) 555-0142`, `(${area}) 555-0177`, `(${area}) 555-0190`];

  useEffect(() => { stripeStatus().then(setStripe); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [step]);
  useEffect(() => { setName(SPECIALTIES[spec].practice); setSource(""); }, [spec]);
  useEffect(() => { if (!phone || !numbers.includes(phone)) setPhone(numbers[0]); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [stateCode]);

  const counts = { patients: 1840 + parsed.rows.length, appointments: 9620, notes: 14210, balances: 312, documents: 4480 };
  function migrate() {
    posthog.capture("onboarding_migration_started", { source, specialty: spec, csv_record_count: parsed.rows.length });
    setMigrating(0);
    let p = 0;
    const t = window.setInterval(() => {
      p = Math.min(100, p + 7 + Math.random() * 9);
      setMigrating(p);
      if (p >= 100) window.clearInterval(t);
    }, 160);
  }

  const canNext = [name.trim().length > 1, migrating === 100, true, !!phone, true][step];

  function goLive() {
    const inviteList = invites.split(/[\s,;]+/).filter((e) => /@/.test(e)).slice(0, 20);
    posthog.capture("onboarding_completed", { specialty: spec, practice_kind: cfg.kind, providers, source: source || "Spreadsheet", imported_count: parsed.rows.length, payments_mode: stripe?.mode === "test" ? "stripe-test" : "simulated", agents_enabled: Object.entries(agents).filter(([, v]) => v).map(([k]) => k), invited_count: inviteList.length });
    setSpecialty(spec);
    update((d) => {
      d.practice = name.trim();
      const imported: Patient[] = parsed.rows.map((r) => ({
        id: uid("pt"), name: d.kind === "vet" ? `${r.first}'s pet` : r.name, firstName: r.first || r.name.split(" ")[0], age: ageFrom(r.dob) ?? 40, sex: "F",
        phone: r.phone || "(555) 000-0000", email: r.email || "", payer: d.kind === "insurance" ? "Self-pay" : d.kind === "vet" ? "Self-pay" : "Self-pay", memberId: "", status: "new", tags: ["Imported"], problems: [], meds: [], allergies: [], vitals: [], balance: 0, ltv: 0, notes: [], consentMarketing: false,
        ...(d.kind === "vet" ? { pet: { species: "Dog", breed: "Mixed", owner: r.name, weightLb: 40 } } : {}),
      }));
      d.patients.unshift(...imported);
      d.setup = { source: source || "Spreadsheet", imported: imported.length, payments: stripe?.mode === "test" ? "stripe-test" : "simulated", phone, team: inviteList, agents: Object.entries(agents).filter(([, v]) => v).map(([k]) => k), at: new Date().toISOString() };
      d.activity.unshift({ at: new Date().toISOString(), text: `${d.practice} went live on Arrow. Migrated from ${source || "a spreadsheet"}${imported.length ? `, plus ${imported.length} records from your CSV` : ""}.`, module: "Setup" });
    });
    router.push("/");
  }

  return (
    <div className="ob">
      <header className="ob-top">
        <Link href="/" className="logo" aria-label="Arrow home"><BrandLogo size={28} /></Link>
        <Link href="/" className="btn ghost sm" style={{ marginLeft: "auto" }}>Exit</Link>
      </header>
      <div className="ob-steps" aria-label="Progress">
        {STEPS.map((s, i) => <button key={s} className={i === step ? "on" : i < step ? "done" : ""} onClick={() => i < step && setStep(i)} disabled={i > step}><span>{i < step ? "✓" : i + 1}</span>{s}</button>)}
      </div>

      <main className="ob-card card">
        {step === 0 && (
          <div className="stack s16">
            <div className="wel-art" aria-hidden="true"><img src="/welcome/onboarding.webp" alt="" /></div>
            <div><h1>Let&apos;s set up your practice</h1><p className="muted" style={{ marginTop: 6 }}>Pick the kind of practice you run. Arrow sets up visit types, billing, forms and AI for it.</p></div>
            <div className="ob-types">
              {SPECIALTY_LIST.map((s) => (
                <button key={s.id} className={s.id === spec ? "on" : ""} onClick={() => setSpec(s.id)}>
                  <b>{s.name}</b>
                  <span className="tiny muted">{s.kind === "insurance" ? "Insurance billing, prior auth, claims" : s.kind === "vet" ? "Pets, owners, vaccines, pharmacy" : "Cash pay, memberships, packages"}</span>
                </button>
              ))}
            </div>
            <div className="grid g3">
              <label className="field"><span>Practice name</span><input className="in" value={name} onChange={(e) => setName(e.target.value)} /></label>
              <label className="field"><span>Providers</span><input className="in" type="number" min={1} max={50} value={providers} onChange={(e) => setProviders(Math.max(1, Math.min(50, Number(e.target.value) || 1)))} /></label>
              <label className="field"><span>State</span><select className="in" value={stateCode} onChange={(e) => setStateCode(e.target.value)}>{["CA", "NY", "TX", "FL", "IL", "WA"].map((s) => <option key={s}>{s}</option>)}</select></label>
            </div>
            <div className="small muted">Set up for you: {cfg.visitTypes.length} visit types ({cfg.visitTypes.slice(0, 3).map((v) => v.name).join(", ")}…), {cfg.kind === "insurance" ? `${cfg.payers.length} payer connections` : `${cfg.memberships.length} membership plans`}, intake forms and consent templates.</div>
          </div>
        )}

        {step === 1 && (
          <div className="stack s16">
            <div><h1>Bring your data, free</h1><p className="muted" style={{ marginTop: 6 }}>Pick where you&apos;re coming from. Our migration team moves charts, schedules, balances and documents, and checks every record before you switch.</p></div>
            <div className="ob-src">
              {[...SOURCES[cfg.kind], "Spreadsheet (CSV)"].map((s) => <button key={s} className={s === source ? "on" : ""} onClick={() => { setSource(s); setMigrating(null); }}><BrandName name={s} size={16} /></button>)}
            </div>
            {source === "Spreadsheet (CSV)" && (
              <div className="stack">
                <div className="small muted">The file is read in your browser and never leaves it.</div>
                <div className="row wrap">
                  <label className="btn sm">Choose CSV<input type="file" accept=".csv,text/csv" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) setCsv((await f.text()).slice(0, 200000)); }} /></label>
                  <button className="btn sm" onClick={() => setCsv(SAMPLE_CSV)}>Use a sample file</button>
                </div>
                {parsed.rows.length > 0 && (
                  <div className="card pad0 tw" tabIndex={0} role="region" aria-label="Imported records">
                    <div className="small" style={{ padding: "10px 14px" }}>{parsed.rows.length} records found. Columns matched: {Object.entries(parsed.mapped).map(([k, v]) => `${v} → ${k}`).join(", ")}</div>
                    <table className="t"><thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Date of birth</th></tr></thead>
                      <tbody>{parsed.rows.slice(0, 5).map((r, i) => <tr key={i}><td>{r.name}</td><td>{r.phone}</td><td>{r.email}</td><td>{r.dob}</td></tr>)}</tbody></table>
                  </div>
                )}
              </div>
            )}
            {source && (source !== "Spreadsheet (CSV)" || parsed.rows.length > 0) && (
              migrating === null ? (
                <button className="btn ink" style={{ alignSelf: "flex-start" }} onClick={migrate}>Start migration from {source}</button>
              ) : (
                <div className="stack">
                  <div className="bar" style={{ height: 10 }}><i style={{ width: `${migrating}%`, transition: "width .15s" }} /></div>
                  <div className="grid g3 small">
                    {Object.entries(counts).map(([k, v]) => <div key={k} className="row sb"><span className="muted">{k[0].toUpperCase() + k.slice(1)}</span><span className="b">{Math.round((v * migrating) / 100).toLocaleString()}</span></div>)}
                  </div>
                  <div className="small">{migrating < 100 ? <span className="dots">Mapping and verifying records</span> : <span className="up b">✓ Migration preview complete. In production our team verifies every record with you before go-live.</span>}</div>
                </div>
              )
            )}
          </div>
        )}

        {step === 2 && (
          <div className="stack s16">
            <div><h1>Get paid in one place</h1><p className="muted" style={{ marginTop: 6 }}>Card on file, text-to-pay, memberships and online payments go straight into billing, so you don't need a separate card processor.</p></div>
            <div className={`note-${stripe?.mode === "test" ? "ok" : "warn"} small`}>
              <b>{stripe?.mode === "test" ? "Stripe test mode connected." : "Simulated payments."}</b> {stripe?.reason ?? "Checking payments…"}
            </div>
            <div className="ob-toggles">
              {([["cardOnFile", "Save a card on file at booking"], ["textToPay", "Text-to-pay links for balances"], ["memberships", "Memberships and packages"], ["deposits", "Deposits for new patients"]] as [keyof typeof opts, string][]).map(([k, l]) => (
                <label key={k} className="row"><input type="checkbox" checked={opts[k]} onChange={(e) => setOpts({ ...opts, [k]: e.target.checked })} /> {l}</label>
              ))}
            </div>
            <div className="card" style={{ background: "var(--cream)" }}>
              <div className="row sb"><span className="b">Pricing</span><span className="b">2.9% + 30¢ per card payment</span></div>
              <p className="small muted" style={{ marginTop: 6 }}>One rate covers processing and the software. Payouts go to your bank daily. Going live needs your business details and bank account through Stripe, which we&apos;ll do together.</p>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="stack s16">
            <div><h1>Phones and AI</h1><p className="muted" style={{ marginTop: 6 }}>Pick a number for texts and calls (or keep yours), and choose what Arrow handles for you.</p></div>
            <div className="ob-src">{numbers.map((n) => <button key={n} className={n === phone ? "on" : ""} onClick={() => setPhone(n)}>{n}</button>)}</div>
            <div className="ob-toggles">
              {([["scribe", "Ambient AI scribe drafts every note"], ["voice", "Voice agent answers calls 24/7"], ["chat", "Chat agent books from your website and texts"], ["partner", "Let outside AI assistants book through your API"]] as [keyof typeof agents, string][]).map(([k, l]) => (
                <label key={k} className="row"><input type="checkbox" checked={agents[k]} onChange={(e) => setAgents({ ...agents, [k]: e.target.checked })} /> {l}</label>
              ))}
            </div>
            <label className="field"><span>Invite your team (emails, optional)</span><textarea className="in" rows={2} value={invites} onChange={(e) => setInvites(e.target.value)} placeholder="frontdesk@yourpractice.com, billing@yourpractice.com" /><span className="tiny muted">Preview only: no invitations are sent.</span></label>
          </div>
        )}

        {step === 4 && (
          <div className="stack s16">
            <div><h1>Ready to go live</h1><p className="muted" style={{ marginTop: 6 }}>Here&apos;s your setup. You can change any of it later in Integrations.</p></div>
            <div className="list">
              <div className="row sb"><span className="muted">Practice</span><span className="b">{name} · {cfg.name} · {providers} providers · {stateCode}</span></div>
              <div className="row sb"><span className="muted">Data</span><span className="b">{source || "Start fresh"}{parsed.rows.length ? ` + ${parsed.rows.length} CSV records` : ""}</span></div>
              <div className="row sb"><span className="muted">Payments</span><span className="b">{stripe?.mode === "test" ? "Stripe (test mode)" : "Simulated"} · {Object.entries(opts).filter(([, v]) => v).length} options on</span></div>
              <div className="row sb"><span className="muted">Phone</span><span className="b">{phone}</span></div>
              <div className="row sb"><span className="muted">AI</span><span className="b">{Object.values(agents).filter(Boolean).length} of 4 agents on</span></div>
            </div>
            <p className="small muted">In this preview, going live loads sample {cfg.name.toLowerCase()} data under your practice name so you can try everything.</p>
          </div>
        )}

        <div className="row sb ob-nav">
          <button className="btn ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>Back</button>
          {step < 4 ? <button className="btn ink" onClick={() => setStep((s) => s + 1)} disabled={!canNext}>{step === 1 && migrating !== 100 ? "Run the migration to continue" : "Continue"}</button>
            : <button className="btn cta" onClick={goLive}>Go live</button>}
        </div>
        {step === 1 && <button className="btn ghost sm" style={{ alignSelf: "center" }} onClick={() => { setSource("Start fresh"); setMigrating(100); setStep(2); }}>Skip, start fresh</button>}
      </main>
    </div>
  );
}
