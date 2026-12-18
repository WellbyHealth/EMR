"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useQuery } from "@/lib/useQuery";
import { ago, date, time } from "@/lib/format";
import { Kpi, PageHead } from "@/components/ui";
import { PayerMark } from "@/components/PayerMark";
import { Icon } from "@/components/Icon";
import { TIco, moduleTone } from "@/components/Tone";
import { LiveAnna } from "@/components/LiveAnna";
import { CallConsole } from "@/components/CallConsole";

type Tab = "receptionist" | "scribe" | "dictation" | "billing";
const TABS: [Tab, string][] = [["receptionist", "Receptionist"], ["scribe", "Scribe"], ["dictation", "Dictation"], ["billing", "Billing agent"]];
const DAY = 86400000;

/**
 * Anna in one place: the voice receptionist, the scribe, dictation and the billing agent.
 * Each tab shows what she did and where to check it, so the AI work is visible instead of buried in other screens.
 */
export default function AnnaPage() {
  const { data, ask, specialty } = useStore();
  const qTab = useQuery("tab");
  const [tab, setTab] = useState<Tab>("receptionist");
  useEffect(() => { if (qTab && TABS.some(([k]) => k === qTab)) setTab(qTab as Tab); }, [qTab]);
  const ortho = specialty === "surgery-center" || specialty === "spine-ortho";

  const m = useMemo(() => {
    const now = Date.now();
    const agentAppts = data.appointments.filter((a) => a.source.startsWith("Arrow") || a.source === "Partner AI assistant");
    const booked = agentAppts.filter((a) => Math.abs(new Date(a.start).getTime() - now) < 14 * DAY);
    const notes = data.patients.flatMap((p) => p.notes.filter((n) => n.aiDrafted).map((n) => ({ p, n }))).sort((a, b) => b.n.date.localeCompare(a.n.date));
    const fixes = data.claims.filter((c) => c.aiNote && c.status !== "paid");
    return { booked, notes, fixes };
  }, [data]);

  return (
    <div className="page stack s16">
      <PageHead title="Anna" sub={`Anna answers your phones, writes ${ortho ? "orthopedic " : ""}notes from the visit or your dictation, and works your claims. Everything she does lands on the same record, and you can check any of it here.`}>
        <span className="pill ok anna-on"><span className="live-dot" aria-hidden="true" /> On duty</span>
        <button className="btn peri" onClick={() => ask("What did you do for the practice today, and what still needs a person?")}><Icon name="ask" /> Ask Anna</button>
      </PageHead>

      <div className="grid g3">
        <Kpi tone="info" icon="phone" label="Booked by Anna" value={String(m.booked.length)} delta="Phone, chat and partner AI, ±14 days" up />
        <Kpi tone="note" icon="mic" label="Notes Anna drafted" value={String(m.notes.length)} delta={`About ${Math.round((m.notes.length * 11) / 60)} provider hours saved`} up />
        <Kpi tone="warn" icon="claim" label="Claims with a fix ready" value={String(m.fixes.length)} delta="Waiting for a person to approve" />
      </div>

      <div className="seg" role="tablist" aria-label="What Anna does">
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      {tab === "receptionist" && (
        <>
          <LiveAnna />
          <CallConsole />
          <section className="card pad0 tw" aria-labelledby="anna-bk-h">
            <div className="ch" style={{ padding: "16px 16px 0" }}><h2 id="anna-bk-h" className="h3">Visits Anna booked</h2><Link href="/schedule" className="btn sm">Calendar</Link></div>
            <table className="t resp">
              <thead><tr><th>Patient</th><th>When</th><th>Visit</th><th>How</th></tr></thead>
              <tbody>
                {[...m.booked].sort((a, b) => a.start.localeCompare(b.start)).filter((a) => new Date(a.start).getTime() > Date.now() - DAY).slice(0, 8).map((a) => (
                  <tr key={a.id}>
                    <td className="b">{data.patients.find((p) => p.id === a.patientId)?.name}</td>
                    <td className="nowrap">{date(a.start, { weekday: "short", month: "short", day: "numeric" })}, {time(a.start)}</td>
                    <td>{a.type}</td>
                    <td><span className="pill">{a.source === "Arrow voice agent" ? "Phone" : a.source === "Arrow chat agent" ? "Chat" : "Partner AI"}</span></td>
                  </tr>
                ))}
                {m.booked.length === 0 && <tr><td colSpan={4} className="empty">Nothing booked by Anna yet.</td></tr>}
              </tbody>
            </table>
          </section>
        </>
      )}

      {tab === "scribe" && (
        <>
          <section className="card anna-how">
            <div className="row top" style={{ gap: 12 }}>
              <TIco tone="note" icon="mic" />
              <div className="grow">
                <h2 className="h3">{ortho ? "Orthopedic scribe" : "AI scribe"}</h2>
                <p className="small muted">{ortho
                  ? "Anna listens to the visit and writes the note in your format. She records which side, the exam findings by joint, and what the imaging shows. She codes the diagnosis to the most specific ICD-10 code, and adds the CPT codes and modifiers such as RT, LT and 25."
                  : "Anna listens to the visit and writes the note in your format, with diagnosis and procedure codes ready to check."} You read it, change anything, and sign.</p>
              </div>
            </div>
          </section>
          <TodayVisits label="Start the scribe on a visit today" />
          <RecentNotes rows={m.notes.slice(0, 6)} />
        </>
      )}

      {tab === "dictation" && (
        <>
          <section className="card anna-how">
            <div className="row top" style={{ gap: 12 }}>
              <TIco tone="info" icon="mic" />
              <div className="grow">
                <h2 className="h3">Dictation</h2>
                <p className="small muted">Talk the way you would to a transcriptionist. Anna turns it into a finished note with codes{data.asc ? ", and drafts each op note from the case record so you only need to check it and sign" : ""}. Open a visit and pick Dictate.</p>
              </div>
            </div>
          </section>
          {data.asc && <OpNotes />}
          <TodayVisits label="Dictate a note for a visit today" />
        </>
      )}

      {tab === "billing" && (
        <section className="card pad0 tw" aria-labelledby="anna-bill-h">
          <div className="ch" style={{ padding: "16px 16px 0" }}><h2 id="anna-bill-h" className="h3">Claims Anna is working</h2><Link href="/rcm" className="btn sm">Open billing</Link></div>
          <table className="t resp">
            <thead><tr><th>Patient</th><th>Payer</th><th>What Anna did</th><th>Status</th></tr></thead>
            <tbody>
              {m.fixes.slice(0, 10).map((c) => (
                <tr key={c.id}>
                  <td><span className="b">{data.patients.find((p) => p.id === c.patientId)?.name}</span><span className="tiny muted mono cell-sub">{c.id} · {c.codes.join(", ")}</span></td>
                  <td><PayerMark payer={c.payer} /></td>
                  <td className="small"><span className="ai-line">{c.aiNote}</span></td>
                  <td><span className={`pill ${c.status === "denied" ? "bad" : c.status === "submitted" ? "" : "warn"}`}>{c.status === "denied" ? "Denied, fix ready" : c.status === "prior-auth" ? "Prior auth" : c.status === "ready" ? "Ready to send" : c.status === "submitted" ? "Submitted" : "Checking coverage"}</span></td>
                </tr>
              ))}
              {m.fixes.length === 0 && <tr><td colSpan={4} className="empty">No claims need Anna right now.</td></tr>}
            </tbody>
          </table>
        </section>
      )}

      <section className="card" aria-labelledby="anna-log-h">
        <div className="ch"><h2 id="anna-log-h" className="h3">Everything Anna did today</h2></div>
        <div className="list">
          {data.activity.slice(0, 8).map((a, i) => {
            const t = moduleTone(a.module);
            return (
              <div key={i} className="row top">
                <TIco tone={t.tone} icon={t.icon} size={12} />
                <div className="grow"><div className="small">{a.text}</div><div className="tiny muted">{a.module} · {ago(a.at)}</div></div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function TodayVisits({ label }: { label: string }) {
  const { data } = useStore();
  const today = new Date().toDateString();
  const rows = data.appointments
    .filter((a) => new Date(a.start).toDateString() === today && a.status !== "cancelled" && a.status !== "no-show")
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, 8);
  return (
    <section className="card pad0 tw" aria-label={label}>
      <div className="ch" style={{ padding: "16px 16px 0" }}><h2 className="h3">{label}</h2></div>
      <table className="t resp">
        <thead><tr><th>Time</th><th>Patient</th><th>Visit</th><th className="right">Open</th></tr></thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id}>
              <td className="nowrap">{time(a.start)}</td>
              <td className="b">{data.patients.find((p) => p.id === a.patientId)?.name}</td>
              <td>{a.type}</td>
              <td className="right"><Link className="btn sm" href={`/visit/${a.id}`}><Icon name="mic" size={14} /> {a.status === "done" ? "Review note" : "Open visit"}</Link></td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={4} className="empty">No visits today.</td></tr>}
        </tbody>
      </table>
    </section>
  );
}

function RecentNotes({ rows }: { rows: { p: { id: string; name: string }; n: { id: string; date: string; visitType: string; signed: boolean; codes: string[] } }[] }) {
  return (
    <section className="card pad0 tw" aria-labelledby="anna-notes-h">
      <div className="ch" style={{ padding: "16px 16px 0" }}><h2 id="anna-notes-h" className="h3">Notes Anna drafted</h2></div>
      <table className="t resp">
        <thead><tr><th>Patient</th><th>Visit</th><th>Codes</th><th>Status</th></tr></thead>
        <tbody>
          {rows.map(({ p, n }) => (
            <tr key={n.id}>
              <td><Link href={`/patients/${p.id}`} className="b ul">{p.name}</Link><span className="tiny muted cell-sub">{date(n.date, { month: "short", day: "numeric" })}</span></td>
              <td>{n.visitType}</td>
              <td className="mono small">{n.codes.slice(0, 3).join(", ")}</td>
              <td>{n.signed ? <span className="pill ok">Signed</span> : <span className="pill notec">To sign</span>}</td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={4} className="empty">No drafted notes yet.</td></tr>}
        </tbody>
      </table>
    </section>
  );
}

function OpNotes() {
  const { data } = useStore();
  const cases = (data.asc?.cases ?? []).filter((c) => (c.stage === "pacu" || c.stage === "discharged") && !c.opNote?.signedAt).slice(0, 8);
  return (
    <section className="card pad0 tw" aria-labelledby="anna-op-h">
      <div className="ch" style={{ padding: "16px 16px 0" }}><h2 id="anna-op-h" className="h3">Op notes drafted and waiting for a signature</h2></div>
      <table className="t resp">
        <thead><tr><th>Patient</th><th>Procedure</th><th>Surgeon</th><th className="right">Open</th></tr></thead>
        <tbody>
          {cases.map((c) => (
            <tr key={c.id}>
              <td className="b">{data.patients.find((p) => p.id === c.patientId)?.name}</td>
              <td>{c.procedure}</td>
              <td>{data.providers.find((p) => p.id === c.surgeonId)?.name}</td>
              <td className="right"><Link className="btn sm" href={`/surgery/${c.id}`}>Check and sign</Link></td>
            </tr>
          ))}
          {cases.length === 0 && <tr><td colSpan={4} className="empty">Every op note is signed.</td></tr>}
        </tbody>
      </table>
    </section>
  );
}
