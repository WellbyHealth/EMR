import type { Appointment, Lead, LeadSequence, LeadSource, LeadStatus, Patient, PracticeData } from "./types";
import { uid } from "./format";

/** Leads: people who asked about the practice and are not patients yet. Arrow answers them in a minute, lead sequences
 *  (always-on text and email campaigns) work them until they book, and one step turns a lead into a patient with the
 *  first visit on the schedule. Once they are a patient, the patient campaigns in campaigns.ts take over. */

export const LEAD_STATUS: Record<LeadStatus, { label: string; tone: string }> = {
  new: { label: "New", tone: "peri" },
  contacted: { label: "Contacted", tone: "" },
  booked: { label: "Visit booked", tone: "teal" },
  patient: { label: "Patient", tone: "ok" },
  lost: { label: "Not now", tone: "" },
};
export const LEAD_SOURCES: LeadSource[] = ["Website form", "Google", "Instagram", "Anna, after hours", "Web chat", "Referral", "Walk-in"];

const MIN = 60000, HOUR = 3600000, DAY = 86400000;
const iso = (ms: number) => new Date(ms).toISOString();

// "a annual wellness" reads wrong: pick "an" before a vowel sound
export const aOrAn = (w: string) => (/^[aeiou]/i.test(w) ? "an " : "a ") + w;
export const fillLead = (body: string, l: Lead, practice: string) =>
  body.replaceAll("{first}", l.firstName).replaceAll("{practice}", practice).replaceAll("a {interest}", aOrAn(l.interest.toLowerCase())).replaceAll("{interest}", l.interest.toLowerCase());

export function seedSequences(d: PracticeData): LeadSequence[] {
  const avg = d.visitTypes.length ? d.visitTypes.reduce((s, v) => s + v.price, 0) / d.visitTypes.length : 200;
  return [
    { id: "seq-new", name: "New lead welcome", trigger: "new", on: true, entered: 14, booked: 9, revenue: Math.round(9 * avg), steps: [
      { afterHours: 0, channel: "sms", body: "Hi {first}, thanks for reaching out to {practice}. Here are the next open times for a {interest}, book in one tap:" },
      { afterHours: 24, channel: "email", body: "{first}, what to expect at your first visit, what it costs and what to bring. Pick a time when you are ready." },
      { afterHours: 72, channel: "sms", body: "Hi {first}, a few times opened up this week. Want one? Reply with a day or tap to book." },
    ] },
    { id: "seq-ah", name: "After-hours caller", trigger: "after-hours", on: true, entered: 6, booked: 5, revenue: Math.round(5 * avg), steps: [
      { afterHours: 0, channel: "sms", body: "Hi {first}, it was Anna at {practice}. Here is the link to finish booking:" },
      { afterHours: 20, channel: "sms", body: "Morning {first}, the front desk is in now if you'd like a call back. Or book here:" },
    ] },
    { id: "seq-quote", name: "Asked, didn't book", trigger: "no-booking", on: true, entered: 8, booked: 3, revenue: Math.round(3 * avg * 1.6), steps: [
      { afterHours: 48, channel: "sms", body: "Hi {first}, any questions about the {interest}? Happy to help, or book here:" },
      { afterHours: 168, channel: "email", body: "{first}, a quick note on the {interest}: how it works, cost and what patients say." },
    ] },
    { id: "seq-lost", name: "Win back, 60 days", trigger: "lost", on: true, entered: 11, booked: 2, revenue: Math.round(2 * avg), steps: [
      { afterHours: 24 * 60, channel: "sms", body: "Hi {first}, checking in from {practice}. If now is a better time, book here:" },
    ] },
  ];
}

const SEED: [string, number, "F" | "M", LeadSource, LeadStatus, number, string, number, string?][] = [
  // name, age, sex, source, status, minutes ago, owner, visit type index, sequence
  ["Diego Santos", 34, "M", "Instagram", "new", 11, "Front desk", 0, "seq-new"],
  ["Caleb Mercer", 29, "M", "Google", "new", 24, "Front desk", 0, "seq-new"],
  ["Margaret Ellis", 61, "F", "Anna, after hours", "booked", 190, "Front desk", 1, "seq-ah"],
  ["Elena Petrova", 46, "F", "Website form", "contacted", 1500, "Front desk", 2],
  ["Victor Huang", 52, "M", "Web chat", "contacted", 2900, "Front desk", 0, "seq-new"],
  ["Leila Haddad", 33, "F", "Instagram", "booked", 4300, "Front desk", 2, "seq-new"],
  ["Theo Lambert", 57, "M", "Google", "contacted", 7200, "Front desk", 2, "seq-quote"],
  ["Naomi Clarke", 38, "F", "Referral", "patient", 8600, "Front desk", 1],
  ["Ava Martinez", 27, "F", "Website form", "patient", 12900, "Front desk", 0],
  ["Henry Wallace", 66, "M", "Referral", "lost", 20100, "Front desk", 1, "seq-lost"],
];

export function seedLeads(d: PracticeData, seqs: LeadSequence[]): Lead[] {
  const vt = d.visitTypes.length ? d.visitTypes : [{ name: "New patient visit", price: 200, minutes: 30, codes: [] }];
  const now = Date.now();
  return SEED.map(([name, age, sex, source, status, agoMin, owner, v, seqId], i) => {
    const t = vt[Math.min(v, vt.length - 1)];
    const first = name.split(" ")[0];
    const at = now - agoMin * MIN;
    const seq = seqs.find((s) => s.id === seqId);
    const l: Lead = {
      id: `ld${i + 1}`, name, firstName: first, age, sex, source, status, owner, interest: t.name, value: Math.round(t.price),
      phone: `(415) 555-01${String(40 + i * 3).padStart(2, "0")}`, email: `${first.toLowerCase()}.${name.split(" ")[1].toLowerCase()}@example.com`,
      createdAt: iso(at), consentMarketing: true, tasks: [], events: [], sequenceId: seq?.id, sequenceStep: 0,
    };
    const ask = source === "Anna, after hours" ? `Called after hours about ${aOrAn(t.name.toLowerCase())}. Anna answered.`
      : source === "Web chat" ? `Asked in web chat about ${aOrAn(t.name.toLowerCase())}`
      : source === "Referral" ? `Referred by a patient for ${aOrAn(t.name.toLowerCase())}`
      : `Asked about ${aOrAn(t.name.toLowerCase())} from ${source === "Website form" ? "the website form" : source === "Google" ? "a Google search" : "Instagram"}`;
    l.events.push({ at: iso(at), by: "Lead", text: ask, channel: source === "Anna, after hours" ? "call" : source === "Web chat" ? "chat" : source === "Instagram" ? "instagram" : "email" });
    const reply = seq ?? seqs[0];
    l.events.push({ at: iso(at + MIN), by: "Arrow", text: fillLead(reply.steps[0].body, l, d.practice), channel: "sms" });
    l.sequenceStep = 1;
    if (status === "contacted" || status === "booked" || status === "patient" || status === "lost") {
      if (agoMin > 1440 && seq && seq.steps[1]) { l.events.push({ at: iso(at + seq.steps[1].afterHours * HOUR), by: "Arrow", text: fillLead(seq.steps[1].body, l, d.practice), channel: seq.steps[1].channel }); l.sequenceStep = 2; }
      if (status !== "lost") l.events.push({ at: iso(at + Math.min(agoMin - 5, 300) * MIN), by: "Lead", text: status === "contacted" ? "Does my insurance cover it?" : "Thursday afternoon works", channel: "sms" });
    }
    if (status === "contacted") { l.followUpAt = iso(now + (i % 2 ? 2 * HOUR : DAY)); l.tasks.push({ id: `lt${i}`, text: source === "Website form" ? "Call back about insurance" : "Send pricing and open times", due: l.followUpAt, done: false }); }
    if (status === "new") l.followUpAt = iso(now + 3 * HOUR);
    if (status === "booked") { l.events.push({ at: iso(at + 8 * MIN), by: "Arrow", text: `Booked ${aOrAn(t.name.toLowerCase())}. Intake forms sent.` }); }
    if (status === "patient") { l.events.push({ at: iso(at + 2 * DAY), by: "Staff", text: "First visit done. Now a patient." }); }
    if (status === "lost") { l.lostReason = "Not ready yet"; l.events.push({ at: iso(at + 3 * DAY), by: "Staff", text: "Marked not now: not ready yet. Moved to the 60-day win-back." }); }
    return l;
  });
}

export function addLeads(d: PracticeData) {
  if (!d.leadSequences) d.leadSequences = seedSequences(d);
  if (!d.leads) d.leads = seedLeads(d, d.leadSequences);
}

/** Puts a lead in the sequence matching what happened, and sends its first step right away when it is due now. */
export function enroll(d: PracticeData, l: Lead, trigger: LeadSequence["trigger"]) {
  const seq = (d.leadSequences ?? []).find((s) => s.trigger === trigger && s.on);
  if (!seq) { l.sequenceId = undefined; return; }
  l.sequenceId = seq.id; l.sequenceStep = 0; seq.entered++;
  const s0 = seq.steps[0];
  if (s0 && s0.afterHours === 0 && l.consentMarketing) {
    l.events.push({ at: new Date().toISOString(), by: "Arrow", text: fillLead(s0.body, l, d.practice), channel: s0.channel });
    l.sequenceStep = 1;
    if (l.status === "new") l.status = "contacted";
  }
}

/** One step: the lead becomes a patient, with the first visit booked when a slot is given. Credits the sequence that worked them. */
export function convertLead(d: PracticeData, l: Lead, slot?: { providerId: string; start: string; minutes: number }): { patient: Patient; appt?: Appointment } {
  const now = new Date().toISOString();
  const patient: Patient = {
    id: uid("pt"), name: l.name, firstName: l.firstName, age: l.age, sex: l.sex, phone: l.phone, email: l.email,
    payer: "Self-pay", memberId: "", status: "new", tags: [`Lead: ${l.source}`], problems: [], meds: [], allergies: [], vitals: [],
    balance: 0, ltv: 0, notes: [], consentMarketing: l.consentMarketing,
  };
  d.patients.unshift(patient);
  let appt: Appointment | undefined;
  if (slot) {
    appt = { id: uid("ap"), patientId: patient.id, providerId: slot.providerId, start: slot.start, minutes: slot.minutes, type: l.interest, status: "scheduled", source: "Front desk" };
    d.appointments.push(appt);
  }
  const seq = (d.leadSequences ?? []).find((s) => s.id === l.sequenceId);
  if (seq && l.status !== "booked" && l.status !== "patient") { seq.booked++; seq.revenue += l.value; }
  l.patientId = patient.id; l.appointmentId = appt?.id; l.status = appt ? "booked" : "patient"; l.followUpAt = undefined;
  l.tasks.forEach((t) => (t.done = true));
  l.events.push({ at: now, by: "Staff", text: appt ? `Became a patient. ${l.interest} booked, intake forms texted.` : "Became a patient." });
  d.activity.unshift({ at: now, text: `Lead ${l.name} became a patient${appt ? ` and booked a ${l.interest.toLowerCase()}` : ""}`, module: "CRM" });
  return { patient, appt };
}

export const sourceIsAgent = (s: LeadSource) => s === "Anna, after hours" || s === "Web chat";
