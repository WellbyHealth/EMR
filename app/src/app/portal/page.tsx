"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useDialog } from "@/lib/useDialog";
import { recordPayment } from "@/lib/ledger";
import { SPECIALTIES } from "@/lib/specialties";
import { ago, date, money, time, uid } from "@/lib/format";
import { openSlots } from "@/lib/slots";
import { startCheckout, stripeStatus, verifySession, type StripeStatus } from "@/lib/pay-client";
import posthog from "posthog-js";
import type { Appointment, Patient } from "@/lib/types";
import { Icon } from "@/components/Icon";
import { Wordmark } from "@/components/Brand";
import { Avatar, ClinicianAvatar } from "@/components/ui";
import { PortalCare } from "@/components/PortalCare";

type Tab = "home" | "book" | "messages" | "pay";

export default function Portal() {
  const { data, specialty, update, toast } = useStore();
  const cfg = SPECIALTIES[specialty];
  const isVet = data.kind === "vet";
  const now = Date.now();
  const [pid, setPid] = useState<string>("");
  const [tab, setTab] = useState<Tab>("home");
  const [intakeFor, setIntakeFor] = useState<string | null>(null);
  // Opened from a texted link: show what the patient would see, without the staff preview controls.
  const [viaLink, setViaLink] = useState(false);
  const [stripe, setStripe] = useState<StripeStatus | null>(null);
  const handled = useRef(false);

  const upcomingFor = (id: string) => data.appointments.filter((a) => a.patientId === id && new Date(a.start).getTime() > now && a.status === "scheduled").sort((a, b) => a.start.localeCompare(b.start));

  // Pick the signed-in patient: ?p=, else someone with an upcoming visit and a balance, so every feature has something to show.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const fromUrl = q.get("p");
    const fallback = data.patients.find((p) => upcomingFor(p.id)[0]?.video && data.carePlans?.some((c) => c.patientId === p.id && c.shared)) ?? data.patients.find((p) => p.balance > 0 && upcomingFor(p.id).length) ?? data.patients.find((p) => upcomingFor(p.id).length) ?? data.patients[0];
    setViaLink(q.get("via") === "link");
    const intakeAppt = data.appointments.find((a) => a.id === q.get("intake") && a.status === "scheduled");
    setPid(intakeAppt ? intakeAppt.patientId : fromUrl && data.patients.some((p) => p.id === fromUrl) ? fromUrl : fallback.id);
    if (intakeAppt && !intakeAppt.intake) setIntakeFor(intakeAppt.id);
    const t = q.get("tab") as Tab | null;
    if (t && ["home", "book", "messages", "pay"].includes(t)) setTab(t);
    stripeStatus().then(setStripe);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specialty]);

  // Returning from Stripe Checkout: confirm with Stripe, then record the payment once.
  useEffect(() => {
    if (handled.current) return;
    const q = new URLSearchParams(window.location.search);
    const sid = q.get("paid");
    if (q.get("canceled")) { handled.current = true; toast("Payment canceled. Nothing was charged."); setTab("pay"); }
    if (!sid) return;
    handled.current = true;
    verifySession(sid).then((v) => {
      if (!v.paid || !v.patientId || !v.amount) { toast("We couldn't confirm that payment."); return; }
      if (!data.patients.some((x) => x.id === v.patientId)) { toast("Stripe confirmed the payment, but that patient isn't in this practice's sample data."); return; }
      update((d) => {
        if (d.payments.some((x) => x.ref === sid)) return;
        const p = d.patients.find((x) => x.id === v.patientId);
        if (!p) return;
        recordPayment(d, { patientId: p.id, amount: v.amount!, method: "Online (Stripe test)", kind: "Balance", ref: sid });
        d.activity.unshift({ at: new Date().toISOString(), text: `${p.pet?.owner ?? p.name} paid ${money(v.amount!, true)} online (Stripe test mode)`, module: "Payments" });
      });
      posthog.capture("patient_payment_completed", { amount: v.amount, source: "portal" });
      setTab("pay");
      toast(`Payment of ${money(v.amount, true)} confirmed by Stripe (test mode)`);
      window.history.replaceState(null, "", `/portal?p=${v.patientId}&tab=pay${q.get("via") ? "&via=link" : ""}`);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast, update]);

  useEffect(() => { if (tab === "messages") return; window.scrollTo(0, 0); document.querySelector(".ph-body")?.scrollTo(0, 0); }, [tab, pid]);

  const p = data.patients.find((x) => x.id === pid);
  if (!p) return <div className="boot"><span role="img" aria-label="Arrow"><Wordmark height={28} /></span></div>;
  const who = isVet ? p.pet!.owner : p.name;
  const first = who.split(" ")[0];
  const upcoming = upcomingFor(p.id);
  const thread = data.threads.find((t) => t.patientId === p.id);
  const unreadReplies = thread ? thread.messages.filter((m) => m.dir === "out").length : 0;

  const switchTo = (id: string) => { setPid(id); setTab("home"); window.history.replaceState(null, "", `/portal?p=${id}`); };

  return (
    <div className="portal">
      <div className="pv-bar">
        <span><b>Patient link preview</b></span>
        {!viaLink && (
          <>
            <select value={p.id} onChange={(e) => switchTo(e.target.value)} aria-label="View as">
              {data.patients.map((x) => <option key={x.id} value={x.id}>{x.pet ? `${x.pet.owner} (${x.name})` : x.name}</option>)}
            </select>
            <Link href="/" className="pv-back">Staff app →</Link>
          </>
        )}
      </div>

      <div className="phone">
        <header className="ph-head">
          <div>
            <div className="tiny muted">{data.practice}</div>
            <h1>{tab === "home" ? `Hi, ${first}` : tab === "book" ? "Book a visit" : tab === "messages" ? "Messages" : "Payments"}</h1>
          </div>
          <span aria-hidden><Avatar name={p.name} patient={p} /></span>
        </header>

        <main className="ph-body">
          {tab === "home" && (
            <div className="stack s16">
              {upcoming[0] ? (
                <div className="pcard dark">
                  <div className="tiny" style={{ opacity: .7 }}>Next visit{isVet ? ` for ${p.name}` : ""}</div>
                  <div className="pbig">{date(upcoming[0].start, { weekday: "long", month: "short", day: "numeric" })}, {time(upcoming[0].start)}</div>
                  <div className="small" style={{ opacity: .8 }}>{upcoming[0].video ? "Video visit · " : ""}{upcoming[0].type} with {data.providers.find((x) => x.id === upcoming[0].providerId)?.name}</div>
                  <div className="row wrap" style={{ marginTop: 12 }}>
                    {upcoming[0].video && <Link className="btn cta sm" href={`/video/${upcoming[0].id}?as=patient`}><Icon name="video" size={14} /> Join video visit</Link>}
                    {upcoming[0].intake ? <span className="pill ok">Intake done ✓</span> : <button className="btn cta sm" onClick={() => setIntakeFor(upcoming[0].id)}>Complete intake</button>}
                    <button className="btn sm" onClick={() => cancel(upcoming[0])}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div className="pcard"><div className="wel-art" aria-hidden="true" style={{ margin: "-4px -4px 12px" }}><img src="/welcome/portal.webp" alt="" style={{ aspectRatio: "16 / 9", objectPosition: "right center" }} /></div><div className="b">No upcoming visits</div><div className="small muted">Pick a time that suits you. Reminders come by text.</div><button className="btn cta sm" style={{ marginTop: 10 }} onClick={() => setTab("book")}>Book a visit</button></div>
              )}
              {p.balance > 0 && (
                <button className="pcard row sb" onClick={() => setTab("pay")} style={{ textAlign: "left" }}>
                  <div><div className="tiny muted">Balance due</div><div className="pbig">{money(p.balance, true)}</div></div>
                  <span className="btn ink sm">Pay now</span>
                </button>
              )}
              <div className="pgrid">
                <button className="pcard tile" onClick={() => setTab("book")}><Icon name="schedule" /><span>Book</span></button>
                <button className="pcard tile" onClick={() => setTab("messages")}><Icon name="inbox" /><span>Message us</span></button>
                <button className="pcard tile" onClick={() => setTab("pay")}><Icon name="rcm" /><span>Pay</span></button>
                {upcoming[0] && !upcoming[0].intake ? <button className="pcard tile" onClick={() => setIntakeFor(upcoming[0].id)}><Icon name="check" /><span>Intake</span></button> : <a className="pcard tile" href="#records"><Icon name="patients" /><span>Records</span></a>}
              </div>
              <PortalCare patient={p} />
              <div className="pcard" id="records">
                <div className="b" style={{ marginBottom: 6 }}>Your visit notes</div>
                {/* Open notes: every signed note the clinician wrote, as written, except private psychotherapy notes. */}
                {p.notes.filter((n) => n.signed && !n.private).slice(0, 3).map((n, i) => (
                  <details key={n.id} className="pnote" open={i === 0}>
                    <summary><span className="small b">{n.visitType}</span> <span className="tiny muted">{date(n.date, { month: "short", day: "numeric", year: "numeric" })} · {data.providers.find((x) => x.id === n.providerId)?.name}</span></summary>
                    {n.sections.filter((x) => x.title !== "Orders").map((x) => <p key={x.title} className="small" style={{ marginTop: 6 }}><b>{x.title}.</b> {x.body}</p>)}
                    {(n.addenda ?? []).map((a, k) => <p key={k} className="small" style={{ marginTop: 6 }}><b>Added {date(a.at, { month: "short", day: "numeric" })}.</b> {a.text}</p>)}
                  </details>
                ))}
                {!p.notes.some((n) => n.signed && !n.private) && <p className="small muted">Your visit notes show up here as soon as your {isVet ? "vet" : "clinician"} signs them.</p>}
                {p.meds.length > 0 && <><div className="hr" /><div className="tiny muted">Medications</div><div className="small">{p.meds.join(", ")}</div></>}
                {p.membership && <><div className="hr" /><div className="tiny muted">Membership</div><div className="small">{p.membership}</div></>}
              </div>
            </div>
          )}
          {tab === "book" && <Book patient={p} onDone={() => setTab("home")} />}
          {tab === "messages" && <Messages patient={p} />}
          {tab === "pay" && <Pay patient={p} stripe={stripe} />}
        </main>

        {viaLink ? (
          <p className="ph-sec"><Icon name="shield" size={13} /> Secure link from {data.practice} · nothing to download</p>
        ) : (
          <nav className="ph-tabs">
            {([["home", "today", "Home"], ["book", "schedule", "Book"], ["messages", "inbox", "Messages"], ["pay", "rcm", "Pay"]] as [Tab, string, string][]).map(([k, ic, l]) => (
              <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
                <span className="ti"><Icon name={ic} />{k === "messages" && unreadReplies > 0 && tab !== "messages" && <span className="badge dot" />}</span>{l}
              </button>
            ))}
          </nav>
        )}
        {intakeFor && <Intake appt={data.appointments.find((a) => a.id === intakeFor)!} patient={p} onClose={() => setIntakeFor(null)} />}
      </div>
      <p className="pv-note tiny muted">This is what {isVet ? "pet owners" : `${cfg.patientWord}s`} see on their phone. Everything they do here lands in the staff app: bookings on the calendar, intake on the visit, messages in the inbox, payments in billing.</p>
    </div>
  );

  function cancel(a: Appointment) {
    update((d) => {
      const x = d.appointments.find((y) => y.id === a.id)!;
      x.status = "cancelled";
      d.activity.unshift({ at: new Date().toISOString(), text: `${who} canceled ${a.type} on ${date(a.start)} from a patient link; slot reopened for the waitlist`, module: "Schedule" });
    });
    toast("Visit canceled. The office has been notified.");
  }
}

function Book({ patient, onDone }: { patient: Patient; onDone: () => void }) {
  const { data, update, toast } = useStore();
  const [type, setType] = useState(data.visitTypes[0].name);
  const [prov, setProv] = useState<string>("any");
  const [day, setDay] = useState<string | null>(null);
  const [slotId, setSlotId] = useState<string | null>(null);
  const vt = data.visitTypes.find((v) => v.name === type)!;
  const slots = useMemo(() => openSlots(data, new Date(), 14, vt.minutes, prov === "any" ? undefined : prov), [data, vt.minutes, prov]);
  const days = useMemo(() => {
    const m = new Map<string, number>();
    slots.forEach((s) => { const k = new Date(s.start).toDateString(); m.set(k, (m.get(k) ?? 0) + 1); });
    return [...m.entries()].slice(0, 10);
  }, [slots]);
  const activeDay = day && days.some(([d]) => d === day) ? day : days[0]?.[0] ?? null;
  const daySlots = slots.filter((s) => new Date(s.start).toDateString() === activeDay);
  const slot = slots.find((s) => s.id === slotId);
  const nextFor = (pid: string) => openSlots(data, new Date(), 14, vt.minutes, pid)[0];

  function confirm() {
    if (!slot) return;
    update((d) => {
      d.appointments.push({ id: uid("ap"), patientId: patient.id, providerId: slot.providerId, start: slot.start, minutes: vt.minutes, type: vt.name, status: "scheduled", source: "Patient portal", room: "Room 1" });
      d.activity.unshift({ at: new Date().toISOString(), text: `${patient.pet?.owner ?? patient.name} booked ${vt.name} for ${slot.label} from a patient link`, module: "Schedule" });
    });
    toast("Booked. You'll get a confirmation text.");
    onDone();
  }

  return (
    <div className="stack s16">
      <label className="field">
        <span>What do you need?</span>
        <select className="in" value={type} onChange={(e) => { setType(e.target.value); setSlotId(null); }}>
          {data.visitTypes.map((v) => <option key={v.name} value={v.name}>{v.name} · {v.minutes} min{data.kind !== "insurance" ? ` · ${money(v.price)}` : ""}</option>)}
        </select>
      </label>
      <div>
        <div className="small b" style={{ marginBottom: 6 }}>Who would you like to see?</div>
        <div className="prov-pick" role="radiogroup" aria-label="Provider">
          <button role="radio" aria-checked={prov === "any"} className={prov === "any" ? "on" : ""} onClick={() => { setProv("any"); setSlotId(null); }}>
            <span className="pp-av any">Any</span><span><span className="b small d-block">First available</span><span className="tiny muted">{slots[0] ? `${date(slots[0].start, { weekday: "short" })} ${time(slots[0].start)}` : "No openings"}</span></span>
          </button>
          {data.providers.map((x) => { const n = nextFor(x.id); return (
            <button key={x.id} role="radio" aria-checked={prov === x.id} className={prov === x.id ? "on" : ""} onClick={() => { setProv(x.id); setSlotId(null); }}>
              <ClinicianAvatar className="pp-av" name={x.name} color={x.color} />
              <span><span className="b small d-block">{x.name}</span><span className="tiny muted d-block">{x.role}</span><span className="tiny muted">{n ? `Next: ${date(n.start, { weekday: "short" })} ${time(n.start)}` : "No openings"}</span></span>
            </button>
          ); })}
        </div>
      </div>
      {days.length === 0 ? <div className="empty">No openings in the next two weeks. Message us and we&apos;ll find a time.</div> : (
        <>
          <div className="day-chips" role="radiogroup" aria-label="Day">
            {days.map(([d, n]) => (
              <button key={d} role="radio" aria-checked={d === activeDay} className={d === activeDay ? "on" : ""} onClick={() => { setDay(d); setSlotId(null); }}>
                <span className="tiny">{new Date(d).toLocaleDateString("en-US", { weekday: "short" })}</span><span className="b">{new Date(d).getDate()}</span><span className="tiny muted">{n} open</span>
              </button>
            ))}
          </div>
          <div className="slots">
            {daySlots.slice(0, 16).map((s) => (
              <button key={s.id} className={s.id === slotId ? "on" : ""} onClick={() => setSlotId(s.id)} aria-pressed={s.id === slotId}>
                {time(s.start)}{prov === "any" && <small>{data.providers.find((x) => x.id === s.providerId)?.name.replace("Dr. ", "Dr ")}</small>}
              </button>
            ))}
          </div>
        </>
      )}
      <div className="ph-sticky">
        <button className="btn cta" style={{ width: "100%" }} disabled={!slot} onClick={confirm}>{slot ? `Book ${time(slot.start)}, ${date(slot.start, { weekday: "short", month: "short", day: "numeric" })}` : "Pick a time"}</button>
      </div>
    </div>
  );
}

function Messages({ patient }: { patient: Patient }) {
  const { data, update } = useStore();
  const [body, setBody] = useState("");
  const thread = data.threads.find((t) => t.patientId === patient.id);
  const who = patient.pet?.owner ?? patient.name;
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [thread?.messages.length]);

  function send() {
    const text = body.trim();
    if (!text) return;
    update((d) => {
      let t = d.threads.find((x) => x.patientId === patient.id);
      if (!t) { t = { id: uid("th"), patientId: patient.id, subject: text.slice(0, 40), messages: [], unread: true, status: "open", assignee: "Front desk", priority: "normal" }; d.threads.unshift(t); }
      t.messages.push({ id: uid("m"), dir: "in", channel: "portal", author: who, body: text, at: new Date().toISOString() });
      t.unread = true;
      t.status = "open";
    });
    setBody("");
  }

  const msgs = (thread?.messages ?? []).filter((m) => m.dir !== "internal");
  return (
    <div className="stack">
      <p className="tiny muted">Messages go to the care team at {data.practice}. For emergencies, call 911.</p>
      <div className="chat">
        {msgs.length === 0 && <div className="empty">No messages yet. Ask us anything.</div>}
        {msgs.map((m) => (
          <div key={m.id} className={`bubble ${m.dir === "in" ? "me" : ""}`}>
            <div className="tiny" style={{ opacity: .65, marginBottom: 2 }}>{m.dir === "in" ? "You" : data.practice} · {ago(m.at)}</div>
            {m.body}
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <div className="ph-sticky row">
        <input className="in" placeholder="Write a message" value={body} onChange={(e) => setBody(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} />
        <button className="btn ink" onClick={send} disabled={!body.trim()} aria-label="Send"><Icon name="send" /></button>
      </div>
    </div>
  );
}

function Pay({ patient, stripe }: { patient: Patient; stripe: StripeStatus | null }) {
  const { data, update, toast } = useStore();
  const [amount, setAmount] = useState(patient.balance ? patient.balance.toFixed(2) : "");
  const [busy, setBusy] = useState(false);
  const [card, setCard] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { setAmount(patient.balance ? patient.balance.toFixed(2) : ""); setCard(false); setErr(""); }, [patient.id, patient.balance]);
  const amt = Number(amount);
  const valid = Number.isFinite(amt) && amt >= 0.5 && amt <= 10000;
  const history = data.payments.filter((x) => x.patientId === patient.id && x.method !== "Insurance (ERA)").slice(0, 8);

  async function pay() {
    if (!valid) return;
    setErr("");
    if (stripe?.mode === "test") {
      setBusy(true);
      const e = await startCheckout({ patientId: patient.id, payer: patient.pet?.owner ?? patient.name, practice: data.practice, description: "Balance payment", amount: amt, returnPath: `/portal?p=${patient.id}${window.location.search.includes("via=link") ? "&via=link" : ""}` });
      if (e) { setErr(e); setBusy(false); }
      return;
    }
    setCard(true);
  }

  function simulate() {
    update((d) => {
      const p = d.patients.find((x) => x.id === patient.id)!;
      recordPayment(d, { patientId: p.id, amount: amt, method: "Online (simulated)", kind: "Balance" });
      d.activity.unshift({ at: new Date().toISOString(), text: `${p.pet?.owner ?? p.name} paid ${money(amt, true)} from a patient link (simulated checkout)`, module: "Payments" });
    });
    setCard(false);
    toast(`Paid ${money(amt, true)} (simulated, no card charged)`);
  }

  return (
    <div className="stack s16">
      <div className="pcard">
        <div className="tiny muted">Balance due</div>
        <div className="pbig">{money(patient.balance, true)}</div>
        <div className="field" style={{ marginTop: 12 }}>
          <span>Amount</span>
          <input className="in" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.00" />
        </div>
        <button className="btn cta" style={{ width: "100%", marginTop: 12 }} disabled={!valid || busy} onClick={pay}>{busy ? <span className="dots">Opening secure checkout</span> : `Pay ${valid ? money(amt, true) : ""}`}</button>
        {err && <p className="small down" style={{ marginTop: 8 }}>{err}</p>}
        {/* Each card network's own logo from Brandfetch (brand/marks/brandfetch/), resized only, in one white chip */}
        <div className="card-marks"><span className="card-chip" role="img" aria-label="American Express, Mastercard, Visa and Discover accepted">
          <img src="/cards/amex.svg" alt="" width={26} height={26} />
          <img src="/cards/mastercard.svg" alt="" width={33} height={20} />
          <img src="/cards/visa.svg" alt="" width={45} height={15} />
          <img src="/cards/discover.svg" alt="" width={72} height={12} />
        </span></div>
        <p className="tiny muted" style={{ marginTop: 8 }}>
          {stripe?.mode === "test" ? "Secure checkout by Stripe, in test mode. Use card 4242 4242 4242 4242 with any future date and CVC. No real money moves." : "Simulated checkout. No card is charged in this preview."}
        </p>
      </div>
      {card && (
        <div className="pcard">
          <div className="b" style={{ marginBottom: 10 }}>Card details (simulated)</div>
          <div className="stack">
            <input className="in" defaultValue="4242 4242 4242 4242" aria-label="Card number" />
            <div className="row"><input className="in" defaultValue="12 / 30" aria-label="Expiry" /><input className="in" defaultValue="123" aria-label="CVC" /></div>
            <button className="btn ink" onClick={simulate}>Pay {money(amt, true)}</button>
          </div>
        </div>
      )}
      <div className="pcard">
        <div className="b" style={{ marginBottom: 6 }}>Payment history</div>
        {history.length === 0 && <p className="small muted">No payments yet.</p>}
        <div className="list small">
          {history.map((x) => <div key={x.id} className="row sb"><span>{date(x.at)} · {x.kind}<br /><span className="tiny muted">{x.method}</span></span><span className="b">{money(x.amount, true)}</span></div>)}
        </div>
      </div>
    </div>
  );
}

function Intake({ appt, patient, onClose }: { appt: Appointment; patient: Patient; onClose: () => void }) {
  const dialogRef = useDialog<HTMLDivElement>(onClose);
  const { update, toast } = useStore();
  const [reason, setReason] = useState("");
  const [meds, setMeds] = useState(true);
  const [consent, setConsent] = useState(false);
  const [cardName, setCardName] = useState("");
  const isVet = !!patient.pet;

  function save() {
    update((d) => {
      const a = d.appointments.find((x) => x.id === appt.id)!;
      a.intake = { at: new Date().toISOString(), reason: reason.trim(), medsConfirmed: meds, consent, insuranceCard: !!cardName };
      d.activity.unshift({ at: new Date().toISOString(), text: `${patient.pet?.owner ?? patient.name} completed intake for ${appt.type} on ${date(appt.start)}`, module: "Schedule" });
    });
    toast("Intake sent to the office. See you soon!");
    onClose();
  }

  return (
    <div className="sheet-wrap">
      <div className="scrim" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="intake-h" ref={dialogRef} tabIndex={-1}>
        <div className="row sb"><h2 id="intake-h">Before your visit</h2><button className="btn ghost sm" onClick={onClose} aria-label="Close">✕</button></div>
        <p className="small muted" style={{ margin: "4px 0 14px" }}>{appt.type} · {date(appt.start, { weekday: "short", month: "short", day: "numeric" })} at {time(appt.start)}</p>
        <div className="stack s16">
          <label className="field"><span>What would you like to talk about{isVet ? ` for ${patient.name}` : ""}?</span><textarea className="in" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={isVet ? "Symptoms, behavior changes, questions…" : "Symptoms, questions, refills…"} /></label>
          {patient.meds.length > 0 && (
            <label className="row top small"><input type="checkbox" checked={meds} onChange={(e) => setMeds(e.target.checked)} /><span>{isVet ? `${patient.name} is still taking` : "I'm still taking"}: {patient.meds.join(", ")}</span></label>
          )}
          {!isVet && patient.payer && !/self|cash/i.test(patient.payer) && (
            <label className="field"><span>Photo of insurance card ({patient.payer})</span><input className="in" type="file" accept="image/*" capture="environment" onChange={(e) => setCardName(e.target.files?.[0]?.name ?? "")} /><span className="tiny muted">Preview only: the photo stays on your device.</span></label>
          )}
          <label className="row top small"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /><span>I agree to the practice&apos;s consent to treat, privacy notice and financial policy.</span></label>
          <button className="btn cta" disabled={!consent} onClick={save}>Submit intake</button>
        </div>
      </div>
    </div>
  );
}
