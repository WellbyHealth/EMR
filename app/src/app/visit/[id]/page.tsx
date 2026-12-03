"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { recordPayment } from "@/lib/ledger";
import { SPECIALTIES } from "@/lib/specialties";
import { money, time, uid } from "@/lib/format";
import { callAi } from "@/lib/ai-client";
import type { ScribeResult } from "@/lib/ai-types";
import { AiChip, Avatar, EmptyState, LiveTag } from "@/components/ui";
import { Icon } from "@/components/Icon";

type Phase = "ready" | "listening" | "paused" | "drafting" | "review" | "signed";

export default function Visit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, specialty, update, toast } = useStore();
  const router = useRouter();
  const cfg = SPECIALTIES[specialty];
  const appt = data.appointments.find((a) => a.id === id);
  const p = data.patients.find((x) => x.id === appt?.patientId);
  const [phase, setPhase] = useState<Phase>("ready");
  const [lines, setLines] = useState<string[]>([]);
  const [custom, setCustom] = useState(false);
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState<ScribeResult | null>(null);
  const [live, setLive] = useState<boolean | null>(null);
  const [rxPick, setRxPick] = useState<number | null>(0);
  const [prodPick, setProdPick] = useState<string[]>([]);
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

  useEffect(() => { setProdPick(data.products.slice(0, 2).map((x) => x.id)); }, [data.products]);

  if (!appt || !p) return <div className="page"><EmptyState icon="visit" title="We couldn't find that visit" hint="It may have been cancelled, or the sample data was reset." action={<Link className="btn sm" href="/">Back to Today</Link>} /></div>;
  const prov = data.providers.find((x) => x.id === appt.providerId)!;
  const vt = data.visitTypes.find((v) => v.name === appt.type) ?? data.visitTypes[0];

  async function generate() {
    const transcript = custom ? draft.split("\n").map((s) => s.trim()).filter(Boolean) : lines;
    if (!transcript.length) return;
    setPhase("drafting");
    const res = await callAi({
      mode: "scribe", specialty, kind: data.kind, visitType: appt!.type, patient: p!.pet ? `${p!.name} (${p!.pet.species}, ${p!.pet.breed}, ${p!.age}y)` : `${p!.name}, ${p!.age}${p!.sex}`,
      transcript, diagnoses: p!.problems, suggestedCodes: [...vt.codes, ...p!.problems.slice(0, 2).map((d) => d.code)],
    });
    setLive(res.live);
    setNote(res.json as ScribeResult);
    setPhase("review");
  }

  function sign() {
    if (!note) return;
    const now = new Date().toISOString();
    const rx = rxPick !== null ? cfg.rx[rxPick] : null;
    update((d) => {
      const pt = d.patients.find((x) => x.id === p!.id)!;
      pt.notes.unshift({ id: uid("note"), date: now, providerId: appt!.providerId, visitType: appt!.type, sections: note.sections, codes: note.codes, signed: true, aiDrafted: true });
      pt.lastVisit = now;
      if (pt.status === "new") { pt.status = "active"; pt.tags = pt.tags.filter((t) => t !== "New"); }
      const a = d.appointments.find((x) => x.id === appt!.id)!;
      a.status = "done";
      if (d.kind === "insurance" && vt.codes[0] !== "Self-pay") {
        d.claims.unshift({
          id: `CLM-${3000 + d.claims.length}`, patientId: pt.id, payer: pt.payer, dos: now, codes: note.codes.filter((c) => /^\d{5}|^9\d{4}/.test(c)).length ? note.codes.filter((c) => /^\d/.test(c)) : vt.codes,
          icd: note.codes.filter((c) => /^[A-Z]\d/.test(c)).slice(0, 4), billed: vt.price, allowed: 0, paid: 0, patientResp: 30, status: "ready",
          aiNote: "Coded from the signed note by ARIYA. Eligibility verified, no scrubber errors.", history: [{ at: now, text: "Encounter signed, charges captured by AI scribe" }, { at: now, text: "Eligibility verified (270/271): active coverage" }],
        });
        recordPayment(d, { patientId: pt.id, amount: 30, at: now, method: "Card on file", kind: "Copay" });
      } else {
        const amt = pt.membership ? 0 : vt.price;
        if (amt) recordPayment(d, { patientId: pt.id, amount: amt, at: now, method: "Card on file", kind: appt!.type });
        pt.ltv += amt;
      }
      if (rx) d.prescriptions.unshift({ id: uid("rx"), patientId: pt.id, drug: rx.drug, sig: rx.sig, qty: rx.qty, refills: 1, pharmacy: d.kind === "vet" ? "In-house pharmacy" : "CVS #4410, Main St", status: "sent", at: now });
      if (prodPick.length) {
        const items = prodPick.map((pid) => ({ productId: pid, qty: 1 }));
        d.orders.unshift({ id: `ORD-${3200 + d.orders.length}`, patientId: pt.id, items, total: items.reduce((s, it) => s + d.products.find((x) => x.id === it.productId)!.price, 0), status: "recommended", at: now, autoship: false });
      }
      const th = { id: uid("th"), patientId: pt.id, subject: "Your visit summary", unread: false, status: "done" as const, assignee: "Front desk", priority: "normal" as const,
        messages: [{ id: uid("m"), dir: "out" as const, channel: "portal" as const, author: prov.name, body: note.patientSummary + (prodPick.length ? "\n\nYour recommended products are ready to order in one tap from your portal." : ""), at: now, ai: true }] };
      d.threads.unshift(th);
      d.activity.unshift({ at: now, text: `AI scribe drafted ${pt.name}'s note; ${prov.name} signed it${d.kind === "insurance" ? ", claim queued" : ", payment collected"}`, module: "EMR" });
    });
    setPhase("signed");
    toast("Note signed. Billing, Rx, and follow-ups are done.");
  }

  const phaseLabel = { ready: "Ready", listening: "Listening", paused: "Paused", drafting: "Drafting note", review: "Review note", signed: "Signed" }[phase];
  const mm = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;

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
            <div className="row wrap" style={{ gap: 6, marginTop: 4 }}>
              {p.problems.map((d) => <span key={d.code} className="pill">{d.label}</span>)}
              <span className="pill">{p.membership ?? p.payer}</span>
            </div>
          </div>
        </div>
        <div className="row"><span className="pill dark">{phaseLabel}</span><LiveTag live={live} /></div>
      </div>

      <div className="split">
        <div className="card">
          <div className="ch">
            <h2 className="row">{phase === "listening" && <span className="rec" />} Ambient scribe {phase === "listening" || phase === "paused" ? <span className="muted small">{mm}</span> : null}</h2>
            <div className="seg">
              <button className={!custom ? "on" : ""} onClick={() => setCustom(false)}>Simulated visit</button>
              <button className={custom ? "on" : ""} onClick={() => setCustom(true)}>Paste transcript</button>
            </div>
          </div>
          {!custom ? (
            <>
              <p className="muted small" style={{ marginBottom: 10 }}>In the real product, ARIYA listens through the browser or phone mic. Here, a sample {cfg.name.toLowerCase()} visit plays back as if spoken.</p>
              <div style={{ minHeight: 220, maxHeight: 420, overflow: "auto", background: "var(--paper)", borderRadius: 14, padding: "10px 14px", border: "1px solid var(--line)" }}>
                {lines.length === 0 && <div className="empty">Press Start to begin listening.</div>}
                {lines.map((l, i) => { const [who, ...rest] = l.split(":"); return <div key={i} className="tline"><b>{who}:</b>{rest.join(":")}</div>; })}
              </div>

            </>
          ) : (
            <div className="stack">
              <textarea className="in" style={{ minHeight: 240 }} placeholder={"Doctor: What brings you in today?\nPatient: …"} value={draft} onChange={(e) => setDraft(e.target.value)} />
              <button className="btn ink" disabled={!draft.trim() || phase === "drafting"} onClick={generate}>✦ Draft note from transcript</button>
            </div>
          )}
        </div>

        <div className="card">
          <div className="ch"><h2>Note</h2>{note && <AiChip label="Drafted by ARIYA" />}</div>
          {phase === "drafting" && <div className="empty dots">ARIYA is writing the note, coding the visit, and pulling orders</div>}
          {!note && phase !== "drafting" && <div className="empty">The draft note, codes, orders, and patient summary appear here after the visit.</div>}
          {note && (
            <div>
              {note.sections.map((s, i) => (
                <div key={i} className="note-sec">
                  <h4>{s.title}</h4>
                  <textarea rows={Math.max(2, Math.ceil(s.body.length / 52))} disabled={phase === "signed"} value={s.body} onChange={(e) => setNote({ ...note, sections: note.sections.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)) })} aria-label={s.title} />
                </div>
              ))}
              <div className="note-sec">
                <h4>{data.kind === "insurance" ? "Codes (CPT / ICD-10)" : "Services and findings"}</h4>
                <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>{note.codes.map((c) => <span key={c} className="pill peri">{c}</span>)}</div>
              </div>
              {note.orders.length > 0 && <div className="note-sec"><h4>Orders</h4><div className="row wrap" style={{ gap: 6, marginTop: 6 }}>{note.orders.map((c) => <span key={c} className="pill teal">{c}</span>)}</div></div>}
              <div className="note-sec"><h4>Follow-up</h4><p className="small">{note.followUp}</p></div>
              <div className="note-sec"><h4>After-visit summary (sent to portal)</h4><p className="small">{note.patientSummary}</p></div>
            </div>
          )}
        </div>
      </div>

      {note && (
        <div className="card">
          <h2>One click finishes the visit</h2>
          <p className="muted small" style={{ marginBottom: 12 }}>Signing creates the {data.kind === "insurance" ? "claim and collects the copay" : "charge on the card on file"}, sends the prescription, recommends products, and posts the summary to the {cfg.kind === "vet" ? "owner's" : "patient's"} portal.</p>
          <div className="grid g3">
            <div className="stack">
              <h4>Prescription</h4>
              {cfg.rx.map((r, i) => (
                <label key={r.drug} className="row small"><input type="radio" name="rx" checked={rxPick === i} onChange={() => setRxPick(i)} disabled={phase === "signed"} /> {r.drug} <span className="muted">· {r.sig}</span></label>
              ))}
              <label className="row small"><input type="radio" name="rx" checked={rxPick === null} onChange={() => setRxPick(null)} disabled={phase === "signed"} /> No prescription</label>
            </div>
            <div className="stack">
              <h4>{cfg.kind === "vet" ? "Home care to recommend" : "Products / supplements to recommend"}</h4>
              {data.products.map((pr) => (
                <label key={pr.id} className="row small">
                  <input type="checkbox" checked={prodPick.includes(pr.id)} disabled={phase === "signed"} onChange={() => setProdPick((x) => (x.includes(pr.id) ? x.filter((y) => y !== pr.id) : [...x, pr.id]))} />
                  {pr.name} <span className="muted">· {money(pr.price)}</span>
                </label>
              ))}
            </div>
            <div className="stack">
              <h4>Charges</h4>
              <div className="row sb small"><span>{appt.type}</span><span>{money(vt.price)}</span></div>
              {data.kind === "insurance" ? <div className="row sb small"><span>Patient copay (est.)</span><span>{money(30)}</span></div> : p.membership ? <div className="row sb small"><span>Membership credit</span><span>−{money(vt.price)}</span></div> : null}
              <div className="hr" />
              {phase !== "signed" ? (
                <button className="btn cta" onClick={sign}><Icon name="check" /> Sign and finish visit</button>
              ) : (
                <div className="stack">
                  <span className="pill ok">Signed and complete</span>
                  <div className="row wrap"><Link className="btn sm" href={`/patients/${p.id}`}>Open chart</Link><Link className="btn sm" href={data.kind === "insurance" ? "/rcm" : "/rcm"}>See billing</Link><button className="btn sm ink" onClick={() => router.push("/")}>Next patient</button></div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Floating control bar, like a media player: always in reach while the visit runs. */}
      <div className="scribe-bar" role="toolbar" aria-label="Scribe controls">
        <span className="sb-state">
          {phase === "listening" ? <span className="rec" /> : <Icon name="mic" size={16} />}
          <span><span className="b">{phaseLabel}</span>{(phase === "listening" || phase === "paused") && <span className="muted"> · {mm}</span>}</span>
        </span>
        {!custom && (phase === "ready" || phase === "paused") && lines.length < cfg.transcript.length && <button className="btn cta" onClick={() => setPhase("listening")}><Icon name="mic" /> {lines.length ? "Resume" : "Start listening"}</button>}
        {!custom && phase === "listening" && <button className="btn" onClick={() => setPhase("paused")}>Pause</button>}
        {!custom && (phase === "paused" || phase === "listening") && lines.length > 2 && <button className="btn ink" onClick={generate}>✦ End and draft note</button>}
        {phase === "review" && <button className="btn cta" onClick={sign}><Icon name="check" /> Sign note</button>}
        {phase === "signed" && <button className="btn ink" onClick={() => router.push("/")}>Next patient</button>}
      </div>
    </div>
  );
}
