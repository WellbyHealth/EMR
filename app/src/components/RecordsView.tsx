"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { decodeRef } from "@/lib/links";
import { logAudit } from "@/lib/extras";
import { date } from "@/lib/format";
import { CODE_MINUTES, CODE_TRIES, codeLive, newCode, phoneEnd, recordContents, shareState, type RecordShare } from "@/lib/records";
import type { Patient } from "@/lib/types";
import { Icon } from "@/components/Icon";

const long = (iso: string) => date(iso, { month: "long", day: "numeric", year: "numeric" });

/** What a patient sees from the emailed link: a code check, then their records, which they can save as a PDF. */
export function RecordsView({ refId }: { refId: string }) {
  const { data, specialty, setSpecialty } = useStore();
  const { id, specialty: want } = decodeRef(refId);
  // The link names its sample practice, so it opens the right one whatever this browser last showed.
  useEffect(() => { if (want && want !== specialty) setSpecialty(want); }, [want, specialty, setSpecialty]);
  const [ok, setOk] = useState(false);
  if (want && want !== specialty) return <main className="boot"><p className="muted">Opening your records…</p></main>;

  const share = data.recordShares?.find((x) => x.id === id && x.via === "link");
  const p = share && data.patients.find((x) => x.id === share.patientId);
  if (!share || !p || shareState(share) !== "open") {
    return (
      <Gate practice={data.practice} title="This link doesn't work anymore">
        <p className="small muted">Links to records stop working after a few days. Contact {data.practice} and ask for a new one.</p>
      </Gate>
    );
  }
  return ok ? <Records p={p} share={share} /> : <CodeCheck p={p} share={share} onOk={() => setOk(true)} />;
}

function Gate({ practice, title, children }: { practice: string; title: string; children: React.ReactNode }) {
  return (
    <main className="portal rec-gate">
      <div className="card stack s16">
        <div className="tiny muted">{practice}</div>
        <h1>{title}</h1>
        {children}
      </div>
    </main>
  );
}

function CodeCheck({ p, share, onOk }: { p: Patient; share: RecordShare; onOk: () => void }) {
  const { data, update } = useStore();
  const [entry, setEntry] = useState("");
  const [err, setErr] = useState("");
  const sent = share.code;
  const change = (fn: (x: RecordShare) => void) => update((d) => { const x = d.recordShares?.find((y) => y.id === share.id); if (x) fn(x); });

  function text() {
    change((x) => { x.code = newCode(); });
    setEntry(""); setErr("");
  }
  function check(e: React.FormEvent) {
    e.preventDefault();
    if (!sent || !codeLive(sent)) { setErr("That code has expired. Text yourself a new one."); return; }
    if (entry !== sent.value) {
      const left = CODE_TRIES - sent.tries - 1;
      change((x) => { if (x.code) x.code.tries++; });
      setEntry("");
      setErr(left > 0 ? `That code doesn't match. You have ${left} ${left === 1 ? "try" : "tries"} left.` : "That was too many tries. Text yourself a new code.");
      return;
    }
    update((d) => {
      const x = d.recordShares?.find((y) => y.id === share.id);
      if (!x) return;
      x.code = undefined;
      x.openedAt = x.openedAt ?? Date.now();
      logAudit(d, "Patient opened records", `${p.name}, code checked`, p.pet?.owner ?? p.name);
    });
    onOk();
  }

  return (
    <Gate practice={data.practice} title="Your records are ready">
      {!sent ? (
        <>
          <p className="small">To check it&apos;s you, we&apos;ll text a code to the phone ending in {phoneEnd(p.phone)}.</p>
          <button className="btn cta big" onClick={text}>Text me a code</button>
        </>
      ) : (
        <form className="stack s12" onSubmit={check}>
          <label className="field"><span>Enter the 6-digit code we texted to the phone ending in {phoneEnd(p.phone)}</span>
            <input className="in rec-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={entry} onChange={(e) => setEntry(e.target.value.replace(/\D/g, ""))} autoFocus aria-describedby="rec-err" />
          </label>
          <p id="rec-err" role="alert" className="small down">{err}</p>
          <button className="btn cta big" disabled={entry.length !== 6 || !codeLive(sent)}>Open my records</button>
          <button type="button" className="btn big" onClick={text}>Text a new code</button>
          {codeLive(sent) && <p className="note-warn small">This is a demo, so no text was sent. The code is <b>{sent.value}</b> and it works for {CODE_MINUTES} minutes.</p>}
        </form>
      )}
      <p className="tiny muted">Phone number changed? Call {data.practice} to update it.</p>
    </Gate>
  );
}

function Records({ p, share }: { p: Patient; share: RecordShare }) {
  const { data, specialty } = useStore();
  const c = recordContents(data, p, specialty);
  const has = (k: RecordShare["parts"][number]) => share.parts.includes(k);
  const prov = (id: string) => data.providers.find((x) => x.id === id)?.name ?? "";
  return (
    <main className="page idr-pack recs-page">
      <div className="row sb wrap noprint rec-bar">
        <span className="tiny muted">Sample data. Once you save a copy, keep it somewhere private.</span>
        <button className="btn cta" onClick={() => window.print()}>Save as PDF or print</button>
      </div>
      <article className="doc">
        <header className="doc-h">
          <div>
            <div className="tiny muted">{data.practice}</div>
            <h1>Records for {p.name}</h1>
            <div className="small muted">{p.pet ? `${p.pet.species}, ${p.pet.breed} · Owner ${p.pet.owner}` : `Age ${p.age}`}</div>
          </div>
          <div className="small">Sent {long(new Date(share.sentAt).toISOString())}</div>
        </header>

        {has("summary") && (
          <section>
            <h2>Problems, medicines and allergies</h2>
            <dl className="doc-kv">
              <dt>Problems</dt><dd>{p.problems.map((x) => x.label).join(", ") || "None recorded"}</dd>
              <dt>Medicines</dt><dd>{p.meds.join(", ") || "None recorded"}</dd>
              <dt>Allergies</dt><dd>{p.allergies.join(", ") || "None known"}</dd>
            </dl>
          </section>
        )}
        {has("notes") && c.notes.length > 0 && (
          <section className="rec-long">
            <h2>Visit notes</h2>
            {c.notes.map((n) => (
              <div key={n.id} className="rec-item">
                <h3>{n.visitType}, {long(n.date)}</h3>
                <p className="tiny muted">{n.signedBy ?? prov(n.providerId)}</p>
                {n.sections.map((s) => <p key={s.title} className="rec-text"><b>{s.title}.</b> {s.body}</p>)}
                {(n.addenda ?? []).map((a, i) => <p key={i} className="rec-text"><b>Added {long(a.at)} by {a.by}.</b> {a.text}</p>)}
              </div>
            ))}
          </section>
        )}
        {has("labs") && c.labs.length > 0 && (
          <section className="rec-long">
            <h2>Lab results</h2>
            {c.labs.map((l) => (
              <div key={l.id} className="rec-item">
                <h3>{l.test}, {long(l.resultAt ?? l.orderedAt)}</h3>
                {l.status === "resulted" && <p className="tiny muted">Your clinician hasn&apos;t reviewed this result yet.</p>}
                {!!l.lines?.length && (
                  <table className="t dense">
                    <thead><tr><th>Test</th><th>Result</th><th>Usual range</th></tr></thead>
                    <tbody>{l.lines.map((x) => <tr key={x.name}><td>{x.name}</td><td className={x.flag ? "b" : undefined}>{x.value}{x.flag === "H" ? " (high)" : x.flag === "L" ? " (low)" : ""}</td><td>{x.range}</td></tr>)}</tbody>
                  </table>
                )}
              </div>
            ))}
          </section>
        )}
        {has("imaging") && c.imaging.length > 0 && (
          <section className="rec-long">
            <h2>Imaging reports</h2>
            {c.imaging.map((x) => (
              <div key={x.id} className="rec-item">
                <h3>{x.study}, {long(x.resultAt ?? x.orderedAt)}</h3>
                <p className="tiny muted">{x.facility}{x.status === "resulted" ? ". Your clinician hasn't reviewed this report yet." : ""}</p>
                {x.report && <p className="rec-text">{x.report}</p>}
                {x.impression && <p className="rec-text"><b>Impression.</b> {x.impression}</p>}
              </div>
            ))}
          </section>
        )}
        {has("immunizations") && c.chart.immunizations.length > 0 && (
          <section>
            <h2>Immunizations</h2>
            <dl className="doc-kv">{c.chart.immunizations.map((x, i) => <div key={i} className="rec-kv"><dt>{long(x.date)}</dt><dd>{x.vaccine}</dd></div>)}</dl>
          </section>
        )}
        {has("procedures") && c.procedures.length > 0 && (
          <section className="rec-long">
            <h2>Procedures</h2>
            {c.procedures.map((x) => <div key={x.id} className="rec-item"><h3>{x.title}, {long(x.completedAt ?? x.createdAt)}</h3><p className="tiny muted">{prov(x.providerId)}</p>{x.notes && <p className="rec-text">{x.notes}</p>}</div>)}
          </section>
        )}
        <footer className="tiny muted">Questions about these records? Contact {data.practice}.</footer>
      </article>
    </main>
  );
}
