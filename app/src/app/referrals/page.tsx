"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { useQuery } from "@/lib/useQuery";
import { logAudit } from "@/lib/extras";
import { ago, date, uid } from "@/lib/format";
import type { Fax, Referral } from "@/lib/types";
import { Drawer, EmptyState, PageHead } from "@/components/ui";
import { BrandIcon, BrandName } from "@/components/BrandIcon";

const DOC_TYPES = ["Discharge summary", "Consult note", "Lab report", "Imaging report", "Prior authorization request", "Records request", "Referral", "Emergency visit summary", "Vaccine record request", "Other"];
const NEXT: Partial<Record<Referral["status"], { to: Referral["status"]; label: string; log: string }>> = {
  draft: { to: "sent", label: "Send by fax", log: "Sent by fax with the last note, problem list and medicines" },
  sent: { to: "scheduled", label: "Mark booked", log: "Specialist booked the visit" },
  scheduled: { to: "seen", label: "Consult note received", log: "Consult note received and filed to the chart" },
  seen: { to: "closed", label: "Close the loop", log: "Reviewed the consult note and closed the referral" },
  received: { to: "booked", label: "Book the visit", log: "Visit booked" },
};
const PILL: Record<Referral["status"], string> = { draft: "", sent: "warn", scheduled: "peri", seen: "ok", closed: "ok", received: "warn", booked: "ok" };
const LABEL: Record<Referral["status"], string> = { draft: "Draft", sent: "Waiting to be booked", scheduled: "Booked", seen: "Seen, note back", closed: "Closed", received: "New", booked: "Booked" };

/** One place for faxes in and out, and referrals in both directions, each tracked until the loop is closed. */
export default function Referrals() {
  const { data, update, toast } = useStore();
  const qr = useQuery("r");
  const qnew = useQuery("new");
  const [tab, setTab] = useState<"fax" | "out" | "in">("fax");
  const [fax, setFax] = useState<string | null>(null);
  const [ref, setRef] = useState<string | null>(null);
  const [fType, setFType] = useState("");
  const [fPt, setFPt] = useState("");
  const [form, setForm] = useState<{ patientId: string; party: string; specialty: string; reason: string; urgency: "routine" | "urgent" } | null>(null);
  useEffect(() => { if (qr) { setRef(qr); setTab(data.referrals?.find((r) => r.id === qr)?.dir === "in" ? "in" : "out"); } }, [qr, data.referrals]);
  useEffect(() => { if (qnew) { setTab("out"); setForm({ patientId: qnew, party: "", specialty: "Cardiology", reason: "", urgency: "routine" }); } }, [qnew]);
  const faxes = data.faxes ?? [];
  const refs = data.referrals ?? [];
  const pt = (id?: string) => data.patients.find((p) => p.id === id);
  const inbox = faxes.filter((f) => f.status === "new");
  const filed = faxes.filter((f) => f.status === "filed");
  const out = refs.filter((r) => r.dir === "out");
  const inc = refs.filter((r) => r.dir === "in");
  const openOut = out.filter((r) => r.status !== "closed").length;
  const cf = faxes.find((f) => f.id === fax);
  const cr = refs.find((r) => r.id === ref);
  const me = "Maria Lopez";

  function openFax(f: Fax) { setFax(f.id); setFType(f.docType); setFPt(f.patientId ?? ""); }
  function file() {
    if (!cf || !fPt) return;
    update((d) => {
      const f = d.faxes!.find((x) => x.id === cf.id)!;
      f.status = "filed"; f.docType = fType; f.patientId = fPt; f.filedAt = new Date().toISOString(); f.filedBy = me;
      logAudit(d, "Filed fax", `${fType} from ${f.from} to ${pt(fPt)?.name}`, me);
    });
    toast(`${fType} filed to ${pt(fPt)?.name}'s chart`);
    setFax(null);
  }
  function advance(r: Referral) {
    const n = NEXT[r.status];
    if (!n) return;
    update((d) => {
      const x = d.referrals!.find((y) => y.id === r.id)!;
      x.status = n.to; x.history.push({ at: new Date().toISOString(), text: n.log });
      if (n.to === "sent") { d.faxes = d.faxes ?? []; d.faxes.unshift({ id: uid("FX-"), from: x.party, fromNumber: "", pages: 6, receivedAt: new Date().toISOString(), docType: "Referral", patientId: x.patientId, summary: `Referral to ${x.party} for ${x.reason.toLowerCase()}`, status: "filed", dir: "out", filedAt: new Date().toISOString(), filedBy: me }); }
      logAudit(d, n.log.split(" ").slice(0, 3).join(" "), `${pt(x.patientId)?.name}, ${x.party}`);
    });
    toast(n.log);
  }
  function create() {
    if (!form || !form.party.trim()) return;
    const id = uid("REF-");
    update((d) => {
      d.referrals = d.referrals ?? [];
      d.referrals.unshift({ id, patientId: form.patientId, dir: "out", party: form.party.trim(), specialty: form.specialty, reason: form.reason.trim() || `Evaluation by ${form.specialty.toLowerCase()}`, status: "draft", at: new Date().toISOString(), via: "fax", urgency: form.urgency, history: [{ at: new Date().toISOString(), text: `Referral created by ${d.providers[0].name}` }] });
      logAudit(d, "Created referral", `${pt(form.patientId)?.name} to ${form.party.trim()}`);
    });
    setForm(null); setRef(id);
  }

  const refRow = (r: Referral) => (
    <button key={r.id} className="res-row" onClick={() => setRef(r.id)}>
      <div className="grow">
        <div className="b">{pt(r.patientId)?.name} {r.urgency === "urgent" && <span className="pill bad">Urgent</span>}</div>
        <div className="tiny muted">{r.dir === "out" ? "To" : "From"} {r.party} · {r.specialty} · {r.reason}</div>
      </div>
      <span className={`pill ${PILL[r.status]}`}>{LABEL[r.status]}</span>
    </button>
  );

  return (
    <div className="page stack s16">
      <PageHead title="Referrals and faxes" sub="Faxes are read and matched to a chart for staff to confirm. Referrals are tracked until the consult note is back.">
        <button className="btn cta" onClick={() => { setTab("out"); setForm({ patientId: data.patients[0].id, party: "", specialty: "Cardiology", reason: "", urgency: "routine" }); }}>New referral</button>
      </PageHead>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "fax"} className={tab === "fax" ? "on" : ""} onClick={() => setTab("fax")}>Fax inbox <span className="muted">{inbox.length}</span></button>
        <button role="tab" aria-selected={tab === "out"} className={tab === "out" ? "on" : ""} onClick={() => setTab("out")}>Referrals out <span className="muted">{openOut}</span></button>
        <button role="tab" aria-selected={tab === "in"} className={tab === "in" ? "on" : ""} onClick={() => setTab("in")}>Referrals in <span className="muted">{inc.filter((r) => r.status === "received").length}</span></button>
      </div>

      {tab === "fax" && (
        <>
          <div className="card">
            <div className="ch"><h2>To file <span className="muted">{inbox.length}</span></h2><span className="tiny muted">Fax number (555) 410-2290</span></div>
            {inbox.length === 0 ? <EmptyState icon="check" art="inbox" title="Fax inbox is clear" hint="New faxes show up here with a suggested patient and document type." /> : (
              <div className="list">
                {inbox.map((f) => (
                  <button key={f.id} className="res-row" onClick={() => openFax(f)}>
                    <div className="grow">
                      <div className="b">{f.docType} <span className="tiny muted">from <BrandName name={f.from} size={14} /></span></div>
                      <div className="tiny muted">{f.pages} pages · {ago(f.receivedAt)} · {f.patientId ? `Looks like ${pt(f.patientId)?.name}` : "No patient found on the cover sheet"}</div>
                    </div>
                    <span className="btn sm ink" aria-hidden="true">Review</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="card">
            <div className="ch"><h2>Filed and sent</h2></div>
            <div className="list">
              {filed.slice(0, 12).map((f) => (
                <div key={f.id} className="row sb">
                  <div><div className="b">{f.docType} <span className="tiny muted">{f.dir === "out" ? "to " : "from "}<BrandName name={f.from} size={14} /></span></div><div className="tiny muted">{pt(f.patientId)?.name ?? "No patient"} · {f.dir === "out" ? "Sent" : `Filed by ${f.filedBy}`} {f.filedAt ? ago(f.filedAt) : ""}</div></div>
                  <span className={`pill ${f.dir === "out" ? "peri" : "ok"}`}>{f.dir === "out" ? "Sent" : "Filed"}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {tab === "out" && (
        <>
          {form && (
            <div className="card stack">
              <h2>New referral</h2>
              <div className="grid g2">
                <label className="stack tiny">Patient<select className="in" value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })}>{data.patients.slice(0, 60).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
                <label className="stack tiny">Specialty<input className="in" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} /></label>
                <label className="stack tiny">Refer to<input className="in" value={form.party} onChange={(e) => setForm({ ...form, party: e.target.value })} placeholder="Practice or clinician" /></label>
                <label className="stack tiny">Urgency<select className="in" value={form.urgency} onChange={(e) => setForm({ ...form, urgency: e.target.value as "routine" | "urgent" })}><option value="routine">Routine</option><option value="urgent">Urgent</option></select></label>
              </div>
              <label className="stack tiny">Reason<input className="in" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="What you want the specialist to answer" /></label>
              <p className="tiny muted">The last visit note, problem list, medicines and insurance card go with it.</p>
              <div className="row"><button className="btn cta sm" onClick={create} disabled={!form.party.trim()}>Save draft</button><button className="btn sm ghost" onClick={() => setForm(null)}>Cancel</button></div>
            </div>
          )}
          <div className="card">
            <div className="ch"><h2>Open <span className="muted">{openOut}</span></h2></div>
            {openOut === 0 ? <EmptyState art="caught-up" title="No open referrals" /> : <div className="list">{out.filter((r) => r.status !== "closed").map(refRow)}</div>}
          </div>
          {out.some((r) => r.status === "closed") && <div className="card"><div className="ch"><h2>Closed</h2></div><div className="list">{out.filter((r) => r.status === "closed").map(refRow)}</div></div>}
        </>
      )}

      {tab === "in" && (
        <div className="card">
          {inc.length === 0 ? <EmptyState art="inbox" title="No referrals in" hint="Referrals sent to you by fax show up here." /> : <div className="list">{inc.map(refRow)}</div>}
        </div>
      )}

      {cf && (
        <Drawer title={`Fax from ${cf.from}`} onClose={() => setFax(null)} footer={<button className="btn cta" onClick={file} disabled={!fPt}>File to chart</button>}>
          <div className="stack">
            <div className="fax-page" aria-label="Fax preview">
              <div className="b small"><BrandName name={cf.from} /></div>
              <div className="tiny muted">{cf.fromNumber} · {cf.pages} pages · {date(cf.receivedAt, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</div>
              <p className="small">{cf.summary}</p>
            </div>
            <label className="stack tiny">Document type<select className="in" value={fType} onChange={(e) => setFType(e.target.value)}>{[...new Set([cf.docType, ...DOC_TYPES])].map((t) => <option key={t}>{t}</option>)}</select></label>
            <label className="stack tiny">Patient<select className="in" value={fPt} onChange={(e) => setFPt(e.target.value)}><option value="">Choose a patient</option>{data.patients.slice(0, 80).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <p className="tiny muted">{cf.patientId ? "Arrow matched the name and date of birth on the cover sheet. Check it before filing." : "No name on the cover sheet. Choose the patient before filing."}</p>
          </div>
        </Drawer>
      )}
      {cr && (
        <Drawer title={`${cr.dir === "out" ? "Referral to" : "Referral from"} ${cr.party}`} onClose={() => setRef(null)} footer={NEXT[cr.status] ? <button className="btn cta" onClick={() => advance(cr)}>{NEXT[cr.status]!.label}</button> : undefined}>
          <div className="stack">
            <div className="small"><Link href={`/patients/${cr.patientId}?tab=care`} className="b">{pt(cr.patientId)?.name}</Link> · {cr.specialty} · <span className={`pill ${PILL[cr.status]}`}>{LABEL[cr.status]}</span></div>
            <div className="small">{cr.reason}</div>
            <div className="note-sec">
              <h4>History</h4>
              <ol className="stack s8 small" style={{ paddingLeft: 18 }}>
                {cr.history.map((h, i) => <li key={i}>{h.text} <span className="tiny muted">· {date(h.at, { month: "short", day: "numeric" })}</span></li>)}
              </ol>
            </div>
          </div>
        </Drawer>
      )}
    </div>
  );
}
