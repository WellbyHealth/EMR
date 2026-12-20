"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useStore } from "@/lib/store";
import { date, uid } from "@/lib/format";
import {
  chartFor, ensureChart, recAge, tracksDirectives, tracksPrevention, SEVERITY_PILL,
  type CodeStatus, type ConsentRecord, type MedLine, type MedStatus, type ProblemStatus,
} from "@/lib/chart";
import type { Patient } from "@/lib/types";
import { Drawer, EmptyState } from "./ui";
import { Icon } from "./Icon";
import { HlText, TH, TIco } from "./Tone";

const short = (iso: string) => date(iso, { month: "short", year: "numeric" });
const day = (iso: string) => date(iso, { month: "short", day: "numeric", year: "numeric" });
const PROB_PILL: Record<ProblemStatus, string> = { active: "warn", chronic: "cond", resolved: "" };

/** Problem list with ICD-10, onset and status. Resolved problems stay visible but folded. */
export function ProblemRail({ p }: { p: Patient }) {
  const { specialty, update, toast } = useStore();
  const chart = chartFor(p, specialty);
  const [showResolved, setShowResolved] = useState(false);
  const detail = (code: string) => chart.problems.find((x) => x.code === code);
  const live = p.problems.filter((x) => detail(x.code)?.status !== "resolved");
  const resolved = chart.problems.filter((x) => x.status === "resolved");
  function resolve(code: string) {
    update((d) => { const c = ensureChart(d, p.id); const x = c.problems.find((y) => y.code === code); if (x) { x.status = "resolved"; x.resolvedAt = new Date().toISOString(); } });
    toast("Marked resolved. It stays on the list as history.");
  }
  return (
    <section>
      <h2><TIco tone="cond" icon="pulse" size={12} />{p.pet ? "Problems" : "Problem list"}<span className="n">{live.length}</span></h2>
      {chart.problemsReconciled && <p className="cx-sub">Reconciled at handoff {date(chart.problemsReconciled.at, { month: "short", day: "numeric" })} by {chart.problemsReconciled.by}</p>}
      <ul className="cx-list">
        {live.map((d) => {
          const x = detail(d.code);
          return (
            <li key={d.code} className="cx-prob">
              <span className="grow"><span className="cx-name">{d.label}</span>
                <span className="cx-sub">{x ? <>{x.status === "chronic" ? "Chronic" : "Active"} · since {short(x.onset)}</> : "Active"}</span></span>
              <code className="code" aria-label={`ICD-10 ${d.code}`}>{d.code}</code>
              {x && x.status === "active" && <button className="cx-mini" onClick={() => resolve(d.code)} aria-label={`Resolve ${d.label}`} title="Mark resolved"><Icon name="check" size={12} /></button>}
            </li>
          );
        })}
        {!live.length && <li className="muted">None recorded</li>}
      </ul>
      {resolved.length > 0 && <>
        <button className="cx-fold" aria-expanded={showResolved} onClick={() => setShowResolved((v) => !v)}>{showResolved ? "Hide" : "Show"} {resolved.length} resolved</button>
        {showResolved && <ul className="cx-list">{resolved.map((x) => <li key={x.code} className="muted"><span className="grow">{p.problems.find((y) => y.code === x.code)?.label ?? (x.code === "J02.9" ? "Acute pharyngitis" : x.code)}<span className="cx-sub">Resolved {x.resolvedAt ? short(x.resolvedAt) : ""}</span></span><code className="code">{x.code}</code></li>)}</ul>}
      </>}
    </section>
  );
}

/** Allergies with the reaction and how bad it was, so "penicillin" means something. */
export function AllergyRail({ p }: { p: Patient }) {
  const { specialty } = useStore();
  const chart = chartFor(p, specialty);
  return (
    <section>
      <h2><TIco tone="alert" icon="alert" size={12} />Allergies<span className="n">{chart.allergies.length}</span></h2>
      <ul className="cx-list">
        {chart.allergies.map((a) => (
          <li key={a.substance}><span className="grow"><span className="cx-name bad-t">{a.substance}</span><span className="cx-sub">{a.reaction} · {a.kind}</span></span><span className={`pill ${SEVERITY_PILL[a.severity]}`}>{a.severity[0].toUpperCase() + a.severity.slice(1)}</span></li>
        ))}
        {!chart.allergies.length && <li className="muted">No known allergies{p.pet ? "" : " (NKDA)"}</li>}
      </ul>
    </section>
  );
}

/** Medications with Rx, OTC and supplements, and when the list was last reconciled. */
export function MedRail({ p }: { p: Patient }) {
  const { specialty } = useStore();
  const chart = chartFor(p, specialty);
  const [open, setOpen] = useState(false);
  const age = recAge(chart.medRec);
  const stale = age === null || age > 90;
  return (
    <section>
      <h2><TIco tone="med" icon="pill" size={12} />Medications<span className="n">{chart.medRec.items.filter((x) => x.status !== "not-taking").length}</span></h2>
      <ul className="cx-list">
        {chart.medRec.items.filter((x) => x.status !== "not-taking").map((m) => (
          <li key={m.med}><span className="grow"><HlText text={m.med} />{m.note && <span className="cx-sub">{m.note}</span>}</span>{m.kind !== "Rx" && <span className="pill">{m.kind}</span>}</li>
        ))}
        {!chart.medRec.items.length && <li className="muted">None recorded</li>}
      </ul>
      <button className={`cx-rec ${stale ? "stale" : ""}`} onClick={() => setOpen(true)}>
        <Icon name={stale ? "clock" : "check"} size={13} />
        <span>{age === null ? "Never reconciled" : `Reconciled ${age === 0 ? "today" : `${age} day${age === 1 ? "" : "s"} ago`}`}{chart.medRec.by ? ` · ${chart.medRec.by}` : ""}</span>
        <span className="cx-go">Reconcile</span>
      </button>
      {/* Portal: the rail is sticky, which would trap the drawer under the chart header. */}
      {open && createPortal(<MedRecDrawer p={p} onClose={() => setOpen(false)} />, document.body)}
    </section>
  );
}

const MED_STATUS: [MedStatus, string][] = [["taking", "Taking"], ["changed", "Dose changed"], ["not-taking", "Stopped"]];

/** One tap per medication: taking, changed, or stopped. Adds the OTC and supplement questions people forget. */
export function MedRecDrawer({ p, onClose, by }: { p: Patient; onClose: () => void; by?: string }) {
  const { data, specialty, update, toast } = useStore();
  const chart = chartFor(p, specialty);
  const [items, setItems] = useState<MedLine[]>(chart.medRec.items.map((x) => ({ ...x, status: x.status === "not-taking" ? "not-taking" : "unconfirmed" })));
  const [add, setAdd] = useState("");
  const [addKind, setAddKind] = useState<MedLine["kind"]>("OTC");
  const who = by ?? data.providers[0].name;
  const open = items.filter((x) => x.status === "unconfirmed").length;
  const set = (i: number, patch: Partial<MedLine>) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  function save() {
    const now = new Date().toISOString();
    update((d) => {
      const c = ensureChart(d, p.id);
      c.medRec = { at: now, by: who, items };
      const pt = d.patients.find((x) => x.id === p.id)!;
      pt.meds = items.filter((x) => x.status !== "not-taking").map((x) => x.med);
      d.activity.unshift({ at: now, text: `${who} reconciled ${pt.name}'s medications: ${items.filter((x) => x.status === "taking").length} taking, ${items.filter((x) => x.status === "changed").length} changed, ${items.filter((x) => x.status === "not-taking").length} stopped`, module: "EMR" });
    });
    toast("Medication list reconciled");
    onClose();
  }
  return (
    <Drawer title={`Reconcile ${p.pet ? `${p.name}'s` : `${p.firstName}'s`} medications`} onClose={onClose} footer={
      <div className="row sb"><span className="tiny muted">{open ? `${open} still to confirm` : "Every medication confirmed."}</span><button className="btn cta" disabled={open > 0} onClick={save}>Save reconciled list</button></div>
    }>
      <div className="stack s16">
        <p className="small muted">Ask about each one. Prescriptions from other doctors, over-the-counter drugs and supplements all count.</p>
        <ul className="cx-rec-list">
          {items.map((m, i) => (
            <li key={m.med + i} className={m.status === "not-taking" ? "off" : ""}>
              <div className="row sb"><span className="b small">{m.med}</span><span className="pill">{m.kind}</span></div>
              <div className="seg" role="group" aria-label={`${m.med} status`}>
                {MED_STATUS.map(([k, l]) => <button key={k} className={m.status === k ? "on" : ""} aria-pressed={m.status === k} onClick={() => set(i, { status: k })}>{l}</button>)}
              </div>
              {m.status === "changed" && <input className="in" placeholder="New dose or how they take it" value={m.note ?? ""} onChange={(e) => set(i, { note: e.target.value })} aria-label={`New dose for ${m.med}`} />}
            </li>
          ))}
        </ul>
        <div className="stack">
          <h4>Anything else they take?</h4>
          <div className="row">
            <input className="in grow" placeholder={p.pet ? "Supplement or flea and tick product" : "Ibuprofen as needed, fish oil, melatonin…"} value={add} onChange={(e) => setAdd(e.target.value)} aria-label="Add a medication" />
            <select className="in" style={{ width: 120 }} value={addKind} onChange={(e) => setAddKind(e.target.value as MedLine["kind"])} aria-label="Kind"><option>OTC</option><option>Supplement</option><option>Rx</option></select>
            <button className="btn" disabled={!add.trim()} onClick={() => { setItems((xs) => [...xs, { med: add.trim(), kind: addKind, status: "taking" }]); setAdd(""); }}>Add</button>
          </div>
        </div>
      </div>
    </Drawer>
  );
}

/** Immunizations and what's due, for practices that own prevention. */
export function PreventionRail({ p }: { p: Patient }) {
  const { specialty, update, toast } = useStore();
  if (!tracksPrevention(specialty)) return null;
  const chart = chartFor(p, specialty);
  const due = chart.preventive.filter((x) => x.status !== "done").sort((a, b) => a.due.localeCompare(b.due));
  const fluMissing = !p.pet && !chart.immunizations.some((x) => /influenza/i.test(x.vaccine));
  function done(item: string) {
    update((d) => { const c = ensureChart(d, p.id); const x = c.preventive.find((y) => y.item === item); if (x) { x.status = "done"; x.last = new Date().toISOString(); } });
    toast(`${item} marked done`);
  }
  function giveFlu() {
    update((d) => { ensureChart(d, p.id).immunizations.unshift({ vaccine: "Influenza, 2026-27 season", date: new Date().toISOString(), by: d.providers[0].name }); });
    toast("Flu shot recorded");
  }
  return (
    <section>
      <h2><TIco tone="ok" icon="syringe" size={12} />{p.pet ? "Vaccines and wellness" : "Prevention"}<span className="n">{due.length + (fluMissing ? 1 : 0)} due</span></h2>
      <ul className="cx-list">
        {fluMissing && <li><span className="grow"><span className="cx-name">Flu shot</span><span className="cx-sub">Not given this season</span></span><button className="cx-mini txt" onClick={giveFlu}>Given</button></li>}
        {due.map((x) => (
          <li key={x.item}><span className="grow"><span className="cx-name">{x.item}</span><span className="cx-sub">{x.status === "overdue" ? "Overdue since" : "Due"} {short(x.due)}{x.last ? ` · last ${short(x.last)}` : ""}</span></span>
            {x.status === "overdue" ? <span className="pill bad">Overdue</span> : <button className="cx-mini txt" onClick={() => done(x.item)}>Done</button>}</li>
        ))}
      </ul>
      <details className="cx-imm"><summary>{chart.immunizations.length} immunizations on file</summary>
        <ul className="cx-list">{chart.immunizations.map((v) => <li key={v.vaccine + v.date}><span className="grow">{v.vaccine}</span><span className="tiny muted nowrap">{short(v.date)}</span></li>)}</ul>
      </details>
    </section>
  );
}

const CODE_PILL: Record<CodeStatus, string> = { "Full code": "ok", DNR: "bad", "DNR/DNI": "bad", "Not discussed": "warn" };

/** Code status sits next to the allergy chip in the header, where anyone covering will look. */
export function DirectiveChips({ p }: { p: Patient }) {
  const { specialty } = useStore();
  if (!tracksDirectives(specialty)) return null;
  const d = chartFor(p, specialty).directives;
  return <>
    <span className={`pill ${CODE_PILL[d.codeStatus]}`} title="Code status"><Icon name="heart" size={12} /> {d.codeStatus === "Not discussed" ? "Code status not discussed" : d.codeStatus}</span>
    {d.advanceDirective && <span className="pill" title={`${d.advanceDirective.kind}, on file since ${day(d.advanceDirective.at)}`}><Icon name="note" size={12} /> {d.polst ? "POLST and " : ""}{d.advanceDirective.kind}</span>}
  </>;
}

/** Code status as one fact in the patient header (advance directives live in the Directives card). */
export function CodeStatusFact({ p }: { p: Patient }) {
  const { specialty } = useStore();
  if (!tracksDirectives(specialty)) return null;
  const d = chartFor(p, specialty).directives;
  return <div><dt>Code status</dt><dd>{d.codeStatus === "Not discussed" ? "Not discussed" : d.codeStatus}</dd></div>;
}

const CONSENT_KIND: [ConsentRecord["kind"], string][] = [["procedure", "Procedure consent"], ["refusal", "Informed refusal"], ["ama", "Leaving against medical advice"], ["telehealth", "Telehealth consent"], ["release", "Release of records"]];

/** Code status, advance directive, healthcare proxy, and every consent or refusal, dated and signed. */
export function DirectivesCard({ p }: { p: Patient }) {
  const { data, specialty, update, toast } = useStore();
  const chart = chartFor(p, specialty);
  const d = chart.directives;
  const [editing, setEditing] = useState(false);
  const [code, setCode] = useState<CodeStatus>(d.codeStatus);
  const [proxy, setProxy] = useState(d.proxy ?? { name: "", relation: "", phone: "" });
  const [kind, setKind] = useState<ConsentRecord["kind"] | null>(null);
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const showDirectives = tracksDirectives(specialty);
  const me = data.providers[0].name;

  function saveDirectives() {
    const now = new Date().toISOString();
    update((x) => {
      const c = ensureChart(x, p.id);
      c.directives = { ...c.directives, codeStatus: code, proxy: proxy.name.trim() ? proxy : undefined, reviewedAt: now };
      x.activity.unshift({ at: now, text: `${me} reviewed code status with ${p.name}: ${code}`, module: "EMR" });
    });
    setEditing(false);
    toast("Code status and proxy saved");
  }
  function addConsent() {
    if (!kind) return;
    const now = new Date().toISOString();
    update((x) => {
      ensureChart(x, p.id).consents.unshift({ id: uid("cn"), at: now, by: me, kind, title: title.trim() || CONSENT_KIND.find(([k]) => k === kind)![1], detail: detail.trim() });
    });
    toast(kind === "refusal" || kind === "ama" ? "Refusal documented, with what was explained" : "Consent recorded");
    setKind(null); setTitle(""); setDetail("");
  }
  const placeholder = kind === "refusal" ? "What was recommended, the risks explained in plain words, and that they understood and still decline." : kind === "ama" ? "What was recommended, the risks of leaving, that they have capacity, and that they can come back any time." : kind === "procedure" ? "Procedure, site, risks, benefits and alternatives discussed. Questions answered." : "Details";

  return (
    <div className="card">
      <div className="ch"><TH as="h2" tone="alert" icon="shield">{showDirectives ? "Directives & consent" : "Consent"}</TH>{showDirectives && !editing && <button className="btn sm" onClick={() => setEditing(true)}>Review code status</button>}</div>
      {showDirectives && (editing ? (
        <div className="stack s12 cx-edit">
          <div className="seg" role="group" aria-label="Code status">{(["Full code", "DNR", "DNR/DNI", "Not discussed"] as CodeStatus[]).map((c) => <button key={c} className={code === c ? "on" : ""} aria-pressed={code === c} onClick={() => setCode(c)}>{c}</button>)}</div>
          <div className="grid g3">
            <label className="field"><span>Healthcare proxy</span><input className="in" value={proxy.name} onChange={(e) => setProxy({ ...proxy, name: e.target.value })} /></label>
            <label className="field"><span>Relationship</span><input className="in" value={proxy.relation} onChange={(e) => setProxy({ ...proxy, relation: e.target.value })} /></label>
            <label className="field"><span>Phone</span><input className="in" value={proxy.phone} onChange={(e) => setProxy({ ...proxy, phone: e.target.value })} /></label>
          </div>
          <div className="row"><button className="btn cta sm" onClick={saveDirectives}>Save</button><button className="btn sm" onClick={() => setEditing(false)}>Cancel</button></div>
        </div>
      ) : (
        <dl className="kv cx-kv">
          <div><dt>Code status</dt><dd><span className={`pill ${CODE_PILL[d.codeStatus]}`}>{d.codeStatus}</span></dd></div>
          <div><dt>Advance directive</dt><dd>{d.advanceDirective ? `${d.advanceDirective.kind}, ${day(d.advanceDirective.at)}` : "None on file"}{d.polst ? " · POLST" : ""}</dd></div>
          <div><dt>Healthcare proxy</dt><dd>{d.proxy ? `${d.proxy.name} (${d.proxy.relation}) · ${d.proxy.phone}` : "Not named"}</dd></div>
          <div><dt>Last reviewed</dt><dd>{d.reviewedAt ? day(d.reviewedAt) : "Never"}</dd></div>
        </dl>
      ))}
      <div className="cx-consents">
        <div className="row sb"><h4>Consents and refusals</h4>
          <select className="in sm" value="" onChange={(e) => setKind(e.target.value as ConsentRecord["kind"])} aria-label="Record a consent or refusal"><option value="" disabled>Record…</option>{CONSENT_KIND.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </div>
        {kind && (
          <div className="stack s12 cx-edit">
            <label className="field"><span>{CONSENT_KIND.find(([k]) => k === kind)![1]}: for what</span><input className="in" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === "procedure" ? "Shave biopsy, left upper back" : kind === "refusal" ? "Declined colonoscopy" : ""} /></label>
            <label className="field"><span>What was discussed</span><textarea className="in" rows={3} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder={placeholder} /></label>
            <div className="row"><button className="btn cta sm" disabled={!detail.trim()} onClick={addConsent}>Save, signed by {me}</button><button className="btn sm" onClick={() => setKind(null)}>Cancel</button></div>
          </div>
        )}
        {chart.consents.length === 0 && !kind && <EmptyState title="Nothing recorded yet" hint="Procedure consents signed in the patient app show on the visit. Record refusals and AMA discussions here so the reasoning is on the chart." />}
        <ul className="cx-list">
          {chart.consents.map((c) => (
            <li key={c.id} className="cx-consent"><span className="grow"><span className="cx-name">{c.title} <span className={`pill ${c.kind === "refusal" || c.kind === "ama" ? "warn" : "ok"}`}>{CONSENT_KIND.find(([k]) => k === c.kind)?.[1]}</span></span>
              <span className="cx-sub">{c.detail}</span><span className="cx-sub">{c.by} · {day(c.at)}</span></span></li>
          ))}
        </ul>
      </div>
    </div>
  );
}
