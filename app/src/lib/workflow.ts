// Front-desk and rooming steps shared by Today and Schedule, so both screens follow the same clinical order.
import { recordPayment } from "./ledger";
import type { PracticeData, Rooming } from "./types";

export const COPAY = 30;

/** Check-in: insurance practices take the copay here, not after the visit. */
export function checkIn(d: PracticeData, apptId: string) {
  const a = d.appointments.find((x) => x.id === apptId)!;
  a.status = "checked-in";
  const p = d.patients.find((x) => x.id === a.patientId)!;
  if (d.kind === "insurance" && !a.copay && !/self-pay/i.test(p.payer)) {
    a.copay = COPAY;
    recordPayment(d, { patientId: p.id, amount: COPAY, at: new Date().toISOString(), method: "Card on file", kind: "Copay (check-in)" });
  }
}

/** Undo a check-in. The copay stays on the ledger; a refund is a billing step. */
export function undoCheckIn(d: PracticeData, apptId: string) {
  d.appointments.find((x) => x.id === apptId)!.status = "scheduled";
}

export function room(d: PracticeData, apptId: string, r: Rooming, roomName?: string) {
  const a = d.appointments.find((x) => x.id === apptId)!;
  a.status = "in-room";
  a.rooming = r;
  if (roomName) a.room = roomName;
  const p = d.patients.find((x) => x.id === a.patientId)!;
  const filled = r.vitals.filter((v) => v.value.trim());
  if (filled.length) p.vitals = p.vitals.map((v) => filled.find((f) => f.label === v.label) ?? v).concat(filled.filter((f) => !p.vitals.some((v) => v.label === f.label)));
}

/** Vitals the MA takes for this kind of practice. */
export function vitalFields(kind: PracticeData["kind"]) {
  return kind === "vet" ? ["Weight", "Temp", "HR", "RR"] : ["BP", "HR", "Temp", "SpO2", "Weight"];
}
