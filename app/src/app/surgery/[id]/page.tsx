"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useStore } from "@/lib/store";
import { date, money, time } from "@/lib/format";
import { APPT_FOR_STAGE, cardFor, caseCost, draftOpNote, facilityClaim, isCataract, missingDocs, nextStage, STAGE_LABEL, STAGES } from "@/lib/asc";
import type { CaseStage, PracticeData, SurgCase } from "@/lib/types";
import { EmptyState, Modal } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { HlText, TH, TIco } from "@/components/Tone";
import { DocChip, StagePill } from "@/components/Surgery";

const MIN = 60000;
const NEXT_LABEL: Partial<Record<CaseStage, string>> = { booked: "Check in to pre-op", "pre-op": "Move to the OR", "in-or": "Move to recovery", pacu: "Discharge home" };

/** Home medicines that change what happens in the OR, with what the team should know. */
const MED_FLAGS: [RegExp, string][] = [
  [/tamsulosin|alfuzosin|silodosin/i, "Can cause a floppy iris during cataract surgery. Surgeon is told; pupil ring on standby."],
  [/apixaban|warfarin|clopidogrel|rivaroxaban/i, "Blood thinner. Confirm the surgeon's plan before the block or injection."],
  [/metformin|insulin|glipizide/i, "Diabetes medicine. Check a fingerstick glucose in pre-op."],
];

/** Anesthesia vitals, steady with small variation, every five minutes of the case. */
function vitals(c: SurgCase) {
  const seed = [...c.id].reduce((s, ch) => s + ch.charCodeAt(0), 0);
  const t0 = new Date(c.times["in-or"] ?? c.start).getTime();
  const n = Math.max(2, Math.ceil(c.minutes / 5) + 1);
  return Array.from({ length: Math.min(n, 8) }, (_, i) => ({
    at: new Date(t0 + i * 5 * MIN).toISOString(),
    bp: `${132 + ((seed + i * 7) % 14)}/${78 + ((seed + i * 3) % 9)}`,
    hr: 68 + ((seed + i * 5) % 12),
    spo2: 96 + ((seed + i) % 4),
  }));
}

export default function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, update, toast } = useStore();
  const [confirmSign, setConfirmSign] = useState(false);
  const [transfer, setTransfer] = useState(false);
  const [dc, setDc] = useState<Record<string, boolean>>({});
  const c = data.asc?.cases.find((x) => x.id === id);
  if (!c) return <div className="page"><EmptyState art="surgery" title="Case not found" hint="It may belong to another practice type, or the sample data was reset." action={<Link href="/surgery" className="btn">Back to the surgery board</Link>} /></div>;

  const p = data.patients.find((x) => x.id === c.patientId);
  const surgeon = data.providers.find((x) => x.id === c.surgeonId);
  const card = cardFor(data.asc!, c.surgeonId, c.procedure);
  const vt = data.visitTypes.find((v) => v.name === c.procedure);
  const claim = facilityClaim(c, p, vt?.price ?? 0);
  const miss = missingDocs(c);
  const cat = isCataract(c.procedure);
  const signed = !!c.opNote?.signedAt;
  const note = c.opNote?.sections.length ? c.opNote.sections : draftOpNote(c, card);
  const stageIdx = STAGES.indexOf(c.stage);
  const past = (s: CaseStage) => c.stage !== "booked" && (STAGES.indexOf(s) <= stageIdx || c.stage === "transferred");

  const edit = (fn: (x: SurgCase, d: PracticeData) => void) => update((d) => { const x = d.asc!.cases.find((k) => k.id === c.id); if (x) fn(x, d); });
  const setStage = (s: CaseStage) => edit((x, d) => {
    x.stage = s; x.times[s] = new Date().toISOString();
    const a = d.appointments.find((k) => k.id === x.apptId); if (a) a.status = APPT_FOR_STAGE[s];
    if (s === "pacu" && !x.claim) x.claim = "waiting";
  });

  // What has to be true before the next step, in the order the team checks it.
  const next = nextStage(c.stage);
  const dcItems = ["Vitals back to baseline", "Pain and nausea controlled", "Adult driver here", "Drops and instructions reviewed"];
  const block = c.stage === "booked" && miss.length ? `${miss.length} document${miss.length > 1 ? "s" : ""} still missing`
    : c.stage === "pre-op" && !c.medsVerifiedAt ? "Verify home medications first"
    : c.stage === "in-or" && !c.timeOutAt ? "Complete the time-out first"
    : c.stage === "in-or" && cat && !c.implant ? "Scan the implant first"
    : c.stage === "pacu" && dcItems.some((k) => !dc[k]) ? "Finish the discharge checklist" : "";

  const scan = () => edit((x, d) => {
    const lens = x.plannedLens!;
    const lot = `L25-${String(10000 + Math.floor(Math.random() * 89999))}`;
    x.implant = { model: lens.model, power: lens.power, lot, serial: String(Math.floor(10000000 + Math.random() * 89999999)), expires: new Date(Date.now() + 500 * 86400000).toISOString(), at: new Date().toISOString() };
    const stock = d.asc!.implants.find((i) => i.item === lens.model); if (stock) stock.onHand = Math.max(0, stock.onHand - 1);
  });
  const sign = () => {
    edit((x, d) => {
      x.opNote = { sections: draftOpNote(x, card), signedAt: new Date().toISOString(), signedBy: surgeon?.name };
      x.claim = "ready";
      const cid = `CLM-ASC-${x.code}`;
      x.claimId = cid;
      if (!d.claims.some((k) => k.id === cid)) d.claims.unshift({
        id: cid, patientId: x.patientId, payer: p?.payer ?? "", dos: x.start, codes: [claim.lines[0].code], icd: [claim.dx.code],
        billed: claim.total, allowed: 0, paid: 0, patientResp: 0, status: "ready", aiNote: "Built from the signed op note and the implant log. No scrubber errors.",
        history: [{ at: new Date().toISOString(), text: `Op note signed by ${surgeon?.name}; facility charges captured` }],
      });
    });
    setConfirmSign(false);
    toast("Op note signed. The facility claim is ready for tonight's batch.");
  };
  const submit = () => {
    edit((x, d) => {
      x.claim = "submitted";
      const k = d.claims.find((q) => q.id === x.claimId);
      if (k) { k.status = "submitted"; k.history.push({ at: new Date().toISOString(), text: `Scrubbed and submitted (${claim.medicare ? "837P" : "837I"})` }); }
    });
    toast("Claim submitted (simulated).");
  };

  return (
    <div className="page stack s16">
      <Link href="/surgery" className="tiny ul"><Icon name="back" size={12} /> Surgery board</Link>
      <div className="card case-head">
        <div className="row sb wrap" style={{ alignItems: "flex-start" }}>
          <div>
            <h1 className="case-title">{p?.name ?? "Patient"} <span className="muted">· {c.procedure}{c.eye !== "Both" ? `, ${c.eye.toLowerCase()} eye` : ""}</span></h1>
            <div className="small muted">{date(c.start, { weekday: "short", month: "short", day: "numeric" })} at {time(c.start)} · {c.room} · {surgeon?.name} · {c.anesthesia === "Topical" ? "Topical anesthesia" : `${c.anesthesia}, ${c.anesthetist}`} · Family code <b className="mono">{c.code}</b></div>
            <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
              <StagePill c={c} />
              {p && <span className="pill">{p.age} · {p.sex} · {p.payer}</span>}
              {p?.allergies.length ? <span className="pill alert"><Icon name="alert" size={12} /> Allergy: {p.allergies.join(", ")}</span> : <span className="pill ok"><Icon name="check" size={12} /> No known allergies</span>}
              {c.firstEyeOn && <span className="pill lab"><Icon name="eye" size={12} /> Second eye, first on {date(c.firstEyeOn)}</span>}
            </div>
          </div>
          <div className="row wrap">
            {p && <Link href={`/patients/${p.id}`} className="btn sm">Open chart</Link>}
            {(c.stage === "in-or" || c.stage === "pacu") && <button className="btn sm" onClick={() => setTransfer(true)}><Icon name="alert" size={14} /> Transfer to hospital</button>}
            {next && <button className="btn ink" disabled={!!block} title={block || undefined} onClick={() => setStage(next)}>{NEXT_LABEL[c.stage]}</button>}
          </div>
        </div>
        {block && next && <p className="tiny muted" style={{ marginTop: 8 }}><Icon name="clock" size={12} /> {block}.</p>}
        <ol className="stepper" aria-label="Case progress">
          {STAGES.map((s) => (
            <li key={s} className={past(s) ? "done" : ""} aria-current={c.stage === s ? "step" : undefined}>
              <span className="dot" aria-hidden="true">{past(s) ? <Icon name="check" size={12} /> : null}</span>
              <span className="small b">{STAGE_LABEL[s]}</span>
              <span className="tiny muted">{c.times[s] ? time(c.times[s]!) : s === "booked" ? date(c.start) : "–"}</span>
            </li>
          ))}
        </ol>
        {c.transfer && <div className="callout bad"><b>Transferred to {c.transfer.to}</b> at {time(c.transfer.at)}. {c.transfer.reason}. Transfer packet sent: face sheet, allergies, medicines, anesthesia record and the op note so far (simulated).</div>}
      </div>

      <div className="grid g2 case-grid">
        <div className="stack s16">
          <div className="card">
            <div className="ch"><TH tone={miss.length ? "alert" : "ok"} icon="claim" as="h2">Chart readiness</TH><span className="tiny muted">{c.docs.length - miss.length} of {c.docs.length} in</span></div>
            <div className="row wrap" style={{ gap: 6 }}>{c.docs.map((d) => <DocChip key={d.key} d={d} />)}</div>
            {c.docs.filter((d) => d.note).map((d) => <p key={d.key} className="tiny muted" style={{ marginTop: 6 }}><b>{d.label}:</b> {d.note}</p>)}
            {miss.length > 0 && <button className="btn sm" style={{ marginTop: 10 }} onClick={() => edit((x) => x.docs.forEach((d) => { if (d.status !== "done") { d.status = "done"; d.at = new Date().toISOString(); d.note = "Received and filed to the case"; } }))}>Mark all received</button>}
          </div>

          <div className="card">
            <div className="ch"><TH tone="med" icon="pill" as="h2">Home medicines</TH>{c.medsVerifiedAt ? <span className="pill ok"><Icon name="check" size={12} /> Verified {time(c.medsVerifiedAt)}</span> : <button className="btn sm ink" onClick={() => edit((x) => { x.medsVerifiedAt = new Date().toISOString(); })}>Verify with patient</button>}</div>
            <p className="tiny muted">Imported from pharmacy fill history (simulated), so nobody relies on memory. The nurse confirms each one with the patient.</p>
            <div className="irows">
              {(p?.meds.length ? p.meds : ["No home medicines reported"]).map((m) => {
                const flag = MED_FLAGS.find(([re]) => re.test(m));
                return <div className="irow" key={m}><TIco tone={flag ? "warn" : "med"} icon={flag ? "alert" : "pill"} /><span className="grow"><span className="b">{m}</span>{flag && <span className="tiny" style={{ display: "block" }}>{flag[1]}</span>}</span></div>;
              })}
            </div>
          </div>

          <div className="card">
            <div className="ch"><TH tone="lab" icon="shield" as="h2">In the OR</TH></div>
            <div className="irows">
              <div className="irow"><TIco tone={c.timeOutAt ? "ok" : "warn"} icon="shield" />
                <span className="grow"><span className="b">Time-out</span><span className="tiny muted" style={{ display: "block" }}>Patient, procedure, {c.eye === "Both" ? "both sides" : `${c.eye.toLowerCase()} eye`} marked, {cat ? "lens model and power, " : ""}allergies, anesthesia ready</span></span>
                {c.timeOutAt ? <span className="pill ok"><Icon name="check" size={12} /> {time(c.timeOutAt)}</span> : c.stage === "in-or" ? <button className="btn sm ink" onClick={() => edit((x) => { x.timeOutAt = new Date().toISOString(); })}>Complete time-out</button> : <span className="tiny muted">In the OR</span>}
              </div>
              {cat && <div className="irow"><TIco tone={c.implant ? "ok" : "med"} icon="scan" />
                <span className="grow"><span className="b">{c.implant ? `${c.implant.model}, ${c.implant.power}` : `Planned: ${c.plannedLens?.model}, ${c.plannedLens?.power}`}</span>
                  <span className="tiny muted" style={{ display: "block" }}>{c.implant ? `Lot ${c.implant.lot} · serial ${c.implant.serial} · expires ${date(c.implant.expires, { month: "short", year: "numeric" })}` : "Scan the box in the OR. Lot and serial go to the implant log and the op note."}</span></span>
                {!c.implant && (c.stage === "in-or" ? <button className="btn sm ink" disabled={!c.timeOutAt} onClick={scan}><Icon name="scan" size={14} /> Scan implant</button> : <span className="tiny muted">In the OR</span>)}
              </div>}
              {c.plannedLens?.premium && <div className="irow"><TIco tone="bill" icon="tag" /><span className="grow"><span className="b">Patient-chosen lens upgrade</span><span className="tiny muted" style={{ display: "block" }}>{money(c.plannedLens.premium)} for the upgrade, collected before surgery. Not billed to insurance.</span></span></div>}
            </div>
            {c.times["in-or"] && (
              <div style={{ marginTop: 12 }}>
                <h3 className="small b">Anesthesia record · {c.anesthesia}</h3>
                <table className="t mini">
                  <thead><tr><th scope="col">Time</th><th scope="col">BP</th><th scope="col">HR</th><th scope="col">SpO₂</th></tr></thead>
                  <tbody>{vitals(c).filter((v) => new Date(v.at).getTime() <= Date.now()).map((v) => <tr key={v.at}><td>{time(v.at)}</td><td><HlText text={v.bp} /></td><td><HlText text={String(v.hr)} /></td><td><HlText text={`${v.spo2}%`} /></td></tr>)}</tbody>
                </table>
                {card && <p className="tiny muted" style={{ marginTop: 6 }}>Given: {card.drugs.join(", ")}.</p>}
              </div>
            )}
          </div>

          {c.stage === "pacu" && (
            <div className="card">
              <div className="ch"><TH tone="info" icon="door" as="h2">Discharge checklist</TH></div>
              <div className="stack">
                {dcItems.map((k) => <label key={k} className="row"><input type="checkbox" checked={!!dc[k]} onChange={(e) => setDc({ ...dc, [k]: e.target.checked })} /> <span className="small">{k}</span></label>)}
              </div>
            </div>
          )}
        </div>

        <div className="stack s16">
          <div className={`card ${signed ? "" : "ai-edge"}`}>
            <div className="ch"><TH tone="note" icon="note" as="h2">Op note</TH>{signed ? <span className="pill ok"><Icon name="check" size={12} /> Signed {time(c.opNote!.signedAt!)}</span> : <span className="ai-tag">Drafted by Arrow</span>}</div>
            <p className="tiny muted">{signed ? `Signed by ${c.opNote!.signedBy}.` : `From ${surgeon?.name}'s preference card, filled with this case's times, eye and implant.`}</p>
            <div className="stack s8 op-note">{note.map((s) => <div key={s.title} className="small"><b>{s.title}.</b> {s.body}</div>)}</div>
            {!signed && (c.stage === "pacu" || c.stage === "discharged" || c.stage === "transferred") && (
              <div className="row" style={{ marginTop: 12 }}>
                {!confirmSign ? <button className="btn ink" disabled={cat && !c.implant} onClick={() => setConfirmSign(true)}>Sign op note</button>
                  : <><button className="btn ink" onClick={sign}>Confirm and send to billing</button><button className="btn" onClick={() => setConfirmSign(false)}>Back</button></>}
                <span className="tiny muted">Two clicks.</span>
              </div>
            )}
            {!signed && c.stage !== "pacu" && c.stage !== "discharged" && c.stage !== "transferred" && <p className="tiny muted" style={{ marginTop: 8 }}>Ready to sign once the patient is in recovery.</p>}
          </div>

          <div className="card">
            <div className="ch"><TH tone="bill" icon="claim" as="h2">Facility claim</TH>
              <span className={`pill ${c.claim === "submitted" || c.claim === "paid" ? "ok" : c.claim === "ready" ? "peri" : ""}`}>{c.claim === "submitted" ? "Submitted" : c.claim === "paid" ? "Paid" : c.claim === "ready" ? "Ready" : "Waits for the signed note"}</span></div>
            <p className="tiny muted">{claim.form}. {claim.medicare ? "Medicare takes ASC facility claims on the professional format." : "This payer takes the institutional format with revenue codes."}</p>
            <table className="t mini">
              <thead><tr>{!claim.medicare && <th scope="col">Rev</th>}<th scope="col">Code</th><th scope="col">Line</th><th scope="col" className="r">Charge</th></tr></thead>
              <tbody>{claim.lines.map((l, i) => <tr key={i}>{!claim.medicare && <td>{l.rev}</td>}<td className="mono">{l.code || "–"}</td><td>{l.desc}{l.note && <span className="tiny muted" style={{ display: "block" }}>{l.note}</span>}</td><td className="r">{money(l.amount)}</td></tr>)}</tbody>
            </table>
            <div className="row sb" style={{ marginTop: 8 }}><span className="tiny">Diagnosis <b className="mono">{claim.dx.code}</b> {claim.dx.label}</span><b>{money(claim.total)}</b></div>
            {card && <p className="tiny muted" style={{ marginTop: 6 }}>Case cost from the preference card: {money(caseCost(card, c.implant ? data.asc!.implants.find((i) => i.item === c.implant!.model)?.unit : undefined).total)}.</p>}
            {c.claim === "ready" && <button className="btn sm ink" style={{ marginTop: 10 }} onClick={submit}>Submit now</button>}
          </div>
        </div>
      </div>

      {transfer && <Transfer onClose={() => setTransfer(false)} onSend={(to, reason) => { edit((x, d) => { x.stage = "transferred"; x.times.transferred = new Date().toISOString(); x.transfer = { to, at: new Date().toISOString(), reason }; const a = d.appointments.find((k) => k.id === x.apptId); if (a) a.status = "done"; if (!x.claim) x.claim = "waiting"; }); setTransfer(false); toast(`Transfer packet sent to ${to} (simulated). EMS and the family were notified.`); }} />}
    </div>
  );
}

function Transfer({ onClose, onSend }: { onClose: () => void; onSend: (to: string, reason: string) => void }) {
  const [to, setTo] = useState("Riverbend General, emergency department");
  const [reason, setReason] = useState("Chest pain in recovery");
  return (
    <Modal title="Transfer to hospital" onClose={onClose}>
      <div className="stack s12">
        <p className="small">Arrow builds the transfer packet from the case: face sheet, allergies, medicines, anesthesia record and the op note so far. You confirm and it goes to the receiving hospital.</p>
        <label className="field"><span>Receiving hospital</span><select className="in" value={to} onChange={(e) => setTo(e.target.value)}><option>Riverbend General, emergency department</option><option>St. Brigid Medical Center</option></select></label>
        <label className="field"><span>Reason</span><select className="in" value={reason} onChange={(e) => setReason(e.target.value)}><option>Chest pain in recovery</option><option>Blood pressure not controlled</option><option>Allergic reaction</option><option>Surgeon&apos;s request</option></select></label>
        <div className="row" style={{ justifyContent: "flex-end" }}><button className="btn" onClick={onClose}>Cancel</button><button className="btn ink" onClick={() => onSend(to, reason)}>Send packet and transfer</button></div>
      </div>
    </Modal>
  );
}
