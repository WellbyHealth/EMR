"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { SPECIALTIES } from "@/lib/specialties";
import { PracticeLogo } from "./PracticeLogo";
import { date, money, time } from "@/lib/format";
import posthog from "posthog-js";
import { startCheckout, stripeStatus, verifySession, type StripeStatus } from "@/lib/pay-client";
import { STEP_TITLE, back, book, callerName, checkCoverage, chooseProvider, chooseTime, companionPath, dueFor, eraFor, finishIntake, findCall, goTo, opened, payBalance, slotsFor, stepsFor, visitFor } from "@/lib/companion";
import type { CallLink, CallStep, PracticeData } from "@/lib/types";
import { ClinicianAvatar } from "./ui";

const initials = (n: string) => n.replace(/^Dr\. /, "").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
const drShort = (n: string) => (n.startsWith("Dr. ") ? `Dr. ${n.split(" ").slice(-1)[0]}` : n.split(" ")[0]);
const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * The page a caller opens from the text Anna sends mid-call. It follows the conversation: each screen is the step
 * Anna is talking through, and every tap updates the same record the staff app reads.
 * `embedded` renders inside the staff console's phone frame; `autoplay` plays the caller's taps for a demo.
 */
export function CallCompanion({ id, embedded = false, autoplay = false }: { id: string; embedded?: boolean; autoplay?: boolean }) {
  const { data, update, specialty } = useStore();
  const l = findCall(data, id);
  const [stripe, setStripe] = useState<StripeStatus | null>(null);
  const handled = useRef(false);

  // Opening the page tells Anna the caller is connected; a moment later she moves them to the first real screen.
  useEffect(() => { if (l?.step === "sent") update((d) => opened(d, id)); }, [l?.step, id, update]);
  useEffect(() => {
    if (l?.step !== "connected") return;
    const next = stepsFor(l.kind, data)[1];
    const t = window.setTimeout(() => update((d) => goTo(d, id, next)), reduced() ? 600 : 2600);
    return () => window.clearTimeout(t);
  }, [l?.step, l?.kind, id, update, data]);
  useEffect(() => { if (!embedded) stripeStatus().then(setStripe); }, [embedded]);

  // Back from Stripe Checkout (standalone page only): confirm the payment with Stripe, then book or pay once.
  useEffect(() => {
    if (embedded || handled.current || !l) return;
    const q = new URLSearchParams(window.location.search);
    const sid = q.get("paid");
    if (!sid) return;
    handled.current = true;
    verifySession(sid).then((v) => {
      window.history.replaceState(null, "", companionPath(id, specialty));
      if (!v.paid || !v.amount) return;
      posthog.capture("patient_payment_completed", { amount: v.amount, source: "call_companion" });
      update((d) => {
        const x = findCall(d, id);
        if (!x || x.paid) return;
        if (x.kind === "pay") payBalance(d, id, v.amount!, "Online (Stripe test)", sid);
        else book(d, id, { method: "Online (Stripe test)", ref: sid });
      });
    });
  }, [embedded, l, id, specialty, update]);

  if (!l) return <div className="cc cc-empty"><p>This link has expired. Call the practice and Anna will send a new one.</p></div>;
  const p = data.patients.find((x) => x.id === l.patientId);
  if (!p) return null;
  const steps: CallStep[] = stepsFor(l.kind, data).filter((s) => s !== "connected" && s !== "done");
  const idx = steps.indexOf(l.step);
  const live = !l.ended;

  return (
    <div className={`cc${embedded ? " cc-embed" : ""}`}>
      <header className="cc-top">
        <PracticeLogo name={data.practice} size={30} className="cc-mark" />
        <div className="cc-org"><b>{data.practice}</b><small>{l.kind === "pay" ? "Pay a balance" : l.kind === "intake" ? "Check in" : "Book a visit"}</small></div>
        <span className={`cc-live${live ? "" : " off"}`}>{live ? <><i aria-hidden />On a call with Anna</> : "Call ended"}</span>
      </header>
      {idx >= 0 && steps.length > 1 && (
        <div className="cc-prog" aria-label={`Step ${idx + 1} of ${steps.length}`}>
          <span>Step {idx + 1} of {steps.length}</span>
          <div className="cc-bars" aria-hidden>{steps.map((s, i) => <i key={s} className={i <= idx ? "on" : ""} />)}</div>
        </div>
      )}
      <main className="cc-body" key={l.step}>
        {(l.step === "sent" || l.step === "connected") && <Connected />}
        {l.step === "insurance" && <Insurance l={l} d={data} autoplay={autoplay} />}
        {l.step === "provider" && <Provider l={l} d={data} autoplay={autoplay} />}
        {l.step === "time" && <Time l={l} d={data} autoplay={autoplay} />}
        {l.step === "review" && <Review l={l} d={data} autoplay={autoplay} stripe={!embedded && stripe?.mode === "test"} />}
        {l.step === "pay" && <PayStep l={l} d={data} autoplay={autoplay} stripe={!embedded && stripe?.mode === "test"} />}
        {l.step === "intake" && <IntakeStep l={l} d={data} autoplay={autoplay} />}
        {l.step === "done" && <Done l={l} d={data} />}
      </main>
      <footer className="cc-foot">Secure link from {data.practice}, sent to {callerName(p).split(" ")[0]}&apos;s phone on this call.</footer>
    </div>
  );
}

/** Run the caller's tap after a beat, for the console's autoplay. */
function useAuto(on: boolean, run: () => void, ms = 3200) {
  const ref = useRef(run);
  ref.current = run;
  useEffect(() => {
    if (!on) return;
    const t = window.setTimeout(() => ref.current(), reduced() ? 900 : ms);
    return () => window.clearTimeout(t);
  }, [on, ms]);
}

/** Apple's own logo (brand/marks/brandfetch/apple/), resized only: white on the black button, black on the white one in dark mode. */
function AppleMark() {
  // eslint-disable-next-line @next/next/no-img-element
  return <picture className="cc-apple" aria-hidden><source srcSet="/partners/apple-black.svg" media="(prefers-color-scheme: dark)" /><img src="/partners/apple-white.svg" alt="" width={15} height={18} /></picture>;
}

function Connected() {
  return (
    <div className="cc-hello">
      <span className="cc-ring" aria-hidden><svg viewBox="0 0 24 24"><path d="M6.6 3.5h2.6l1.4 4-2 1.3a11 11 0 0 0 6.6 6.6l1.3-2 4 1.4v2.6A2.1 2.1 0 0 1 18.4 19.5 15 15 0 0 1 4.5 5.6 2.1 2.1 0 0 1 6.6 3.5z" /></svg></span>
      <h1>You&apos;re connected</h1>
      <p>As you talk, Anna shares details here for you to review.</p>
    </div>
  );
}

function Insurance({ l, d, autoplay }: { l: CallLink; d: PracticeData; autoplay: boolean }) {
  const { update } = useStore();
  const plans = SPECIALTIES[d.specialty].payers.filter((x, i, a) => a.indexOf(x) === i && !/self/i.test(x));
  const p = d.patients.find((x) => x.id === l.patientId)!;
  const [plan, setPlan] = useState(l.plan && plans.includes(l.plan) ? l.plan : plans[0]);
  const [member, setMember] = useState(autoplay ? "" : l.memberId ?? "");
  const [checking, setChecking] = useState(false);
  const ok = member.replace(/\s/g, "").length >= 6;
  function check() {
    if (!ok || checking) return;
    setChecking(true);
    window.setTimeout(() => update((dd) => checkCoverage(dd, l.id, plan, member.trim())), reduced() ? 300 : 1400);
  }
  // Autoplay types the member ID, then checks coverage.
  useEffect(() => {
    if (!autoplay || !l.memberId) return;
    const full = l.memberId;
    let i = 0;
    const t = window.setInterval(() => { i++; setMember(full.slice(0, i)); if (i >= full.length) window.clearInterval(t); }, reduced() ? 10 : 110);
    return () => window.clearInterval(t);
  }, [autoplay, l.memberId]);
  useAuto(autoplay && ok && member === l.memberId, check, 900);
  return (
    <div className="cc-stack">
      <div><h1>Your insurance</h1><p className="cc-sub">Anna checks your coverage before you choose who to see.</p></div>
      <div className="cc-card" aria-hidden>
        <div className="row sb"><b>{plan}</b><i className="cc-chip" /></div>
        <div className="cc-card-id"><small>Member ID</small><span>{member || "•••• ••••"}</span><small>{callerName(p)}</small></div>
      </div>
      <label className="cc-field"><span>Insurance plan</span>
        <select value={plan} onChange={(e) => setPlan(e.target.value)}>{plans.map((x) => <option key={x}>{x}</option>)}</select>
      </label>
      <label className="cc-field"><span>Member ID</span>
        <input inputMode="text" autoComplete="off" value={member} onChange={(e) => setMember(e.target.value.toUpperCase().slice(0, 16))} placeholder="From the front of your card" />
      </label>
      <button className="cc-btn" disabled={!ok || checking} onClick={check}>{checking ? <span className="cc-spin">Checking coverage</span> : "Check coverage"}</button>
    </div>
  );
}

function Provider({ l, d, autoplay }: { l: CallLink; d: PracticeData; autoplay: boolean }) {
  const { update } = useStore();
  const rows = useMemo(() => d.providers.map((x) => ({ x, s: slotsFor(d, l, x.id)[0] })).filter((r) => r.s).sort((a, b) => a.s!.start.localeCompare(b.s!.start)), [d, l]);
  const [pick, setPick] = useState<string | null>(null);
  const chosen = d.providers.find((x) => x.id === pick);
  useAuto(autoplay && !pick && rows.length > 0, () => setPick(rows[Math.min(1, rows.length - 1)].x.id), 2600);
  useAuto(autoplay && !!pick, () => update((dd) => chooseProvider(dd, l.id, pick!)), 1300);
  return (
    <div className="cc-stack">
      <div><h1>Choose who to see</h1>
        <div className="cc-tags">
          {l.coverage && <span className={l.coverage.inNetwork ? "ok" : "warn"}>{l.coverage.inNetwork ? `✓ In network · ${l.coverage.copay ? `${money(l.coverage.copay)} copay` : "no copay"}` : "Out of network"}</span>}
          {l.kind === "book" && <span>Taking new {d.kind === "vet" ? "clients" : "patients"}</span>}
        </div>
      </div>
      <div className="cc-list" role="radiogroup" aria-label="Clinician">
        {rows.map(({ x, s }, i) => (
          <button key={x.id} role="radio" aria-checked={pick === x.id} className={`cc-opt${pick === x.id ? " on" : ""}`} onClick={() => setPick(x.id)}>
            <ClinicianAvatar className="cc-av" name={x.name} color={x.color} />
            <span className="cc-opt-t"><b>{x.name}{i === 0 && <em className="cc-badge">Earliest</em>}</b><small>{x.role}</small><small>Next opening: {date(s!.start, { weekday: "short", month: "short", day: "numeric" })} · {time(s!.start)}</small></span>
            <span className="cc-radio" aria-hidden />
          </button>
        ))}
        {rows.length === 0 && <p className="cc-sub">No openings in the next two weeks. Anna will add you to the waitlist.</p>}
      </div>
      <button className="cc-btn" disabled={!chosen} onClick={() => update((dd) => chooseProvider(dd, l.id, pick!))}>{chosen ? `Choose ${drShort(chosen.name)}` : "Choose a clinician"}</button>
    </div>
  );
}

function Time({ l, d, autoplay }: { l: CallLink; d: PracticeData; autoplay: boolean }) {
  const { update } = useStore();
  const pr = d.providers.find((x) => x.id === l.providerId)!;
  const slots = useMemo(() => slotsFor(d, l, l.providerId), [d, l]);
  const days = useMemo(() => [...new Set(slots.map((s) => new Date(s.start).toDateString()))].slice(0, 5), [slots]);
  const [day, setDay] = useState(days[0]);
  const [pick, setPick] = useState<string | null>(null);
  const daySlots = slots.filter((s) => new Date(s.start).toDateString() === day);
  const groups = [["Morning", daySlots.filter((s) => new Date(s.start).getHours() < 12)], ["Afternoon", daySlots.filter((s) => new Date(s.start).getHours() >= 12)]] as const;
  const vt = visitFor(d, l);
  useAuto(autoplay && !pick && daySlots.length > 0, () => setPick(daySlots[daySlots.length > 2 ? 2 : 0].start), 3400);
  useAuto(autoplay && !!pick, () => update((dd) => chooseTime(dd, l.id, pick!)), 1300);
  return (
    <div className="cc-stack">
      <div><h1>Choose a time</h1>
        <div className="cc-who"><ClinicianAvatar className="cc-av" size="sm" name={pr.name} color={pr.color} /><span><b>{pr.name}</b><small>{vt.name} · {vt.minutes} min</small></span><button className="cc-link" onClick={() => update((dd) => back(dd, l.id))}>Change</button></div>
      </div>
      <div>
        <p className="cc-k">{day ? new Date(day).toLocaleDateString("en-US", { month: "long" }) : ""}</p>
        <div className="cc-days" role="radiogroup" aria-label="Day">
          {days.map((x) => (
            <button key={x} role="radio" aria-checked={x === day} className={x === day ? "on" : ""} onClick={() => { setDay(x); setPick(null); }}>
              <small>{new Date(x).toLocaleDateString("en-US", { weekday: "short" })}</small><b>{new Date(x).getDate()}</b>
            </button>
          ))}
        </div>
      </div>
      {groups.map(([g, xs]) => xs.length > 0 && (
        <div key={g}><p className="cc-k">{g}</p>
          <div className="cc-times">{xs.slice(0, 6).map((s) => <button key={s.id} aria-pressed={pick === s.start} className={pick === s.start ? "on" : ""} onClick={() => setPick(s.start)}>{time(s.start)}</button>)}</div>
        </div>
      ))}
      <button className="cc-btn" disabled={!pick} onClick={() => update((dd) => chooseTime(dd, l.id, pick!))}>{pick ? `Choose ${time(pick)}` : "Choose a time"}</button>
    </div>
  );
}

function Review({ l, d, autoplay, stripe }: { l: CallLink; d: PracticeData; autoplay: boolean; stripe: boolean }) {
  const { update, specialty } = useStore();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const pr = d.providers.find((x) => x.id === l.providerId)!;
  const p = d.patients.find((x) => x.id === l.patientId)!;
  const vt = visitFor(d, l);
  const due = dueFor(d, l);
  const ins = d.kind === "insurance";
  useAuto(autoplay, () => update((dd) => book(dd, l.id, null)), 4200);
  async function payAndBook() {
    if (!due) return;
    setErr("");
    if (stripe) {
      setBusy(true);
      const e = await startCheckout({ patientId: p.id, payer: callerName(p), practice: d.practice, description: ins ? "Copay" : vt.name, amount: due, returnPath: companionPath(l.id, specialty) });
      if (e) { setErr(e); setBusy(false); }
      return;
    }
    update((dd) => book(dd, l.id, { method: "Apple Pay (simulated)" }));
  }
  return (
    <div className="cc-stack">
      <div><h1>Review your visit</h1><p className="cc-sub">Anna holds this time while you look it over.</p></div>
      <div className="cc-sum">
        <div><small>Visit</small><b>{vt.name}{p.pet ? ` for ${p.name}` : ""}</b></div>
        <div><small>With</small><b>{pr.name}</b></div>
        <div><small>When</small><b>{date(l.start!, { weekday: "long", month: "long", day: "numeric" })} · {time(l.start!)}</b></div>
        <div><small>Where</small><b>{d.practice}</b></div>
        {ins && l.plan && <div><small>Insurance</small><b>{l.plan}{l.coverage?.inNetwork ? " · in network" : ""}</b></div>}
        <div className="cc-due"><small>{ins ? "Estimated copay" : "Visit price"}</small><b>{due ? money(due) : "$0"}</b></div>
      </div>
      <div className="cc-btns">
        <button className="cc-btn" onClick={() => update((dd) => book(dd, l.id, null))}>Book appointment</button>
        {due > 0 && <button className={`cc-btn ${stripe ? "alt" : "apple"}`} disabled={busy} onClick={payAndBook}>{busy ? <span className="cc-spin">Opening secure checkout</span> : stripe ? `Pay ${money(due)} now and book` : <><AppleMark />Pay {money(due)} and book</>}</button>}
        {err && <p className="cc-err">{err}</p>}
        <p className="cc-fine">{due > 0 ? `${ins ? "Pay the copay now or at check-in." : "Pay now or at your visit."} ${stripe ? "Checkout by Stripe in test mode." : "Simulated payment, no card is charged."}` : "Nothing to pay today."}</p>
      </div>
    </div>
  );
}

function PayStep({ l, d, autoplay, stripe }: { l: CallLink; d: PracticeData; autoplay: boolean; stripe: boolean }) {
  const { update, specialty } = useStore();
  const p = d.patients.find((x) => x.id === l.patientId)!;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const amt = p.balance;
  const last = d.appointments.filter((a) => a.patientId === p.id && a.status === "done").sort((a, b) => b.start.localeCompare(a.start))[0];
  const era = eraFor(d, p);
  useAuto(autoplay && amt > 0, () => update((dd) => payBalance(dd, l.id, amt, "Apple Pay (simulated)")), 4200);
  async function stripePay() {
    setErr(""); setBusy(true);
    const e = await startCheckout({ patientId: p.id, payer: callerName(p), practice: d.practice, description: "Balance payment", amount: amt, returnPath: companionPath(l.id, specialty) });
    if (e) { setErr(e); setBusy(false); }
  }
  return (
    <div className="cc-stack">
      <div><h1>Pay your balance</h1><p className="cc-sub">{callerName(p)}</p></div>
      <div className="cc-sum">
        <div className="cc-due big"><small>Balance due</small><b>{money(amt, true)}</b></div>
        {last && <div><small>For</small><b>{last.type} · {date(last.start, { month: "short", day: "numeric" })}</b></div>}
        {era && <>
          <div><small>Billed</small><b>{money(era.billed, true)}</b></div>
          <div><small>Plan discount</small><b>−{money(era.adjusted, true)}</b></div>
          <div><small>{era.claim.payer} paid</small><b>−{money(era.paid, true)}</b></div>
          <div><small>Your share</small><b>{money(era.share, true)}</b></div>
        </>}
      </div>
      <div className="cc-btns">
        <button className="cc-btn apple" disabled={!amt} onClick={() => update((dd) => payBalance(dd, l.id, amt, "Apple Pay (simulated)"))}><AppleMark />Pay</button>
        {stripe && <button className="cc-btn alt" disabled={busy || !amt} onClick={stripePay}>{busy ? <span className="cc-spin">Opening secure checkout</span> : "Pay with card"}</button>}
        {err && <p className="cc-err">{err}</p>}
        <p className="cc-fine">{stripe ? "Card payments by Stripe in test mode." : "Simulated payment, no card is charged."}</p>
      </div>
    </div>
  );
}

function IntakeStep({ l, d, autoplay }: { l: CallLink; d: PracticeData; autoplay: boolean }) {
  const { update } = useStore();
  const p = d.patients.find((x) => x.id === l.patientId)!;
  const a = d.appointments.find((x) => x.id === l.forAppt);
  const [reason, setReason] = useState("");
  const [meds, setMeds] = useState(true);
  const [consent, setConsent] = useState(false);
  useEffect(() => {
    if (!autoplay) return;
    const full = "Follow-up on blood pressure, and a refill question.";
    let i = 0;
    const t = window.setInterval(() => { i += 2; setReason(full.slice(0, i)); if (i >= full.length) { window.clearInterval(t); setConsent(true); } }, reduced() ? 5 : 60);
    return () => window.clearInterval(t);
  }, [autoplay]);
  useAuto(autoplay && consent, () => update((dd) => finishIntake(dd, l.id, reason, meds)), 1500);
  return (
    <div className="cc-stack">
      <div><h1>Check in</h1>{a && <p className="cc-sub">{a.type} · {date(a.start, { weekday: "long", month: "short", day: "numeric" })} at {time(a.start)}</p>}</div>
      <label className="cc-field"><span>What would you like to talk about?</span><textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Symptoms, questions, refills" /></label>
      {p.meds.length > 0 && <label className="cc-check"><input type="checkbox" checked={meds} onChange={(e) => setMeds(e.target.checked)} /><span>{p.pet ? `${p.name} is still taking` : "I'm still taking"}: {p.meds.slice(0, 3).join(", ")}</span></label>}
      <label className="cc-check"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /><span>I agree to the consent to treat, privacy notice and financial policy.</span></label>
      <button className="cc-btn" disabled={!consent} onClick={() => update((dd) => finishIntake(dd, l.id, reason.trim(), meds))}>Submit check-in</button>
    </div>
  );
}

function Done({ l, d }: { l: CallLink; d: PracticeData }) {
  const p = d.patients.find((x) => x.id === l.patientId)!;
  const first = callerName(p).split(" ")[0];
  const pr = d.providers.find((x) => x.id === l.providerId);
  const vt = visitFor(d, l);
  const code = `${initials(d.practice)}-${l.id.slice(-6).toUpperCase()}`;
  const ics = l.start ? `data:text/calendar;charset=utf-8,${encodeURIComponent(["BEGIN:VCALENDAR", "VERSION:2.0", "BEGIN:VEVENT", `DTSTART:${l.start.replace(/[-:]/g, "").replace(/\.\d+/, "")}`, `DTEND:${new Date(new Date(l.start).getTime() + vt.minutes * 60000).toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "")}`, `SUMMARY:${vt.name} with ${pr?.name ?? ""}`, `LOCATION:${d.practice}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n"))}` : "";
  return (
    <div className="cc-stack">
      <div className="cc-ok">
        <span className="cc-tick" aria-hidden><svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9" /></svg></span>
        <h1>{l.kind === "pay" ? "Payment received" : l.kind === "intake" ? `You're checked in, ${first}` : `You're booked, ${first}`}</h1>
        <small>Confirmation {code}</small>
        {l.kind === "book" && l.start && (
          <div className="cc-ok-card">
            <b>{date(l.start, { weekday: "long", month: "short", day: "numeric" })}</b>
            <span>{time(l.start)} · {vt.name}</span>
            <span className="cc-ok-who">{pr ? <ClinicianAvatar className="cc-av" size="sm" name={pr.name} color={pr.color} /> : null}{pr?.name}<br />{d.practice}</span>
          </div>
        )}
        {l.paid && <p>{money(l.paid.amount, true)} paid · receipt texted</p>}
      </div>
      {l.kind === "book" && ics && <a className="cc-btn alt" href={ics} download="visit.ics">Add to Calendar</a>}
      <p className="cc-fine">{l.kind === "book" ? `${d.kind === "insurance" ? "Bring your insurance card. " : ""}We texted these details to ${p.phone}.` : `Details texted to ${p.phone}.`}</p>
    </div>
  );
}

export { STEP_TITLE };
