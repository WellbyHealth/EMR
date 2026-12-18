import type { Appointment, PracticeData, Patient, Thread } from "./types";
import { SPECIALTIES } from "./specialties";
import { openSlots, type Slot } from "./slots";
import { date, money, time, uid } from "./format";

/**
 * A live voice call with Anna on the demo, run by an ElevenLabs agent. Anna knows the practice and its patients from
 * the sample record in the browser: this file turns that record into the agent's dynamic variables, and applies what
 * Anna does on the call (book a visit, flag a nurse, take a message) back to the same record, so it shows up on the
 * calendar and in the inbox while the visitor is still talking.
 *
 * Agent: "Anna – Arrow demo" in the ElevenLabs workspace (voice: DeeDee). Override with NEXT_PUBLIC_ELEVENLABS_AGENT_ID.
 */
export const ANNA_AGENT_ID = process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID || "agent_9301ma50kebkff19mab21mp5njwh";

export interface Persona {
  patientId: string;
  name: string;
  dob: string;
  /** What to say to Anna, shown on the card. */
  try: string;
  label: string;
}

export interface AnnaContext {
  vars: Record<string, string>;
  slots: Slot[];
  personas: Persona[];
}

/** A stable, made-up date of birth for a sample patient, so Anna can verify identity the way a front desk does. */
export function dobFor(p: Patient) {
  let h = 0;
  for (const c of p.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const year = new Date().getFullYear() - p.age;
  const month = h % 12;
  const day = 1 + ((h >> 4) % 28);
  return new Date(year, month, day).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export const isProcedure = (a: Appointment, d: PracticeData) => {
  const vt = d.visitTypes.find((v) => v.name === a.type);
  return !!vt && (vt.minutes >= 60 || /surgery|replacement|fusion|arthroscopy|repair|decompression|ectomy|plasty|otomy|acdf/i.test(vt.name)) && !/consult|follow|post-op|check/i.test(vt.name);
};

const days = (iso: string) => Math.round((Date.now() - new Date(iso).getTime()) / 86400000);
const ago = (iso: string) => { const n = days(iso); return n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`; };
const when = (iso: string) => `${date(iso, { weekday: "long", month: "long", day: "numeric" })} at ${time(iso)}`;
const provName = (d: PracticeData, id: string) => d.providers.find((x) => x.id === id)?.name ?? "the surgeon";

function surgical(d: PracticeData) {
  return d.visitTypes.some((v) => v.minutes >= 60) || /surg|ortho|spine|asc/i.test(d.specialty);
}

function brief(d: PracticeData) {
  const cfg = SPECIALTIES[d.specialty];
  const lines = [
    `${d.practice} (${cfg?.name ?? d.specialty}). Phone hours 8 am to 5 pm, Monday to Friday; Anna answers around the clock.`,
    `Clinicians: ${d.providers.map((p) => `${p.name}, ${p.role}`).join("; ")}.`,
    `Visit types: ${d.visitTypes.map((v) => `${v.name} (${v.minutes} min)`).join("; ")}.`,
  ];
  if (d.kind === "insurance") lines.push(`Insurance: ${cfg?.payers.join(", ")}. The billing team gives a written estimate before any surgery is scheduled, and out-of-network patients are protected by the No Surprises Act for emergency and ancillary care.`);
  if (surgical(d)) {
    lines.push(
      "Surgery day: arrive 90 minutes before the case start time at the surgery center. Nothing to eat after midnight; clear liquids are fine until 2 hours before arrival. Bring a photo ID, insurance card and a list of medications. An adult must drive the patient home and should stay nearby for the first night.",
      "Blood thinners, diabetes medicines and GLP-1 injections have specific hold instructions from the surgeon's nurse. Anna never gives these; she sends the question to the nurse.",
      "After surgery: post-op check at 10 to 14 days for wound check and suture or staple removal, then 6 weeks. Physical therapy referrals are sent by the referral coordinator within one business day. Ice and elevate; keep the dressing dry until the post-op check unless told otherwise.",
      "New patient consults need imaging reports (MRI or X-ray) and the referral, if the plan requires one. Workers' comp patients need their claim number and adjuster contact.",
    );
  }
  return lines.join("\n");
}

function patientLine(d: PracticeData, p: Patient) {
  const now = Date.now();
  const mine = d.appointments.filter((a) => a.patientId === p.id && a.status !== "cancelled");
  const past = mine.filter((a) => new Date(a.start).getTime() < now).sort((a, b) => b.start.localeCompare(a.start));
  const next = mine.filter((a) => new Date(a.start).getTime() >= now).sort((a, b) => a.start.localeCompare(b.start));
  const lastSurgery = past.find((a) => isProcedure(a, d));
  const bits = [`- ${p.name}, born ${dobFor(p)}, ${p.age}${p.sex}, phone ${p.phone}. Insurance ${p.payer}${p.memberId ? ` (member ${p.memberId})` : ""}.`];
  if (p.problems.length) bits.push(`Problems: ${p.problems.slice(0, 3).map((x) => `${x.label} (${x.code})`).join("; ")}.`);
  if (p.meds.filter((m) => m !== "None").length) bits.push(`Medications on file: ${p.meds.filter((m) => m !== "None").join(", ")}.`);
  if (p.allergies.length) bits.push(`Allergies: ${p.allergies.join(", ")}.`);
  if (lastSurgery) bits.push(`Had ${lastSurgery.type} with ${provName(d, lastSurgery.providerId)} on ${date(lastSurgery.start, { month: "long", day: "numeric" })} (${ago(lastSurgery.start)}).`);
  else if (past[0]) bits.push(`Last visit: ${past[0].type} with ${provName(d, past[0].providerId)} on ${date(past[0].start, { month: "long", day: "numeric" })}.`);
  if (next[0]) bits.push(`Next: ${next[0].type} with ${provName(d, next[0].providerId)}, ${when(next[0].start)}${isProcedure(next[0], d) ? " (surgery: arrive 90 minutes early)" : ""}.`);
  if (p.balance > 0) bits.push(`Balance due: ${money(p.balance, true)}.`);
  return bits.join(" ");
}

/** Pick the callers Anna knows about: recent surgeries, upcoming surgeries, a balance, then whoever is next. */
function pickPatients(d: PracticeData) {
  const now = Date.now();
  const humans = d.patients.filter((p) => !p.pet);
  const pool = humans.length ? humans : d.patients;
  const byAppt = (pred: (a: Appointment) => boolean) => d.appointments.filter((a) => a.status !== "cancelled" && pred(a)).map((a) => pool.find((p) => p.id === a.patientId)).filter(Boolean) as Patient[];
  const postOp = byAppt((a) => isProcedure(a, d) && new Date(a.start).getTime() < now && days(a.start) <= 21);
  // Before surgery: soonest first, and a patient on a blood thinner first of all (the question callers ask most).
  const thin = (p: Patient) => p.meds.some((m) => /apixaban|eliquis|warfarin|clopidogrel|rivaroxaban/i.test(m));
  const preOp = byAppt((a) => isProcedure(a, d) && new Date(a.start).getTime() >= now).sort((a, b) => Number(thin(b)) - Number(thin(a)));
  const owes = pool.filter((p) => p.balance > 0);
  const soon = byAppt((a) => new Date(a.start).getTime() >= now);
  const out: Patient[] = [];
  for (const p of [...postOp.slice(0, 3), ...preOp.slice(0, 3), ...owes.slice(0, 2), ...soon, ...pool]) {
    if (!out.includes(p)) out.push(p);
    if (out.length >= 10) break;
  }
  return { out, postOp: postOp[0], preOp: preOp[0], owes: owes.find((p) => p !== postOp[0] && p !== preOp[0]) };
}

export function annaContext(d: PracticeData): AnnaContext {
  const slots = openSlots(d, new Date(), 10, 30).filter((_, i, all) => i % Math.max(1, Math.floor(all.length / 24)) === 0).slice(0, 24);
  const sid = slots.map((s, i) => ({ ...s, id: `s${i + 1}` }));
  const { out, postOp, preOp, owes } = pickPatients(d);
  const isVet = d.kind === "vet";

  const personas: Persona[] = [];
  const add = (p: Patient | undefined, label: string, line: (p: Patient) => string) => { if (p && !personas.some((x) => x.patientId === p.id)) personas.push({ patientId: p.id, name: p.pet?.owner ?? p.name, dob: dobFor(p), label, try: line(p) }); };
  if (!isVet) {
    add(postOp, "Post-op worry", (p) => {
      const a = d.appointments.filter((x) => x.patientId === p.id && x.status !== "cancelled" && isProcedure(x, d) && new Date(x.start).getTime() < Date.now()).sort((x, y) => y.start.localeCompare(x.start))[0];
      return `"I had my ${a?.type.replace(/ \(.*\)$/, "").toLowerCase() ?? "surgery"} ${a ? ago(a.start) : "last week"} and tonight I have a fever of 101 and more drainage on the bandage."`;
    });
    add(preOp, "Before surgery", (p) => {
      const thinner = p.meds.find((m) => /apixaban|eliquis|warfarin|clopidogrel|xarelto|rivaroxaban/i.test(m));
      const med = thinner ? (/apixaban/i.test(thinner) ? "Eliquis" : thinner.split(" ")[0]) : p.meds.find((m) => m !== "None")?.split(" ")[0];
      return `"My surgery is coming up. What time do I get there, when do I stop eating${med ? `, and do I keep taking my ${med}` : ""}?"`;
    });
    add(owes, "A bill", () => `"I got a bill from you and I don't understand why I owe this."`);
  }
  for (const p of out) { if (personas.length >= 3) break; add(p, "Reschedule", () => `"I need to move my next appointment to later in the week."`); }

  const vars: Record<string, string> = {
    practice_name: d.practice,
    today: new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }) + `, ${time(new Date().toISOString())}`,
    practice_brief: brief(d),
    patients_on_file: out.map((p) => patientLine(d, p)).join("\n"),
    open_times: sid.length ? sid.map((s) => `- ${s.id}: ${when(s.start)} with ${provName(d, s.providerId)}`).join("\n") : "- No open times in the next two weeks. Offer the waitlist and take a message for the front desk.",
  };
  return { vars, slots: sid, personas };
}

export interface AnnaAction { at: string; kind: "book" | "nurse" | "message"; text: string; href?: string }

function findPatient(d: PracticeData, name: string, dob?: string): Patient | undefined {
  const n = name.trim().toLowerCase();
  const byName = d.patients.filter((p) => (p.pet?.owner ?? p.name).toLowerCase() === n || p.name.toLowerCase() === n);
  if (byName.length <= 1 || !dob) return byName[0] ?? d.patients.find((p) => n && p.name.toLowerCase().includes(n.split(" ").pop() ?? "") && n.includes(p.firstName.toLowerCase()));
  return byName.find((p) => dobFor(p).toLowerCase().includes(dob.toLowerCase())) ?? byName[0];
}

function newPatient(d: PracticeData, name: string, phone?: string, insurance?: string): Patient {
  const [first, ...rest] = name.trim().split(/\s+/);
  const p: Patient = {
    id: uid("pt"), name: name.trim() || "New caller", firstName: first ?? "", age: 45, sex: "F",
    phone: phone || "(555) 555-0142", email: `${(first ?? "caller").toLowerCase()}.${(rest.join("") || "new").toLowerCase()}@example.com`,
    payer: insurance || "Self-pay", memberId: "", status: "new", tags: ["New patient", "Voice agent"],
    problems: [], meds: [], allergies: [], vitals: [], balance: 0, ltv: 0, notes: [], consentMarketing: false,
  };
  d.patients.push(p);
  return p;
}

function thread(d: PracticeData, p: Patient, subject: string, assignee: string, priority: "normal" | "high") {
  const t: Thread = { id: uid("th"), patientId: p.id, subject, messages: [], unread: true, status: "open", assignee, priority };
  d.threads.unshift(t);
  return t;
}

/** Apply a client tool call from Anna to the record. Returns what Anna hears back, and a line for the "What Anna did" list. */
export function runAnnaTool(d: PracticeData, ctx: AnnaContext, tool: string, args: Record<string, unknown>): { reply: string; action?: AnnaAction } {
  const s = (k: string) => (typeof args[k] === "string" ? (args[k] as string) : "");
  const at = new Date().toISOString();
  const name = s("patient_name");
  if (tool === "book_visit") {
    const slot = ctx.slots.find((x) => x.id === s("slot_id"));
    if (!slot) return { reply: "That slot id isn't on the open times list. Offer one of the listed times." };
    const taken = d.appointments.some((a) => a.providerId === slot.providerId && a.status !== "cancelled" && a.start === slot.start);
    if (taken) return { reply: "That time was just taken. Offer the next open time." };
    const vt = d.visitTypes.find((v) => v.name.toLowerCase() === s("visit_type").toLowerCase()) ?? d.visitTypes.find((v) => s("visit_type").toLowerCase().includes(v.name.toLowerCase().split(" ")[0])) ?? d.visitTypes[0];
    const p = findPatient(d, name, s("date_of_birth")) ?? newPatient(d, name, s("phone"), s("insurance"));
    // Moving a visit: cancel the caller's next visit of the same type.
    const old = d.appointments.filter((a) => a.patientId === p.id && a.status === "scheduled" && a.type === vt.name && new Date(a.start).getTime() > Date.now()).sort((a, b) => a.start.localeCompare(b.start))[0];
    if (old) old.status = "cancelled";
    const id = uid("ap");
    d.appointments.push({ id, patientId: p.id, providerId: slot.providerId, start: slot.start, minutes: vt.minutes, type: vt.name, status: "scheduled", source: "Arrow voice agent", room: "Room 1" });
    const t = thread(d, p, old ? "Visit moved by Anna" : "Visit booked by Anna", "Front desk", "normal");
    t.messages.push({ id: uid("m"), dir: "in", channel: "call", author: p.name, body: `Live call answered by Anna. ${old ? `Moved ${vt.name} from ${when(old.start)} to` : `Booked ${vt.name},`} ${when(slot.start)} with ${provName(d, slot.providerId)}.${s("reason") ? ` Reason: ${s("reason")}.` : ""}`, at, ai: true });
    d.activity.unshift({ at, text: `Anna ${old ? "moved" : "booked"} ${p.name}: ${vt.name}, ${when(slot.start)}`, module: "Schedule" });
    ctx.slots = ctx.slots.filter((x) => x.id !== slot.id);
    return { reply: `Booked. ${vt.name} for ${p.name} on ${when(slot.start)} with ${provName(d, slot.providerId)}. A confirmation text is going to ${p.phone}.`, action: { at, kind: "book", text: `${old ? "Moved" : "Booked"} ${vt.name} for ${p.name}, ${when(slot.start)} with ${provName(d, slot.providerId)}`, href: "/schedule" } };
  }
  if (tool === "flag_for_nurse") {
    const p = findPatient(d, name) ?? newPatient(d, name);
    const urgency = s("urgency") || "routine";
    const t = thread(d, p, urgency === "routine" ? "Question for the nurse" : urgency === "emergency" ? "Told to call 911" : "Urgent: post-op symptom", "Nursing", urgency === "routine" ? "normal" : "high");
    t.messages.push({ id: uid("m"), dir: "in", channel: "call", author: p.name, body: `Live call answered by Anna. ${s("summary")}${urgency === "routine" ? "" : " Callback promised within 15 minutes."}`, at, ai: true });
    d.tasks.unshift({ id: uid("tk"), text: `${urgency === "routine" ? "Call back" : "Urgent callback"}: ${p.name}. ${s("summary")}`, module: "Nursing", href: "/inbox", done: false });
    d.activity.unshift({ at, text: `Anna sent ${p.name} to nursing (${urgency})`, module: "Inbox" });
    return { reply: urgency === "routine" ? "Sent to the surgeon's nurse. They'll call back today." : "Sent to nursing as urgent. A nurse will call back within 15 minutes.", action: { at, kind: "nurse", text: `${urgency === "routine" ? "Sent to nursing" : urgency === "emergency" ? "Emergency, told to call 911, nursing alerted" : "Urgent to nursing, 15-minute callback"}: ${s("summary")}`, href: "/inbox" } };
  }
  if (tool === "take_message") {
    const p = findPatient(d, name) ?? newPatient(d, name);
    const team = s("team") || "front desk";
    const t = thread(d, p, `Message for ${team}`, team === "billing" ? "Billing" : team === "referrals" ? "Referrals" : "Front desk", "normal");
    t.messages.push({ id: uid("m"), dir: "in", channel: "call", author: p.name, body: `Live call answered by Anna. ${s("message")}`, at, ai: true });
    return { reply: `Message left for ${team}.`, action: { at, kind: "message", text: `Message for ${team}: ${s("message")}`, href: "/inbox" } };
  }
  return { reply: "Done." };
}
