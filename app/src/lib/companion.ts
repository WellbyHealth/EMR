// In-call links: Anna, the voice agent, texts the caller a secure link during the call. The page on the caller's
// phone follows the conversation one step at a time (insurance, clinician, time, review, booked; or a balance to
// pay; or check-in), and Anna talks the caller through each screen. What the caller does lands on the same record:
// the visit on the calendar tagged voice agent, the copay in Billing, the call summary in the Inbox.
import { recordPayment } from "./ledger";
import { openSlots, type Slot } from "./slots";
import { date, money, time, uid } from "./format";
import { NAMES, SPECIALTIES } from "./specialties";
import { encodeRef } from "./links";
import type { CallLink, CallLinkKind, CallStep, Patient, PracticeData, SpecialtyId } from "./types";

export const ANNA = "Anna";

/** The screens a link walks through, in order. Cash and vet practices skip the insurance step. */
export function stepsFor(kind: CallLinkKind, d: PracticeData): CallStep[] {
  if (kind === "pay") return ["connected", "pay", "done"];
  if (kind === "intake") return ["connected", "intake", "done"];
  return d.kind === "insurance" ? ["connected", "insurance", "provider", "time", "review", "done"] : ["connected", "provider", "time", "review", "done"];
}

export const STEP_TITLE: Record<CallStep, string> = {
  sent: "Link sent", connected: "You're connected", insurance: "Your insurance", provider: "Choose who to see", time: "Choose a time",
  review: "Review your visit", pay: "Pay your balance", intake: "Check in", done: "All set",
};

/** Estimated copay for the visit, from the plan. Sample rule: primary care $25, specialists $40, Medicare $0. */
export function copayFor(d: PracticeData, plan: string) {
  if (/medicare/i.test(plan)) return 0;
  if (/self|cash/i.test(plan)) return 0;
  return d.specialty === "primary-care" ? 25 : 40;
}

export function visitFor(d: PracticeData, l: CallLink) {
  return d.visitTypes.find((v) => v.name === l.visitType) ?? d.visitTypes[0];
}

/** What the caller owes for the visit being booked: the copay, or the visit price at a cash practice. */
export function dueFor(d: PracticeData, l: CallLink) {
  if (d.kind === "insurance") return l.coverage?.copay ?? 0;
  return visitFor(d, l).price;
}

export function companionPath(id: string, s: SpecialtyId) {
  return `/c/${encodeRef(id, s)}`;
}

const prov = (d: PracticeData, id?: string) => d.providers.find((p) => p.id === id);
const shortDr = (name: string) => (name.startsWith("Dr. ") ? `Dr. ${name.split(" ").slice(-1)[0]}` : name.split(" ")[0]);

/** The caller's name as Anna says it: the owner at a vet practice. */
export function callerName(p: Patient) {
  return p.pet ? p.pet.owner : p.name;
}

/** Open times for this link's visit, soonest first, two weeks out. */
export function slotsFor(d: PracticeData, l: CallLink, providerId?: string): Slot[] {
  return openSlots(d, new Date(), 14, visitFor(d, l).minutes, providerId);
}

/** Anna's line as each screen opens. Scripted from the live record, so names, times and amounts are real. */
export function annaLine(d: PracticeData, l: CallLink, step: CallStep): string {
  const p = d.patients.find((x) => x.id === l.patientId)!;
  const first = callerName(p).split(" ")[0];
  const vt = visitFor(d, l);
  switch (step) {
    case "sent":
      if (l.kind === "pay") return eraFor(d, p) ? "Let me pull up what your insurance sent us for that visit. I just texted you a secure link, so you can see it on screen too." : "I can help with that. I just texted you a secure link to pay. It should pop up in a second.";
      if (l.kind === "intake") return "Let's get you checked in. I just texted you a link so you can do it on screen while we talk.";
      return "I can set that up. I just texted you a secure link so you can follow along while we talk.";
    case "connected":
      if (l.kind === "pay") return "You're connected. You'll see your balance and what it's for.";
      if (l.kind === "intake") return "You're connected. Tell us what you'd like to cover, and confirm your medications.";
      return d.kind === "insurance"
        ? "Alright, you're connected. Go ahead and fill in your insurance on screen, and I'll check your coverage as soon as it's in."
        : `Alright, you're connected. I'll pull up who has openings for ${p.pet ? `${p.name}'s` : "a"} ${vt.name.toLowerCase()}.`;
    case "provider": {
      const firsts = d.providers.map((x) => ({ x, s: slotsFor(d, l, x.id)[0] })).filter((y) => y.s).sort((a, b) => a.s!.start.localeCompare(b.s!.start));
      const lead = firsts[0];
      const cov = l.coverage
        ? l.coverage.inNetwork
          ? `Good news. You're in network, and ${/^[aeiou]/i.test(vt.name) ? "an" : "a"} ${visitWord(vt.name)} is ${l.coverage.copay ? `a ${money(l.coverage.copay)} copay` : "covered with no copay"}. `
          : "Your plan shows as out of network, so I'll quote the self-pay price at the end. "
        : "";
      return lead ? `${cov}${firsts.length === 1 ? "One clinician has" : `These ${firsts.length} clinicians have`} openings. ${shortDr(lead.x.name)} has the earliest, ${date(lead.s!.start, { weekday: "long" })} at ${time(lead.s!.start)}.` : `${cov}There aren't openings in the next two weeks. I'll put you on the waitlist.`;
    }
    case "time": {
      const pr = prov(d, l.providerId);
      const s = slotsFor(d, l, l.providerId);
      const day = s[0] ? new Date(s[0].start).toDateString() : "";
      const same = s.filter((x) => new Date(x.start).toDateString() === day).slice(0, 3);
      return pr && same.length ? `Here's ${shortDr(pr.name)}'s week. On ${date(same[0].start, { weekday: "long", month: "long", day: "numeric" })}, there's ${list(same.map((x) => time(x.start)))}.` : "Pick any time that works for you.";
    }
    case "review": {
      const pr = prov(d, l.providerId);
      const due = dueFor(d, l);
      return `Here's your visit: ${/^[aeiou]/i.test(vt.name) ? "an" : "a"} ${visitWord(vt.name)} with ${pr ? shortDr(pr.name) : "us"} on ${date(l.start!, { weekday: "long", month: "long", day: "numeric" })} at ${time(l.start!)}. ${d.kind === "insurance" ? (due ? `Your estimated copay is ${money(due)}.` : "There's no copay for this visit.") : `It's ${money(due)}.`} Tap Book appointment when it looks right.`;
    }
    case "pay": {
      // Read from the payer's ERA on the visit, so the caller hears why they owe it, not just what.
      const e = eraFor(d, p);
      if (!e) return `It's ${money(p.balance, true)}, ${lastVisit(d, p)}. You can pay with Apple Pay or a card.`;
      const on = date(e.claim.dos, { month: "long", day: "numeric" });
      const rest = p.balance === e.share ? "That's the balance on your account." : `With anything else on your account, your balance is ${money(p.balance, true)}.`;
      return `Your ${planName(e.claim.payer)} plan processed your visit on ${on}. It allowed ${money(e.allowed, true)} of the ${money(e.billed, true)} billed and paid ${money(e.paid, true)}. The other ${money(e.share, true)} is your share under the plan. ${rest} You can pay with Apple Pay or a card.`;
    }
    case "intake":
      return "Take your time. I'm right here if anything's unclear.";
    case "done": {
      if (l.kind === "pay") return `Got it, ${money(l.paid?.amount ?? 0, true)} paid. Your receipt is on screen, and I've texted it to you too.`;
      if (l.kind === "intake") return `Thanks, ${first}, that's all in. You're checked in, so you can skip the clipboard when you arrive.`;
      return `You're booked, ${first}. Your confirmation is on screen and I've texted it too.${d.kind === "insurance" ? " Please arrive 15 minutes early with your insurance card." : ""}`;
    }
    default:
      return "";
  }
}

const visitWord = (n: string) => `${n.toLowerCase()}${/visit|exam|consult|check|follow|physical|wellness/i.test(n) ? "" : " visit"}`;

function list(xs: string[]) {
  return xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")}, and ${xs[xs.length - 1]}`;
}

/** What the payer's ERA says about a balance: the caller's latest paid claim that left them a share. */
export function eraFor(d: PracticeData, p: Patient) {
  const claim = d.claims.filter((c) => c.patientId === p.id && c.status === "paid" && c.patientResp > 0 && c.allowed > 0).sort((a, b) => b.dos.localeCompare(a.dos))[0];
  return claim ? { claim, billed: claim.billed, adjusted: claim.billed - claim.allowed, allowed: claim.allowed, paid: claim.paid, share: claim.patientResp } : undefined;
}

const planName = (payer: string) => payer.replace(/\s+(PPO|HMO|EPO|POS|plan)$/i, "");

function lastVisit(d: PracticeData, p: Patient) {
  const a = d.appointments.filter((x) => x.patientId === p.id && x.status === "done").sort((a, b) => b.start.localeCompare(a.start))[0];
  return a ? `from your ${a.type.toLowerCase()} on ${date(a.start, { month: "long", day: "numeric" })}` : "your remaining balance";
}

/** Scenarios for the live call console. Each picks a caller from the sample practice, or opens a new-patient record. */
export const SCENARIOS: { kind: CallLinkKind; label: string; caller: string }[] = [
  { kind: "book", label: "New patient books a visit", caller: "A first-time caller asks to be seen" },
  { kind: "pay", label: "Patient pays a balance", caller: "A patient calls about a bill" },
  { kind: "intake", label: "Patient checks in early", caller: "A patient with a visit tomorrow calls with a question" },
];

/** Start a call link on the record: opens the caller (a new patient record when needed) and logs Anna's first lines. */
export function startCall(d: PracticeData, kind: CallLinkKind, id = uid("cl")): string {
  if (findCall(d, id)) return id;
  const now = new Date().toISOString();
  let patientId = "";
  let newPatient = false;
  let forAppt: string | undefined;
  let opener = "";
  if (kind === "book") {
    const p = newCaller(d);
    d.patients.push(p);
    patientId = p.id;
    newPatient = true;
    opener = p.pet ? `Hi, I just moved here and I need a vet for ${p.name}, my ${p.pet.species.toLowerCase()}. Can I book a first visit?` : "Hi, I just moved to the area and I need a new doctor. Can I book a first visit?";
  } else if (kind === "pay") {
    // Prefer a caller whose balance came back on an ERA, so Anna can explain it line by line.
    const p = d.patients.find((x) => x.balance > 0 && eraFor(d, x)?.share === x.balance) ?? d.patients.find((x) => x.balance > 0) ?? d.patients[0];
    if (!p.balance) p.balance = 45;
    patientId = p.id;
    opener = eraFor(d, p) ? "Hi, I got a bill from you and I'm not sure why I owe this. Didn't my insurance cover it?" : "Hi, I got a bill from you and I'd like to pay it.";
  } else {
    const soon = d.appointments.filter((a) => a.status === "scheduled" && !a.intake && new Date(a.start).getTime() > Date.now()).sort((a, b) => a.start.localeCompare(b.start));
    const a = soon[0];
    patientId = a ? a.patientId : d.patients[0].id;
    forAppt = a?.id;
    opener = a ? `Hi, I have a visit ${date(a.start, { weekday: "long" })}. Is there anything I should do before I come in?` : "Hi, is there anything I should do before my visit?";
  }
  const p = d.patients.find((x) => x.id === patientId)!;
  const link: CallLink = {
    id, kind, patientId, newPatient, forAppt, at: now, step: "sent",
    plan: kind === "book" && d.kind === "insurance" ? p.payer : undefined, memberId: kind === "book" ? p.memberId : undefined,
    visitType: kind === "book" ? firstVisit(d).name : undefined,
    log: [
      { at: now, who: "anna", text: `Hi, thanks for calling ${d.practice}! This is Anna, the AI assistant here. What can I do for you?` },
      { at: now, who: "caller", text: opener },
    ],
  };
  link.log.push({ at: now, who: "anna", text: annaLine(d, link, "sent") });
  link.log.push({ at: now, who: "screen", text: `Texted a secure link to ${p.phone}` });
  d.calls = [link, ...(d.calls ?? [])].slice(0, 20);
  return id;
}

function newCaller(d: PracticeData): Patient {
  const cfg = SPECIALTIES[d.specialty];
  const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
  const female = Math.random() < 0.5;
  const first = pick(female ? NAMES.FIRST_F : NAMES.FIRST_M);
  const last = pick(NAMES.LAST);
  const human = `${first} ${last}`;
  const isVet = d.kind === "vet";
  const sp = cfg.species?.[0];
  const pet = isVet ? { species: sp?.species ?? "Dog", breed: sp?.breeds[0] ?? "Mixed breed", owner: human, weightLb: 48 } : undefined;
  const plans = cfg.payers.filter((x) => !/self/i.test(x));
  return {
    id: uid("pt"), name: isVet ? pick(["Juniper", "Biscuit", "Maple", "Otis", "Pepper"]) : human, firstName: isVet ? "" : first,
    age: isVet ? 4 : 30 + Math.floor(Math.random() * 30), sex: female ? "F" : "M",
    phone: `(555) 555-01${Math.floor(10 + Math.random() * 89)}`,
    email: `${first.toLowerCase()}.${last.toLowerCase()}@example.com`, pet,
    payer: d.kind === "insurance" ? (plans[0] ?? "Self-pay") : cfg.payers[0], memberId: d.kind === "insurance" ? `${Math.floor(1000 + Math.random() * 8999)} ${Math.floor(1000 + Math.random() * 8999)}` : "",
    status: "new", tags: ["New patient", "Voice agent"], problems: [], meds: [], allergies: [], vitals: [], balance: 0, ltv: 0, notes: [], consentMarketing: false,
  };
}

/** The visit a first-time caller books: new patient, initial consult, consultation or a wellness exam. */
function firstVisit(d: PracticeData) {
  for (const re of [/^new patient/i, /^initial/i, /^consultation/i, /^wellness/i]) { const v = d.visitTypes.find((x) => re.test(x.name)); if (v) return v; }
  return d.visitTypes[0];
}

/** Find a link for the caller's page. */
export function findCall(d: PracticeData, id: string | null | undefined) {
  return id ? d.calls?.find((x) => x.id === id) : undefined;
}

/** Move a link to a screen and log what Anna says there. */
export function goTo(d: PracticeData, id: string, step: CallStep, screen?: string) {
  const l = findCall(d, id);
  if (!l || l.step === step) return;
  const now = new Date().toISOString();
  if (screen) l.log.push({ at: now, who: "screen", text: screen });
  l.step = step;
  const line = annaLine(d, l, step);
  if (line) l.log.push({ at: now, who: "anna", text: line });
}

/** The caller opened the link. */
export function opened(d: PracticeData, id: string) {
  const l = findCall(d, id);
  if (!l || l.step !== "sent") return;
  goTo(d, id, "connected", "Caller opened the link");
}

/** Coverage check on the plan and member ID the caller typed (sample eligibility: every listed plan is in network). */
export function checkCoverage(d: PracticeData, id: string, plan: string, memberId: string) {
  const l = findCall(d, id);
  if (!l) return;
  const cfg = SPECIALTIES[d.specialty];
  const inNetwork = cfg.payers.includes(plan) && !/self/i.test(plan);
  l.plan = plan;
  l.memberId = memberId;
  l.coverage = { inNetwork, copay: inNetwork ? copayFor(d, plan) : 0, at: new Date().toISOString() };
  const p = d.patients.find((x) => x.id === l.patientId);
  if (p) { p.payer = plan; p.memberId = memberId; }
  goTo(d, id, "provider", `Entered ${plan}, member ID ${memberId}. Eligibility checked: ${inNetwork ? `in network, ${money(l.coverage.copay)} copay` : "out of network"}`);
}

export function chooseProvider(d: PracticeData, id: string, providerId: string) {
  const l = findCall(d, id);
  if (!l) return;
  l.providerId = providerId;
  l.start = undefined;
  goTo(d, id, "time", `Chose ${prov(d, providerId)?.name}`);
}

export function chooseTime(d: PracticeData, id: string, start: string) {
  const l = findCall(d, id);
  if (!l) return;
  l.start = start;
  goTo(d, id, "review", `Chose ${date(start, { weekday: "short", month: "short", day: "numeric" })} at ${time(start)}`);
}

/** Go back a screen (the caller changed their mind). Anna doesn't repeat herself. */
export function back(d: PracticeData, id: string) {
  const l = findCall(d, id);
  if (!l) return;
  const steps = stepsFor(l.kind, d);
  const i = steps.indexOf(l.step);
  if (i > 1) { l.step = steps[i - 1]; l.log.push({ at: new Date().toISOString(), who: "screen", text: `Went back to ${STEP_TITLE[l.step].toLowerCase()}` }); }
}

/** Book the visit on the live calendar, tagged voice agent; take the copay now if the caller paid. */
export function book(d: PracticeData, id: string, pay: { method: "Apple Pay (simulated)" | "Online (simulated)" | "Online (Stripe test)"; ref?: string } | null) {
  const l = findCall(d, id);
  if (!l || !l.providerId || !l.start || l.apptId) return;
  const p = d.patients.find((x) => x.id === l.patientId)!;
  const vt = visitFor(d, l);
  const apptId = uid("ap");
  const due = dueFor(d, l);
  d.appointments.push({ id: apptId, patientId: p.id, providerId: l.providerId, start: l.start, minutes: vt.minutes, type: vt.name, status: "scheduled", source: "Arrow voice agent", room: "Room 1", copay: pay && d.kind === "insurance" && due ? due : undefined });
  l.apptId = apptId;
  if (pay && due) {
    recordPayment(d, { patientId: p.id, amount: due, method: pay.method, kind: d.kind === "insurance" ? "Copay (paid on the call)" : "Visit (paid on the call)", ref: pay.ref });
    l.paid = { amount: due, method: pay.method, ref: pay.ref };
  }
  const label = `${date(l.start, { weekday: "short", month: "short", day: "numeric" })} at ${time(l.start)} with ${prov(d, l.providerId)?.name}`;
  d.activity.unshift({ at: new Date().toISOString(), text: `Voice agent booked ${callerName(p)}${p.pet ? ` (${p.name})` : ""} for ${vt.name}, ${label}, from a link texted on the call${l.paid ? `; ${money(l.paid.amount)} paid` : ""}`, module: "Schedule" });
  goTo(d, id, "done", `Tapped Book appointment${l.paid ? ` and paid ${money(l.paid.amount)}` : ""}`);
  file(d, l);
}

/** Pay a balance from the link. */
export function payBalance(d: PracticeData, id: string, amount: number, method: "Apple Pay (simulated)" | "Online (simulated)" | "Online (Stripe test)", ref?: string) {
  const l = findCall(d, id);
  if (!l || l.paid) return;
  const p = d.patients.find((x) => x.id === l.patientId)!;
  recordPayment(d, { patientId: p.id, amount, method, kind: "Balance", ref });
  l.paid = { amount, method, ref };
  d.activity.unshift({ at: new Date().toISOString(), text: `${callerName(p)} paid ${money(amount, true)} from a link Anna texted on the call`, module: "Payments" });
  goTo(d, id, "done", `Paid ${money(amount, true)}`);
  file(d, l);
}

export function finishIntake(d: PracticeData, id: string, reason: string, meds: boolean) {
  const l = findCall(d, id);
  if (!l) return;
  const a = d.appointments.find((x) => x.id === l.forAppt);
  const p = d.patients.find((x) => x.id === l.patientId)!;
  if (a) a.intake = { at: new Date().toISOString(), reason, medsConfirmed: meds, consent: true, insuranceCard: d.kind === "insurance" };
  d.activity.unshift({ at: new Date().toISOString(), text: `${callerName(p)} finished check-in from a link Anna texted on the call`, module: "Schedule" });
  goTo(d, id, "done", "Submitted check-in");
  file(d, l);
}

/** File the call on the patient's timeline in the Inbox, with the transcript. */
function file(d: PracticeData, l: CallLink) {
  const p = d.patients.find((x) => x.id === l.patientId)!;
  const what = l.kind === "pay" ? `paid ${money(l.paid?.amount ?? 0, true)}` : l.kind === "intake" ? "finished check-in" : `booked a ${visitWord(visitFor(d, l).name)}, ${date(l.start!, { weekday: "short", month: "short", day: "numeric" })} at ${time(l.start!)}${l.paid ? `, ${money(l.paid.amount)} paid` : ""}`;
  const transcript = l.log.filter((x) => x.who !== "screen").map((x) => `${x.who === "anna" ? "Anna" : callerName(p).split(" ")[0]}: ${x.text}`).join("\n");
  const now = new Date().toISOString();
  let t = d.threads.find((x) => x.patientId === p.id);
  if (!t) { t = { id: uid("th"), patientId: p.id, subject: "Call with Anna", messages: [], unread: true, status: "open", assignee: "Front desk", priority: "normal" }; d.threads.unshift(t); }
  t.messages.push({ id: uid("m"), dir: "in", channel: "call", author: callerName(p), body: `Call answered by Anna. Texted a secure link; the caller ${what} on their phone during the call.\n\n${transcript}`, at: now, ai: true });
  t.unread = true;
  l.log.push({ at: now, who: "caller", text: "Perfect, thank you so much." }, { at: now, who: "anna", text: "You're welcome. Take care, and call anytime." }, { at: now, who: "screen", text: "Call ended. Summary and transcript filed in the Inbox." });
  l.ended = true;
}

