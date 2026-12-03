"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { recordPayment } from "@/lib/ledger";
import { SPECIALTIES } from "@/lib/specialties";
import { date, money, time, uid } from "@/lib/format";
import { callAi } from "@/lib/ai-client";
import { checkRx } from "@/lib/safety";
import type { ScribeResult } from "@/lib/ai-types";
import type { VisitNote } from "@/lib/types";
import { AiChip, Avatar, EmptyState, LiveTag } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { RoomingDrawer } from "@/components/RoomingDrawer";

type Phase = "ready" | "listening" | "paused" | "drafting" | "review" | "signed";

/** Orders given during the visit (vaccines, injections) go in the note; everything else goes out to a lab. */
const inVisit = (o: string) => /vaccine|injection|units|administered|cytology/i.test(o);

export default function Visit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, specialty, update, toast } = useStore();
  const router = useRouter();
  const cfg = SPECIALTIES[specialty];
  const appt = data.appointments.find((a) => a.id === id);
  const p = data.patients.find((x) => x.id === appt?.patientId);
  const saved = p?.notes.find((n) => n.apptId === id);
  const [phase, setPhase] = useState<Phase>(saved?.signed ? "signed" : saved ? "review" : "ready");
  const [lines, setLines] = useState<string[]>([]);
  const [custom, setCustom] = useState(false);
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState<ScribeResult | null>(saved ? { sections: saved.sections, codes: saved.codes, orders: [], followUp: "", patientSummary: "" } : null);
  const [live, setLive] = useState<boolean | null>(null);
  const [rxPick, setRxPick] = useState<number | null>(null);
  const [labPick, setLabPick] = useState<string[]>([]);
  const [prodPick, setProdPick] = useState<string[]>([]);
  const [ack, setAck] = useState(false);
  const [attest, setAttest] = useState(false);
  const [rooming, setRooming] = useState(false);
  const [secs, setSecs] = useState(0);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (phase !== "listening") return;
    const t = window.setInterval(() => setSecs((s) => s + 1), 1000);
    let i = lines.length;
    timer.current = window.setInterval(() => {
      if (i >= cfg.transcript.length) { window.clearInterval(timer.current!); setPhase("paused"); return; }
      const line = cfg.transcript[i++].replaceAll("Biscuit", p ? p.name.split(" ")[0] : "Biscuit");
      setLines((l) => [...l, line]);
    }, 1100);
    return () => { window.clearInterval(t); if (timer.current) window.clearInterval(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  if (!appt || !p) return <div className="page"><EmptyState icon="visit" title="We couldn't find that visit" hint="It may have been cancelled, or the sample data was reset." action={<Link className="btn sm" href="/">Back to Today</Link>} /></div>;
  const prov = data.providers.find((x) => x.id === appt.providerId)!;
  const vt = data.visitTypes.find((v) => v.name === appt.type) ?? data.visitTypes[0];
  const prior = p.notes.find((n) => n.signed && n.apptId !== appt.id);
  const priorPlan = prior?.sections.find((s) => /plan|treatment/i.test(s.title))?.body;
  const meds = p.meds.filter((m) => m !== "None");
  const pendingLabs = (data.labs ?? []).filter((l) => l.patientId === p.id && l.status !== "reviewed");
  const reason = appt.rooming?.chiefComplaint || appt.intake?.reason || "";
  const signedNote = p.notes.find((n) => n.apptId === appt.id && n.signed);
  const locked = phase === "signed";

  // Prescribing safety for each option, shown before the provider picks.
  const rxChecks = cfg.rx.map((r) => checkRx(r.drug, p));
  const rx = rxPick !== null ? cfg.rx[rxPick] : null;
  const chk = rxPick !== null ? rxChecks[rxPick] : null;
  const isDx = (c: string) => /^[A-Z]\d/.test(c);
  const dx = note?.codes.filter(isDx) ?? [];
  const svc = note?.codes.filter((c) => !isDx(c)) ?? [];
  const emptySec = note?.sections.filter((s) => !s.body.trim()).map((s) => s.title) ?? [];
  const hasPlan = !!note?.sections.some((s) => /plan|treatment/i.test(s.title) && s.body.trim());

  const checks = [
    { ok: !!appt.rooming, soft: true, text: appt.rooming ? "Vitals taken at rooming" : "No vitals from rooming. Fine for telehealth, otherwise room the patient first." },
    { ok: !emptySec.length, text: emptySec.length ? `Empty section: ${emptySec.join(", ")}` : "Every note section is filled in" },
    { ok: hasPlan, text: "Plan is written" },
    { ok: data.kind === "insurance" ? dx.length > 0 : (note?.codes.length ?? 0) > 0, text: data.kind === "insurance" ? "At least one diagnosis code (ICD-10) to support the claim" : "At least one finding or service recorded" },
    { ok: !chk?.allergy, text: chk?.allergy ? `Allergy conflict: pick another drug or no prescription` : "Prescription clears the allergy check" },
    { ok: !chk?.interactions.length || ack, text: chk?.interactions.length ? "Interaction reviewed" : "No drug interactions" },
    { ok: attest, text: "I reviewed the draft note, codes and orders" },
  ];
  const blockers = checks.filter((c) => !c.ok && !c.soft);
  const canSign = !!note && !blockers.length && !locked;

  async function generate() {
    const transcript = custom ? draft.split("\n").map((s) => s.trim()).filter(Boolean) : lines;
    if (!transcript.length) return;
    setPhase("drafting");
    const res = await callAi({
      mode: "scribe", specialty, kind: data.kind, visitType: appt!.type, patient: p!.pet ? `${p!.name} (${p!.pet.species}, ${p!.pet.breed}, ${p!.age}y)` : `${p!.name}, ${p!.age}${p!.sex}`,
      transcript, diagnoses: p!.problems, suggestedCodes: [...vt.codes, ...p!.problems.slice(0, 2).map((d) => d.code)],
    });
    const n = res.json as ScribeResult;
    setLive(res.live);
    setNote(n);
    setLabPick(n.orders);
    // Nothing is pre-selected: the provider picks each prescription and product on purpose.
    setRxPick(null);
    setProdPick([]);
    setPhase("review");
  }

  function noteRecord(signed: boolean): VisitNote {
    const now = new Date().toISOString();
    const orders = [...labPick, ...(rx ? [`${rx.drug}, ${rx.sig}, qty ${rx.qty}`] : [])];
    const sections = note!.sections.filter((s) => s.title !== "Orders").concat(orders.length ? [{ title: "Orders", body: orders.join("\n") }] : []);
    return { id: saved?.id ?? uid("note"), date: appt!.start, providerId: appt!.providerId, visitType: appt!.type, apptId: appt!.id, sections, codes: note!.codes, signed, aiDrafted: true, ...(signed ? { signedAt: now, signedBy: prov.name } : {}) };
  }

  function saveDraft() {
    if (!note) return;
    update((d) => {
      const pt = d.patients.find((x) => x.id === p!.id)!;
      const rec = noteRecord(false);
      pt.notes = [rec, ...pt.notes.filter((n) => n.id !== rec.id)];
      d.appointments.find((x) => x.id === appt!.id)!.status = "done";
    });
    toast("Draft saved. It's on Today under Needs you until you sign it.");
    router.push("/");
  }

  function sign() {
    if (!note) return;
    if (!canSign) {
      document.getElementById("signoff")?.scrollIntoView({ behavior: "smooth", block: "start" });
      toast(`${blockers.length} item${blockers.length === 1 ? "" : "s"} left before you can sign`);
      return;
    }
    const now = new Date().toISOString();
    update((d) => {
      const pt = d.patients.find((x) => x.id === p!.id)!;
      const rec = noteRecord(true);
      pt.notes = [rec, ...pt.notes.filter((n) => n.id !== rec.id)];
      pt.lastVisit = appt!.start;
      if (pt.status === "new") { pt.status = "active"; pt.tags = pt.tags.filter((t) => t !== "New"); }
      d.appointments.find((x) => x.id === appt!.id)!.status = "done";
      // Billing starts only from a signed note.
      if (d.kind === "insurance" && vt.codes[0] !== "Self-pay") {
        const cpt = note.codes.filter((c) => /^\d/.test(c));
        d.claims.unshift({
          id: `CLM-${3000 + d.claims.length}`, patientId: pt.id, payer: pt.payer, dos: appt!.start, codes: cpt.length ? cpt : vt.codes,
          icd: note.codes.filter(isDx).slice(0, 4), billed: vt.price, allowed: 0, paid: 0, patientResp: appt!.copay ?? 30, status: "ready",
          aiNote: "Coded from the signed note. Each service is linked to a diagnosis; eligibility checked.",
          history: [{ at: now, text: `Note signed by ${prov.name}; charges captured` }, { at: now, text: "Eligibility verified (270/271): active coverage" }, ...(appt!.copay ? [{ at: appt!.start, text: `Copay ${money(appt!.copay)} collected at check-in` }] : [])],
        });
      } else {
        const amt = pt.membership ? 0 : vt.price;
        if (amt) recordPayment(d, { patientId: pt.id, amount: amt, at: now, method: "Card on file", kind: appt!.type });
      }
      if (rx) d.prescriptions.unshift({ id: uid("rx"), patientId: pt.id, drug: rx.drug, sig: rx.sig, qty: rx.qty, refills: 1, pharmacy: d.kind === "vet" ? "In-house pharmacy" : "CVS #4410, Main St", status: "sent", at: now });
      labPick.filter((o) => !inVisit(o)).forEach((test, i) => {
        d.labs.unshift({ id: `LAB-${4200 + d.labs.length + i}`, patientId: pt.id, providerId: appt!.providerId, test, orderedAt: now, status: "ordered" });
      });
      if (prodPick.length) {
        const items = prodPick.map((pid) => ({ productId: pid, qty: 1 }));
        d.orders.unshift({ id: `ORD-${3200 + d.orders.length}`, patientId: pt.id, items, total: items.reduce((s, it) => s + d.products.find((x) => x.id === it.productId)!.price, 0), status: "recommended", at: now, autoship: false });
      }
      if (note.patientSummary) d.threads.unshift({ id: uid("th"), patientId: pt.id, subject: "Your visit summary", unread: false, status: "done", assignee: "Front desk", priority: "normal",
        messages: [{ id: uid("m"), dir: "out", channel: "portal", author: prov.name, body: note.patientSummary + (prodPick.length ? "\n\nThe products we talked about are ready to order from your portal." : ""), at: now }] });
      d.activity.unshift({ at: now, text: `${prov.name} signed ${pt.name}'s note${d.kind === "insurance" ? "; claim ready to submit" : "; card charged"}${labPick.filter((o) => !inVisit(o)).length ? `; ${labPick.filter((o) => !inVisit(o)).length} lab orders sent` : ""}`, module: "EMR" });
    });
    setPhase("signed");
    toast(`Signed. ${data.kind === "insurance" ? "Claim is ready in Billing" : "Visit charged"}${rx ? ", prescription sent" : ""}.`);
  }

  const phaseLabel = { ready: "Ready", listening: "Listening", paused: "Paused", drafting: "Drafting note", review: saved && !saved.signed ? "Draft, not signed" : "Review note", signed: "Signed" }[phase];
  const mm = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  const setSecBody = (i: number, body: string) => note && setNote({ ...note, sections: note.sections.map((x, j) => (j === i ? { ...x, body } : x)) });
  const dropCode = (c: string) => note && setNote({ ...note, codes: note.codes.filter((x) => x !== c) });

  return (
    <div className="page stack s16">
      <Link href={`/patients/${p.id}`} className="crumb"><Icon name="back" size={16} /> {p.name}&apos;s chart</Link>
      {p.allergies.length > 0 && <div className="allergy-bar" role="note"><Icon name="alert" size={18} /><span><b>Allergies:</b> {p.allergies.join(", ")}</span></div>}
      <div className="card row wrap sb">
        <div className="row">
          <Avatar name={p.name} size="lg" />
          <div>
            <div className="tiny muted">{time(appt.start)} · {appt.type} · {prov.name} · {appt.room}</div>
            <h1 style={{ fontSize: 24 }}><Link href={`/patients/${p.id}`}>{p.name}</Link></h1>
            <div className="muted small">{p.pet ? `${p.pet.species}, ${p.pet.breed}, ${p.age}y` : `${p.age}${p.sex}`} · {p.membership ?? p.payer}</div>
          </div>
        </div>
        <div className="row"><span className="pill dark">{phaseLabel}</span><LiveTag live={live} /></div>
      </div>

      {/* Pre-visit prep: what the provider reads before walking in. */}
      <section className="card prep" aria-label="Before you go in">
        <div className="ch"><h2>Before you go in</h2>{!appt.rooming && !locked && appt.status !== "done" && <button className="btn sm" onClick={() => setRooming(true)}>Room patient</button>}</div>
        <div className="prep-grid">
          <div>
            <h4>Reason for visit</h4>
            <p className="small">{reason || <span className="muted">Not recorded yet</span>}</p>
            {appt.intake && <p className="tiny muted">Intake done in the {cfg.kind === "vet" ? "owner" : "patient"} app{appt.intake.medsConfirmed ? ", meds confirmed" : ""}</p>}
          </div>
          <div>
            <h4>Vitals today</h4>
            {appt.rooming?.vitals.length ? <div className="row wrap vit">{appt.rooming.vitals.map((v) => <span key={v.label} className="pill"><span className="muted">{v.label}</span> {v.value}</span>)}</div>
              : appt.rooming ? <p className="small muted">Roomed without vitals</p> : <p className="small warn-t">Not roomed yet</p>}
            {appt.rooming && <p className="tiny muted">{appt.rooming.medsReviewed ? "Meds" : ""}{appt.rooming.medsReviewed && appt.rooming.allergiesReviewed ? " and allergies" : appt.rooming.allergiesReviewed ? "Allergies" : ""} reviewed at rooming</p>}
          </div>
          <div>
            <h4>Last visit</h4>
            {prior ? <><p className="small">{priorPlan ?? prior.sections[prior.sections.length - 1]?.body}</p><p className="tiny muted">{prior.visitType}, {date(prior.date, { month: "short", day: "numeric", year: "numeric" })}, {data.providers.find((x) => x.id === prior.providerId)?.name}</p></> : <p className="small muted">First visit</p>}
          </div>
          <div>
            <h4>Meds and problems</h4>
            <p className="small">{meds.length ? meds.join("; ") : "No medications"}</p>
            <p className="tiny muted">{p.problems.map((d) => d.label).join(", ") || "No active problems"}</p>
            {pendingLabs.length > 0 && <p className="tiny"><Link className="ul" href={`/patients/${p.id}?tab=chart`}>{pendingLabs.length} lab result{pendingLabs.length === 1 ? "" : "s"} {pendingLabs.some((l) => l.status === "resulted") ? "to review" : "pending"}</Link></p>}
          </div>
        </div>
      </section>

      {signedNote && locked && saved?.signed ? (
        <div className="card">
          <div className="ch"><h2>Signed note</h2><span className="pill ok">Signed{signedNote.signedBy ? ` by ${signedNote.signedBy}` : ""}</span></div>
          {signedNote.sections.map((s) => <div key={s.title} className="note-sec"><h4>{s.title}</h4><p className="small" style={{ whiteSpace: "pre-wrap" }}>{s.body}</p></div>)}
          <p className="tiny muted">Signed notes can't be edited. Add an addendum from the chart.</p>
          <div className="row wrap" style={{ marginTop: 10 }}><Link className="btn sm" href={`/patients/${p.id}?tab=chart`}>Open chart</Link><Link className="btn sm ink" href="/">Back to Today</Link></div>
        </div>
      ) : (
      <div className="split">
        <div className="card">
          <div className="ch">
            <h2 className="row">{phase === "listening" && <span className="rec" />} Scribe {phase === "listening" || phase === "paused" ? <span className="muted small">{mm}</span> : null}</h2>
            {!saved && <div className="seg">
              <button className={!custom ? "on" : ""} onClick={() => setCustom(false)}>Sample visit</button>
              <button className={custom ? "on" : ""} onClick={() => setCustom(true)}>Paste transcript</button>
            </div>}
          </div>
          {saved && !lines.length ? <p className="small muted">This note was drafted earlier and saved without signing. Review it on the right, then sign.</p> : !custom ? (
            <>
              <p className="muted small" style={{ marginBottom: 10 }}>In practice the scribe listens through the browser or phone mic. Here a sample {cfg.name.toLowerCase()} visit plays back.</p>
              <div className="transcript">
                {lines.length === 0 && <div className="empty">Press Start to begin listening.</div>}
                {lines.map((l, i) => { const [who, ...rest] = l.split(":"); return <div key={i} className="tline"><b>{who}:</b>{rest.join(":")}</div>; })}
              </div>
            </>
          ) : (
            <div className="stack">
              <textarea className="in" style={{ minHeight: 240 }} placeholder={"Doctor: What brings you in today?\nPatient: …"} value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Transcript" />
              <button className="btn ink" disabled={!draft.trim() || phase === "drafting"} onClick={generate}>Draft note from transcript</button>
            </div>
          )}
        </div>

        <div className="card">
          <div className="ch"><h2>Note</h2>{note && <AiChip label="Draft, check before signing" />}</div>
          {phase === "drafting" && <div className="empty dots">Writing the note and suggesting codes and orders</div>}
          {!note && phase !== "drafting" && <div className="empty">The draft note, codes and suggested orders show up here when the visit ends.</div>}
          {note && (
            <div>
              {note.sections.filter((s) => s.title !== "Orders").map((s, i) => (
                <div key={i} className="note-sec">
                  <h4>{s.title}{!s.body.trim() && <span className="pill bad" style={{ marginLeft: 8 }}>Empty</span>}</h4>
                  <textarea rows={Math.max(2, Math.ceil(s.body.length / 52))} disabled={locked} value={s.body} onChange={(e) => setSecBody(i, e.target.value)} aria-label={s.title} />
                </div>
              ))}
              <div className="note-sec">
                <h4>{data.kind === "insurance" ? "Diagnoses (ICD-10)" : "Findings"}</h4>
                <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>{(data.kind === "insurance" ? dx : note.codes).map((c) => <CodeChip key={c} c={c} label={p.problems.find((d) => d.code === c)?.label} locked={locked} onDrop={dropCode} />)}{!(data.kind === "insurance" ? dx : note.codes).length && <span className="small down">None. Add a diagnosis to the assessment.</span>}</div>
              </div>
              {data.kind === "insurance" && <div className="note-sec">
                <h4>Services (CPT)</h4>
                <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>{svc.map((c) => <CodeChip key={c} c={c} locked={locked} onDrop={dropCode} />)}</div>
              </div>}
              {note.followUp && <div className="note-sec"><h4>Follow-up</h4><p className="small">{note.followUp}</p></div>}
              {note.patientSummary && <div className="note-sec"><h4>Visit summary for the {cfg.kind === "vet" ? "owner" : "patient"}</h4><p className="small">{note.patientSummary}</p></div>}
            </div>
          )}
        </div>
      </div>
      )}

      {note && !(locked && saved?.signed) && (
        <section className="card" id="signoff" aria-label="Orders and sign-off">
          <h2>Orders and sign-off</h2>
          <p className="muted small" style={{ marginBottom: 12 }}>Nothing below goes out until you sign. Signing sends the prescription and lab orders, {data.kind === "insurance" ? "creates the claim from your codes" : "charges the card on file"}, and posts the summary to the portal.</p>
          <div className="grid g3 orders-grid">
            <fieldset className="stack" disabled={locked}>
              <legend><h4>Prescription</h4></legend>
              {cfg.rx.map((r, i) => {
                const c = rxChecks[i];
                return (
                  <label key={r.drug} className={`rx-opt ${c.allergy ? "is-blocked" : ""}`}>
                    <input type="radio" name="rx" checked={rxPick === i} disabled={!!c.allergy} onChange={() => { setRxPick(i); setAck(false); }} />
                    <span className="grow">
                      <span className="small b">{r.drug}</span> <span className="tiny muted">{r.sig}</span>
                      {c.allergy && <span className="tiny down d-block">Blocked: {c.allergy}</span>}
                      {!c.allergy && c.interactions.map((x) => <span key={x} className="tiny warn-t d-block">Interaction. {x}</span>)}
                      {!c.allergy && c.duplicate && <span className="tiny muted d-block">{c.duplicate}</span>}
                    </span>
                  </label>
                );
              })}
              <label className="rx-opt"><input type="radio" name="rx" checked={rxPick === null} onChange={() => { setRxPick(null); setAck(false); }} /> <span className="small">No prescription</span></label>
              {chk && chk.interactions.length > 0 && <label className="row small ack"><input type="checkbox" checked={ack} onChange={() => setAck(!ack)} /> I&apos;ve reviewed the interaction and want to prescribe</label>}
            </fieldset>
            <fieldset className="stack" disabled={locked}>
              <legend><h4>Labs and in-visit orders</h4></legend>
              {note.orders.length === 0 && <p className="small muted">None suggested</p>}
              {note.orders.map((o) => (
                <label key={o} className="row small"><input type="checkbox" checked={labPick.includes(o)} onChange={() => setLabPick((x) => (x.includes(o) ? x.filter((y) => y !== o) : [...x, o]))} /> {o} <span className="tiny muted">{inVisit(o) ? "given today" : "to lab"}</span></label>
              ))}
              <h4 style={{ marginTop: 12 }}>{cfg.kind === "vet" ? "Home care to recommend" : "Products to recommend"}</h4>
              {data.products.slice(0, 4).map((pr) => (
                <label key={pr.id} className="row small">
                  <input type="checkbox" checked={prodPick.includes(pr.id)} onChange={() => setProdPick((x) => (x.includes(pr.id) ? x.filter((y) => y !== pr.id) : [...x, pr.id]))} />
                  {pr.name} <span className="muted">· {money(pr.price)}</span>
                </label>
              ))}
            </fieldset>
            <div className="stack">
              <h4>Before you sign</h4>
              <ul className="checks">
                {checks.slice(0, -1).map((c) => <li key={c.text} className={c.ok ? "ok" : c.soft ? "soft" : "no"}><span aria-hidden="true">{c.ok ? "✓" : c.soft ? "!" : "○"}</span> {c.text}</li>)}
              </ul>
              {!locked && <label className="row small attest"><input type="checkbox" checked={attest} onChange={() => setAttest(!attest)} /> I reviewed the draft note, codes and orders</label>}
              <div className="hr" />
              <div className="row sb small"><span>{appt.type}</span><span>{money(vt.price)}</span></div>
              {data.kind === "insurance" ? <div className="row sb small"><span>Copay</span><span>{appt.copay ? `${money(appt.copay)} paid at check-in` : "Not collected"}</span></div> : p.membership ? <div className="row sb small"><span>Membership credit</span><span>−{money(vt.price)}</span></div> : null}
              {!locked ? (
                <div className="stack">
                  <button className="btn cta sign-btn" onClick={sign} disabled={!canSign} aria-describedby="sign-why"><Icon name="check" /> Sign and send orders</button>
                  <span id="sign-why" className="tiny muted d-block">{blockers.length ? `${blockers.length} item${blockers.length === 1 ? "" : "s"} left` : "Ready to sign"}</span>
                  <button className="btn sm" onClick={saveDraft}>Save draft, sign later</button>
                </div>
              ) : (
                <div className="stack">
                  <span className="pill ok">Signed by {prov.name}</span>
                  <div className="row wrap"><Link className="btn sm" href={`/patients/${p.id}`}>Open chart</Link><Link className="btn sm" href="/rcm">See billing</Link><button className="btn sm ink" onClick={() => router.push("/")}>Next patient</button></div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
      {rooming && <RoomingDrawer appt={appt} onClose={() => setRooming(false)} />}
      {/* Floating control bar: always in reach while the visit runs. */}
      {!(locked && saved?.signed) && <div className="scribe-bar" role="toolbar" aria-label="Scribe controls">
        <span className="sb-state">
          {phase === "listening" ? <span className="rec" /> : <Icon name="mic" size={16} />}
          <span><span className="b">{phaseLabel}</span>{(phase === "listening" || phase === "paused") && <span className="muted"> · {mm}</span>}</span>
        </span>
        {!custom && !saved && (phase === "ready" || phase === "paused") && lines.length < cfg.transcript.length && <button className="btn cta" onClick={() => setPhase("listening")}><Icon name="mic" /> {lines.length ? "Resume" : "Start listening"}</button>}
        {!custom && phase === "listening" && <button className="btn" onClick={() => setPhase("paused")}>Pause</button>}
        {!custom && (phase === "paused" || phase === "listening") && lines.length > 2 && <button className="btn ink" onClick={generate}>End and draft note</button>}
        {phase === "review" && <button className="btn cta" onClick={sign}><Icon name="check" /> {canSign ? "Sign" : "Review and sign"}</button>}
        {phase === "signed" && <button className="btn ink" onClick={() => router.push("/")}>Next patient</button>}
      </div>}
    </div>
  );
}

function CodeChip({ c, label, locked, onDrop }: { c: string; label?: string; locked: boolean; onDrop: (c: string) => void }) {
  return (
    <span className="pill peri code-chip">{c}{label ? ` · ${label}` : ""}
      {!locked && <button type="button" onClick={() => onDrop(c)} aria-label={`Remove ${c}`}>×</button>}
    </span>
  );
}
