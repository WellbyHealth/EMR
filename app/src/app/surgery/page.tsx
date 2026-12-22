"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { SPECIALTIES } from "@/lib/specialties";
import { useQuery } from "@/lib/useQuery";
import { date, money, time, uid } from "@/lib/format";
import { blankDocs, cardFor, caseCost, freeSlot, isActive, lensTag, missingDocs, needsImplant, secondLabel, siteLabel } from "@/lib/asc";
import type { CaseDoc, PracticeData, SurgCase } from "@/lib/types";
import { ClinicianAvatar, EmptyState, Kpi, Modal, PageHead } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { TH, TIco } from "@/components/Tone";
import { DocChip, StagePill } from "@/components/Surgery";
import { eligState, openFlags } from "@/lib/eligibility";

type Tab = "board" | "prep" | "cards" | "implants";
const DAY = 86400000;
const sameDay = (a: string | Date, b: Date) => new Date(a).toDateString() === b.toDateString();
const BLOCK_MIN = 9.5 * 60 - 60;

/** Business days ahead that have cases, for the day switcher. */
function caseDays(data: PracticeData, n: number) {
  const out: Date[] = [];
  const t = new Date(); t.setHours(0, 0, 0, 0);
  for (let i = 0; out.length < n && i < 20; i++) {
    const d = new Date(t.getTime() + i * DAY);
    if (i === 0 || data.asc!.cases.some((c) => sameDay(c.start, d))) out.push(d);
  }
  return out;
}
const dayName = (d: Date) => (sameDay(new Date(), d) ? "Today" : sameDay(new Date(Date.now() + DAY), d) ? "Tomorrow" : date(d.toISOString(), { weekday: "short", month: "short", day: "numeric" }));

export default function Surgery() {
  const { data, setSpecialty } = useStore();
  const qTab = useQuery("tab");
  const [tab, setTab] = useState<Tab>("board");
  const [booking, setBooking] = useState(false);
  useEffect(() => { if (qTab && ["board", "prep", "cards", "implants"].includes(qTab)) setTab(qTab as Tab); }, [qTab]);

  if (!data.asc) {
    return (
      <div className="page stack s16">
        <PageHead title="Surgery" />
        <div className="card">
          <EmptyState art="surgery" title="The surgery board is for surgery centers" hint="Switch the practice type to see cases by room, preference cards, implant logs and facility claims with sample data."
            action={<button className="btn ink" onClick={() => setSpecialty("surgery-center")}>Switch to a sample surgery center</button>} />
        </div>
      </div>
    );
  }
  const asc = data.asc;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todays = asc.cases.filter((c) => sameDay(c.start, today));
  const live = todays.filter((c) => isActive(c.stage));
  const next3 = asc.cases.filter((c) => { const d = +new Date(c.start); return d >= today.getTime() + DAY && d < today.getTime() + 4 * DAY; });
  const ready = next3.filter((c) => !missingDocs(c).length).length;
  const toSign = asc.cases.filter((c) => (c.stage === "pacu" || c.stage === "discharged") && !c.opNote?.signedAt);

  return (
    <div className="page stack s16">
      <PageHead title="Surgery" sub={`${data.practice}. Every case from booking to the claim, by room and surgeon.`}>
        <Link className="btn" href="/tracker"><Icon name="tv" /> Family board</Link>
        <button className="btn ink" onClick={() => setBooking(true)}><Icon name="plus" /> Book a case</button>
      </PageHead>

      <div className="grid g3">
        <Kpi tone="info" icon={data.specialty === "eye-care" ? "eye" : "joint"} label="Cases today" value={String(todays.length)} delta={`${todays.filter((c) => c.stage === "discharged").length} done, ${todays.filter((c) => c.stage === "booked").length} still to come`} />
        <Kpi tone={ready === next3.length ? "ok" : "alert"} icon="claim" label="Charts ready, next 3 days" value={`${ready} of ${next3.length}`} delta={`${next3.length - ready} cases missing paperwork`} up={ready === next3.length} />
        <Kpi tone="note" icon="note" label="Op notes to sign" value={String(toSign.length)} delta="Signed notes go straight to billing" />
      </div>

      <div className="seg" role="tablist" aria-label="Surgery views">
        {([["board", "Case board"], ["prep", "Chart prep"], ["cards", "Preference cards"], ["implants", data.specialty === "eye-care" ? "Lenses" : "Implants"]] as [Tab, string][]).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === "board" && <Board />}
      {tab === "prep" && <Prep />}
      {tab === "cards" && <Cards />}
      {tab === "implants" && <Implants />}
      {booking && <BookCase onClose={() => setBooking(false)} />}
    </div>
  );
}

function Board() {
  const { data, toast } = useStore();
  const asc = data.asc!;
  const days = useMemo(() => caseDays(data, 3), [data]);
  const [di, setDi] = useState(0);
  const [showDone, setShowDone] = useState(false);
  const day = days[di] ?? days[0];
  const pt = (id: string) => data.patients.find((p) => p.id === id);
  const surgeon = (id?: string) => data.providers.find((p) => p.id === id);
  // Finished cases with a signed note need nothing more, so they fold away.
  const settled = (c: SurgCase) => c.stage === "discharged" && !!c.opNote?.signedAt;

  return (
    <div className="stack s12">
      <div className="row sb wrap">
        <div className="seg" aria-label="Day">
          {days.map((d, i) => <button key={i} className={i === di ? "on" : ""} aria-pressed={i === di} onClick={() => setDi(i)}>{dayName(d)}</button>)}
        </div>
        <span className="tiny muted">Cases move along as the team taps each step. Open a case to work it.</span>
      </div>
      <div className="or-lanes">
        {asc.rooms.map((room) => {
          const cs = asc.cases.filter((c) => c.room === room.name && sameDay(c.start, day)).sort((a, b) => a.start.localeCompare(b.start));
          const booked = cs.reduce((s, c) => s + c.minutes, 0);
          const pct = Math.min(100, Math.round((booked / BLOCK_MIN) * 100));
          const s = surgeon(room.surgeonId);
          return (
            <section key={room.name} className="card or-lane" aria-label={room.name}>
              <div className="or-head">
                <div className="row sb"><h3>{room.name}</h3>{s && <span className="tiny b">{s.name}</span>}</div>
                <div className="tiny muted">{room.note}</div>
                {s && cs.length > 0 && <div className="or-use" title={`${booked} of ${BLOCK_MIN} block minutes booked`}><div className="bar"><i style={{ width: `${pct}%` }} /></div><span className="tiny">{pct}% of block booked</span></div>}
              </div>
              {cs.length === 0
                ? <div className="or-open"><span className="or-open-art"><img src="/spots/or-open.webp" alt="" width={72} height={72} decoding="async" /></span><p className="small muted">{s ? `Not ${s.name}'s operating day. The block is open.` : "No cases. This block is open."}</p><button className="btn sm" onClick={() => toast(`Waitlist offered ${room.name} on ${dayName(day).toLowerCase()} (simulated). Surgeons with cases waiting get first pick.`)}>Offer to the waitlist</button></div>
                : <div className="or-cases">{(() => { const done = cs.filter(settled); return done.length > 0 ? <button className="btn sm ghost or-done" aria-expanded={showDone} onClick={() => setShowDone((v) => !v)}><Icon name="check" size={12} /> {showDone ? `Hide ${done.length} finished` : `${done.length} finished, gone home`}</button> : null; })()}{cs.filter((c) => showDone || !settled(c)).map((c) => {
                    const p = pt(c.patientId);
                    const miss = missingDocs(c).length;
                    return (
                      <Link key={c.id} href={`/surgery/${c.id}`} className={`or-case st-${c.stage}`}>
                        <div className="row sb"><span className="b nowrap">{time(c.start)}</span><StagePill c={c} /></div>
                        <div className="b">{p?.name}</div>
                        <div className="tiny muted">{c.procedure}, {siteLabel(c)} · {c.minutes} min</div>
                        <div className="row wrap" style={{ gap: 6 }}>
                          {c.stage === "booked" && (miss ? <span className="pill bad"><Icon name="alert" size={12} /> {miss} missing</span> : <span className="pill ok"><Icon name="check" size={12} /> Chart ready</span>)}
                          {c.stage === "booked" && (() => { const e = data.eligibility?.find((x) => x.apptId === c.apptId); const st = e ? eligState(e) : null; return st === "blocked" ? <span className="pill bad"><Icon name="alert" size={12} /> Coverage problem</span> : st === "action" ? <span className="pill warn"><Icon name="dollar" size={12} /> {openFlags(e!)[0]?.code === "estimate" ? "Estimate to send" : "Coverage to review"}</span> : null; })()}
                          {lensTag(c) && <span className="pill peri"><Icon name="eye" size={12} /> {lensTag(c)}</span>}
                          {c.firstSideOn && <span className="pill lab"><Icon name="check" size={12} /> {secondLabel(c.procedure)}</span>}
                          {(c.stage === "pacu" || c.stage === "discharged") && !c.opNote?.signedAt && <span className="pill notec"><Icon name="note" size={12} /> Note to sign</span>}
                        </div>
                      </Link>
                    );
                  })}</div>}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function Prep() {
  const { data, update, toast } = useStore();
  const asc = data.asc!;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const upcoming = asc.cases.filter((c) => { const d = +new Date(c.start); return d >= today.getTime() + DAY && d < today.getTime() + 6 * DAY; }).sort((a, b) => a.start.localeCompare(b.start));
  const gaps = upcoming.flatMap((c) => missingDocs(c).filter((d) => d.status === "missing").map((d) => ({ c, d })));
  const byKind = (k: CaseDoc["key"][]) => gaps.filter((g) => k.includes(g.d.key)).length;
  const pt = (id: string) => data.patients.find((p) => p.id === id);
  const sname = (id: string) => data.providers.find((p) => p.id === id)?.name.replace("Dr. ", "Dr. ") ?? "";

  const chaseAll = () => {
    update((d) => {
      for (const c of d.asc!.cases) for (const doc of c.docs) {
        if (doc.status !== "missing" || !upcoming.some((u) => u.id === c.id)) continue;
        doc.status = "requested"; doc.at = new Date().toISOString();
        doc.note = doc.key === "hp" ? "Records request faxed to the referring office" : doc.key === "consent" ? "Consent added to the pre-op visit list" : doc.key === "imaging" ? `${doc.label} requested from the surgeon's clinic` : "Portal reminder sent";
      }
    });
    toast(`Arrow sent ${gaps.length} requests (simulated). Texts only ask patients to finish forms in the portal; nothing clinical goes by text.`);
  };
  const receive = (caseId: string, key: CaseDoc["key"]) => update((d) => {
    const doc = d.asc!.cases.find((c) => c.id === caseId)?.docs.find((x) => x.key === key);
    if (doc) { doc.status = "done"; doc.at = new Date().toISOString(); doc.note = "Received and filed to the case"; }
  });

  const days = [...new Set(upcoming.map((c) => new Date(c.start).toDateString()))];
  return (
    <div className="stack s16">
      <div className="card ai-edge">
        <div className="ch"><TH tone="note" icon="spark" as="h2">Arrow&apos;s chart prep</TH><span className="ai-tag">Drafted by Arrow</span></div>
        {gaps.length === 0
          ? <p className="small">Every case for the next five days has its paperwork in, or a request out.</p>
          : <>
              <p className="small">{gaps.length} documents are missing across {new Set(gaps.map((g) => g.c.id)).size} upcoming cases. Arrow has drafted the requests; you approve them once.</p>
              <div className="irows">
                <div className="irow"><TIco tone="lab" icon="send" /><span className="grow">Records requests to referring offices for history and physicals</span><b>{byKind(["hp", "imaging"])}</b></div>
                <div className="irow"><TIco tone="info" icon="sms" /><span className="grow">Portal reminders for health questionnaires and medication lists. The text only says the forms are ready.</span><b>{byKind(["questionnaire", "meds"])}</b></div>
                <div className="irow"><TIco tone="warn" icon="note" /><span className="grow">Consents added to the pre-op nurse&apos;s call list</span><b>{byKind(["consent"])}</b></div>
              </div>
              <div className="row" style={{ marginTop: 12 }}><button className="btn ink" onClick={chaseAll}><Icon name="send" /> Send all {gaps.length} requests</button><span className="tiny muted">Simulated. Nothing leaves this demo.</span></div>
            </>}
      </div>
      {days.map((dk) => (
        <div className="card" key={dk}>
          <div className="ch"><h2>{dayName(new Date(dk))}</h2><span className="tiny muted">{upcoming.filter((c) => new Date(c.start).toDateString() === dk && !missingDocs(c).length).length} of {upcoming.filter((c) => new Date(c.start).toDateString() === dk).length} ready</span></div>
          <div className="list">
            {upcoming.filter((c) => new Date(c.start).toDateString() === dk).map((c) => {
              const p = pt(c.patientId);
              const open = missingDocs(c);
              return (
                <div key={c.id} className="prep-row">
                  <div className="grow">
                    <Link href={`/surgery/${c.id}`} className="b ul">{p?.name}</Link>
                    <div className="tiny muted">{time(c.start)} · {c.procedure}, {siteLabel(c)} · {sname(c.surgeonId)} · {c.room}</div>
                    <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>
                      {c.docs.map((d) => <DocChip key={d.key} d={d} />)}
                      {c.firstSideOn && <span className="pill lab" title="Answers carried over from the first surgery; a nurse confirms changes by phone"><Icon name="check" size={12} /> {secondLabel(c.procedure)}, forms reused</span>}
                    </div>
                  </div>
                  {open.length > 0 && <button className="btn sm" onClick={() => receive(c.id, open[0].key)}>Mark {open[0].label.toLowerCase()} received</button>}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function Cards() {
  const { data } = useStore();
  const asc = data.asc!;
  return (
    <div className="stack s16">
      <p className="small muted">A preference card rides along with every case it matches: the op note template, supplies, {data.specialty === "eye-care" ? "lens" : "implant"} and drugs. Costs are sample numbers so you can see the margin on each case.</p>
      {data.providers.filter((s) => asc.cards.some((c) => c.surgeonId === s.id)).map((s) => (
        <div key={s.id} className="stack s12">
          <h2 className="sec-h row" style={{ gap: 10 }}><ClinicianAvatar name={s.name} color={s.color} />{s.name}</h2>
          <div className="grid g2">
            {asc.cards.filter((c) => c.surgeonId === s.id).sort((a, b) => data.visitTypes.findIndex((v) => v.name === a.procedure) - data.visitTypes.findIndex((v) => v.name === b.procedure)).map((card) => {
              const cost = caseCost(card);
              return (
                <div className="card stack s12" key={card.id}>
                  <div className="ch"><TH tone="med" icon="layers" as="h3">{card.procedure}</TH><span className="pill">CPT {card.cpt}</span></div>
                  <div className="tiny muted">{card.minutes} min · {card.anesthesia} · updated {date(card.updatedAt)}</div>
                  <table className="t mini">
                    <thead><tr><th scope="col">Supply</th><th scope="col" className="r">Qty</th><th scope="col" className="r">Cost</th></tr></thead>
                    <tbody>
                      {card.supplies.map((x) => <tr key={x.item}><td>{x.item}</td><td className="r">{x.qty}</td><td className="r">{money(x.qty * x.unit)}</td></tr>)}
                      {card.implant && <tr><td>{card.implant.item} <span className="tiny muted">(default {data.specialty === "eye-care" ? "lens" : "implant"})</span></td><td className="r">1</td><td className="r">{money(card.implant.unit)}</td></tr>}
                    </tbody>
                  </table>
                  <div className="tiny"><b>Drugs:</b> {card.drugs.join(", ")}</div>
                  <div className="cost-row">
                    <div><span className="tiny muted">Supplies and {data.specialty === "eye-care" ? "lens" : "implant"}</span><b>{money(cost.supplies + cost.implant)}</b></div>
                    <div><span className="tiny muted">Room time</span><b>{money(cost.room)}</b></div>
                    <div><span className="tiny muted">Sample payment</span><b>{money(card.pays)}</b></div>
                    <div><span className="tiny muted">Margin per case</span><b className={cost.margin > 0 ? "ok-t" : "bad-t"}>{money(cost.margin)}</b></div>
                  </div>
                  <details><summary className="small b">Op note template</summary><div className="stack s8" style={{ marginTop: 8 }}>{card.note.map((n) => <div key={n.title} className="small"><b>{n.title}.</b> {n.body}</div>)}</div></details>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function Implants() {
  const { data, update, toast } = useStore();
  const asc = data.asc!;
  const logged = asc.cases.filter((c) => c.implant).sort((a, b) => b.implant!.at.localeCompare(a.implant!.at)).slice(0, 12);
  const low = asc.implants.filter((i) => i.onHand < i.par);
  const reorder = () => {
    update((d) => {
      const amount = low.reduce((s, i) => s + (i.par * 2 - i.onHand) * i.unit, 0);
      d.bills.unshift({ id: `PO-${1300 + d.bills.length}`, vendor: data.specialty === "eye-care" ? "Alcon Vision" : "Stryker", category: data.specialty === "eye-care" ? "Intraocular lenses" : "Joint implants", amount, due: new Date(Date.now() + 14 * DAY).toISOString(), status: "needs approval", memo: `Restock to twice par: ${low.map((i) => i.item).join(", ")}`, poMatch: true });
    });
    toast("Purchase order drafted. It's waiting for approval in Finance.");
  };
  return (
    <div className="grid g2">
      <div className="card">
        <div className="ch"><TH tone="med" icon="box" as="h2">{data.specialty === "eye-care" ? "Lenses and devices on the shelf" : "Implants and devices on the shelf"}</TH>{low.length > 0 && <button className="btn sm ink" onClick={reorder}>Draft reorder ({low.length})</button>}</div>
        <table className="t resp">
          <thead><tr><th scope="col">Item</th><th scope="col" className="r">On hand</th><th scope="col" className="r">Par</th><th scope="col">Next expiry</th><th scope="col" className="r">Unit cost</th></tr></thead>
          <tbody>
            {asc.implants.map((i) => (
              <tr key={i.id}>
                <td>{i.item} {i.onHand < i.par && <span className="pill warn"><Icon name="alert" size={12} /> Below par</span>}</td>
                <td className="r">{i.onHand}</td><td className="r">{i.par}</td><td>{date(i.nextExpiry, { month: "short", year: "numeric" })}</td><td className="r">{money(i.unit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card">
        <div className="ch"><TH tone="lab" icon="scan" as="h2">{data.specialty === "eye-care" ? "Lens log" : "Implant log"}</TH><span className="tiny muted">Lot and serial, scanned in the OR</span></div>
        <div className="list">
          {logged.map((c) => (
            <Link key={c.id} href={`/surgery/${c.id}`} className="row sb">
              <span><span className="b">{c.implant!.model}, {c.implant!.size}</span><span className="tiny muted" style={{ display: "block" }}>{data.patients.find((p) => p.id === c.patientId)?.name} · {siteLabel(c)} · {date(c.implant!.at)}</span></span>
              <span className="tiny mono">Lot {c.implant!.lot}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function BookCase({ onClose }: { onClose: () => void }) {
  const { data, update, toast } = useStore();
  const router = useRouter();
  const asc = data.asc!;
  const procs = [...new Set(asc.cards.map((c) => c.procedure))];
  const [patientId, setPatientId] = useState(data.patients[8].id);
  const [proc, setProc] = useState(procs[0]);
  const surgeons = data.providers.filter((p) => asc.cards.some((c) => c.surgeonId === p.id && c.procedure === proc));
  const [surgeonId, setSurgeonId] = useState(surgeons[0]?.id ?? "p1");
  const sid = surgeons.some((s) => s.id === surgeonId) ? surgeonId : surgeons[0]?.id;
  const [side, setSide] = useState<SurgCase["side"]>("Right");
  const days = useMemo(() => {
    const out: Date[] = []; const t = new Date(); t.setHours(0, 0, 0, 0);
    const block = SPECIALTIES[data.specialty].blockDays?.[sid ?? ""];
    for (let i = 1; out.length < 10 && i < 60; i++) { const d = new Date(t.getTime() + i * DAY); if (d.getDay() !== 0 && d.getDay() !== 6 && (!block || block.includes(d.getDay()))) out.push(d); }
    return out;
  }, [data.specialty, sid]);
  const [dayI, setDayI] = useState(0);
  const card = sid ? cardFor(asc, sid, proc) : undefined;
  const slot = card && sid && days[dayI] ? freeSlot(data, sid, card.minutes, days[dayI]) : null;
  const room = asc.rooms.find((r) => r.surgeonId === sid)?.name ?? "Procedure 2";

  const book = () => {
    if (!card || !slot || !sid) return;
    const apptId = uid("ap");
    const caseId = `case-${apptId}`;
    update((d) => {
      d.appointments.push({ id: apptId, patientId, providerId: sid, start: slot.toISOString(), minutes: card.minutes, type: proc, status: "scheduled", source: "Front desk", room });
      d.asc!.cases.push({
        id: caseId, apptId, patientId, surgeonId: sid, procedure: proc, cpt: card.cpt, side, room, start: slot.toISOString(), minutes: card.minutes,
        stage: "booked", times: {}, anesthesia: card.anesthesia, anesthetist: "Dana Whitcomb, CRNA", docs: blankDocs(proc), code: String(1000 + Math.floor(Math.random() * 9000)),
        plannedImplant: needsImplant(proc) ? { model: card.implant?.item ?? "Implant", size: data.specialty === "eye-care" ? "Power pending biometry" : "Pending templating" } : undefined,
      });
    });
    onClose();
    toast(`Booked ${proc.toLowerCase()} for ${date(slot.toISOString(), { weekday: "short", month: "short", day: "numeric" })} at ${time(slot.toISOString())}. The preference card is attached and chart prep has started.`, { label: "Open case", run: () => router.push(`/surgery/${caseId}`) });
  };

  return (
    <Modal title="Book a case" onClose={onClose}>
      <div className="stack s12">
        <label className="field"><span>Patient</span>
          <select className="in" value={patientId} onChange={(e) => setPatientId(e.target.value)}>{data.patients.map((p) => <option key={p.id} value={p.id}>{p.name}, {p.age}</option>)}</select>
        </label>
        <div className="grid g2">
          <label className="field"><span>Procedure</span>
            <select className="in" value={proc} onChange={(e) => setProc(e.target.value)}>{procs.map((p) => <option key={p}>{p}</option>)}</select>
          </label>
          <label className="field"><span>Surgeon</span>
            <select className="in" value={sid} onChange={(e) => setSurgeonId(e.target.value)}>{surgeons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          </label>
        </div>
        <div className="grid g2">
          <label className="field"><span>Side</span>
            <select className="in" value={side} onChange={(e) => setSide(e.target.value as SurgCase["side"])}><option>Right</option><option>Left</option></select>
          </label>
          <label className="field"><span>Operating day</span>
            <select className="in" value={dayI} onChange={(e) => setDayI(Number(e.target.value))}>{days.map((d, i) => <option key={i} value={i}>{date(d.toISOString(), { weekday: "short", month: "short", day: "numeric" })}</option>)}</select>
          </label>
        </div>
        <div className={`callout ${slot ? "" : "warn"}`}>
          {slot ? <><b>{time(slot.toISOString())} in {room}</b>, the first opening in this surgeon&apos;s block that fits a {card?.minutes}-minute case.</> : <>No opening that day. Try the next day.</>}
        </div>
        {card && <div className="tiny muted">Preference card attached: {card.supplies.length} supplies{card.implant ? `, ${card.implant.item.toLowerCase()}` : ""}, {card.anesthesia} anesthesia, op note template. Est. cost {money(caseCost(card).total)}.</div>}
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn ink" disabled={!slot} onClick={book}>Book case</button>
        </div>
      </div>
    </Modal>
  );
}

