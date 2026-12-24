// Front-desk and rooming steps shared by Today and Schedule, so both screens follow the same clinical order.
import { recordPayment } from "./ledger";
import type { CaseStage, PracticeData, Rooming } from "./types";

export const COPAY = 30;

/** The surgery case behind an appointment, when the practice is a surgery center. */
function caseFor(d: PracticeData, apptId: string) {
  return d.asc?.cases.find((c) => c.apptId === apptId);
}

/** Moves a surgery case along with the front desk, so the case board and the surgery-day counts match the schedule. */
function stageCase(d: PracticeData, apptId: string, from: CaseStage[], to: CaseStage) {
  const c = caseFor(d, apptId);
  if (!c || !from.includes(c.stage)) return;
  c.stage = to;
  c.times = to === "booked" ? {} : { ...c.times, [to]: new Date().toISOString() };
}

/** The copay due for a visit: insurance visits only, from the payer's reply when there is one. Surgery centers settle the
 *  patient's share before the day of surgery. */
export function copayDue(d: PracticeData, apptId: string): number {
  const a = d.appointments.find((x) => x.id === apptId);
  const p = a && d.patients.find((x) => x.id === a.patientId);
  if (!a || !p || d.kind !== "insurance" || d.asc || a.copay || /self-pay/i.test(p.payer)) return 0;
  const c = d.eligibility?.find((x) => x.apptId === apptId);
  return !c ? COPAY : c.collect?.paidAt ? 0 : Math.min(c.copay, c.estimate.patient);
}

/** What check-in charges: the copay, when there is a saved card to charge. Without one, the desk takes it in person. */
export function copayAtCheckIn(d: PracticeData, apptId: string) {
  const a = d.appointments.find((x) => x.id === apptId);
  const due = copayDue(d, apptId);
  const card = !!d.patients.find((x) => x.id === a?.patientId)?.card;
  return { charged: card ? due : 0, owed: card ? 0 : due };
}

/** Check-in: insurance practices take the copay here, not after the visit. Returns the copay taken, if any. */
export function checkIn(d: PracticeData, apptId: string): number {
  const a = d.appointments.find((x) => x.id === apptId)!;
  a.status = "checked-in";
  a.checkedInAt = new Date().toISOString();
  stageCase(d, apptId, ["booked"], "pre-op");
  const due = copayAtCheckIn(d, apptId).charged;
  if (due) {
    a.copay = due;
    const at = new Date().toISOString();
    const c = d.eligibility?.find((x) => x.apptId === apptId);
    if (c) c.collect = { ...c.collect, paidAt: at, paid: due, method: "Card on file" };
    recordPayment(d, { patientId: a.patientId, amount: due, at, method: "Card on file", kind: "Copay (check-in)" });
    return due;
  }
  return 0;
}

/** What the front desk sees after a check-in. */
export function checkedInText(name: string, { charged, owed }: { charged: number; owed: number }) {
  return charged ? `${name} checked in. $${charged} copay charged to the card on file.` : owed ? `${name} checked in. No card on file, so take the $${owed} copay at the desk.` : `${name} checked in`;
}

/** Undo a check-in. The copay stays on the ledger; a refund is a billing step. */
export function undoCheckIn(d: PracticeData, apptId: string) {
  const a = d.appointments.find((x) => x.id === apptId)!;
  a.status = "scheduled";
  a.checkedInAt = undefined;
  stageCase(d, apptId, ["pre-op"], "booked");
}

export function room(d: PracticeData, apptId: string, r: Rooming, roomName?: string) {
  const a = d.appointments.find((x) => x.id === apptId)!;
  a.status = "in-room";
  a.rooming = r;
  if (roomName) a.room = roomName;
  stageCase(d, apptId, ["booked", "pre-op"], "in-or");
  const p = d.patients.find((x) => x.id === a.patientId)!;
  const filled = r.vitals.filter((v) => v.value.trim());
  if (filled.length) p.vitals = p.vitals.map((v) => filled.find((f) => f.label === v.label) ?? v).concat(filled.filter((f) => !p.vitals.some((v) => v.label === f.label)));
}

/** Vitals the MA takes for this kind of practice. */
export function vitalFields(kind: PracticeData["kind"]) {
  return kind === "vet" ? ["Weight", "Temp", "HR", "RR"] : ["BP", "HR", "Temp", "SpO2", "Weight"];
}
