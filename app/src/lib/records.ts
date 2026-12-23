// Sending patients a copy of their records when they ask for one.
// The email never carries health details: it holds a link, and the patient enters a code texted to the phone on
// the chart before anything shows. Sample data only: the email and the text are simulated, and the share lives in
// this browser. Going live needs a server that holds the records, checks the code there, and email and text
// providers that sign a BAA.
import { chartFor } from "./chart";
import { logAudit } from "./extras";
import { uid } from "./format";
import { encodeRef } from "./links";
import type { ImagingOrder, LabOrder, Patient, PracticeData, Procedure, SpecialtyId, VisitNote } from "./types";

export const RECORD_PARTS = ["summary", "notes", "labs", "imaging", "immunizations", "procedures"] as const;
export type RecordPart = (typeof RECORD_PARTS)[number];

/** Times are epoch numbers, not ISO strings, so the daily shift of the sample data never extends a link. */
export interface RecordShare {
  id: string;
  patientId: string;
  parts: RecordPart[];
  to: string;
  /** "link" opens behind a texted code. "attachment" is a PDF on an ordinary email, which the patient asked for. */
  via: "link" | "attachment";
  by: string;
  sentAt: number;
  expiresAt: number;
  /** For "attachment": when staff recorded that the patient was warned and still wants ordinary email. */
  riskAcceptedAt?: number;
  code?: { value: string; at: number; tries: number };
  openedAt?: number;
  stoppedAt?: number;
}

export const LINK_DAYS = 7;
export const CODE_MINUTES = 10;
export const CODE_TRIES = 5;

export const PART_LABEL: Record<RecordPart, string> = {
  summary: "Problems, medicines and allergies",
  notes: "Signed visit notes",
  labs: "Lab results",
  imaging: "Imaging reports",
  immunizations: "Immunizations",
  procedures: "Procedures",
};

/** What each part holds for this patient. Private psychotherapy notes and unsigned notes are never included. */
export function recordContents(d: PracticeData, p: Patient, s: SpecialtyId) {
  const mine = <T extends { patientId: string }>(xs: T[] | undefined) => (xs ?? []).filter((x) => x.patientId === p.id);
  return {
    chart: chartFor(p, s),
    notes: p.notes.filter((n: VisitNote) => n.signed && !n.private).sort((a, b) => b.date.localeCompare(a.date)),
    privateNotes: p.notes.filter((n) => n.private).length,
    unsignedNotes: p.notes.filter((n) => !n.signed && !n.private).length,
    labs: mine<LabOrder>(d.labs).filter((l) => l.status !== "ordered"),
    imaging: mine<ImagingOrder>(d.imaging).filter((x) => x.status === "resulted" || x.status === "reviewed"),
    procedures: mine<Procedure>(d.procedures).filter((x) => x.status === "completed"),
  };
}

export function partCount(c: ReturnType<typeof recordContents>, part: RecordPart, p: Patient) {
  if (part === "summary") return p.problems.length + p.meds.length + p.allergies.length;
  return part === "immunizations" ? c.chart.immunizations.length : c[part].length;
}

export const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

/** Long random id, so a link can't be guessed from a patient number. Fits decodeRef. */
function shareId() {
  const b = crypto.getRandomValues(new Uint8Array(10));
  return `rs${[...b].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}

export const recordsPath = (id: string, s: SpecialtyId) => `/records/${encodeRef(id, s)}`;

export function shareState(x: RecordShare, now = Date.now()): "stopped" | "expired" | "open" {
  return x.stoppedAt ? "stopped" : now >= x.expiresAt ? "expired" : "open";
}

export const phoneEnd = (phone: string) => phone.replace(/\D/g, "").slice(-4);

/** The email the patient gets. No health details in either version. */
export function recordsEmail(o: { first: string; practice: string; via: RecordShare["via"]; phone: string; link: string }) {
  return o.via === "link"
    ? `Hi ${o.first}, here is the copy of your records you asked ${o.practice} for: ${o.link}\n\nWe'll text a code to your phone ending in ${phoneEnd(o.phone)} to check it's you. The link works for ${LINK_DAYS} days.`
    : `Hi ${o.first}, the copy of your records you asked ${o.practice} for is attached as a PDF.`;
}

export function newShare(o: Pick<RecordShare, "patientId" | "parts" | "to" | "via" | "by">): RecordShare {
  const now = Date.now();
  return { ...o, to: o.to.trim(), id: shareId(), sentAt: now, expiresAt: now + LINK_DAYS * 86400000, ...(o.via === "attachment" ? { riskAcceptedAt: now } : {}) };
}

/** Files the share, the email in the patient's thread, and an audit entry. */
export function sendRecords(d: PracticeData, share: RecordShare, body: string) {
  const p = d.patients.find((x) => x.id === share.patientId);
  if (!p) return;
  d.recordShares = [share, ...(d.recordShares ?? [])];
  const at = new Date(share.sentAt).toISOString();
  d.threads.unshift({
    id: uid("th"), patientId: p.id, subject: "Copy of records", unread: false, status: "done", assignee: "Front desk", priority: "normal",
    messages: [{ id: uid("m"), dir: "out", channel: "email", author: "Front desk", body, at }],
  });
  d.activity.unshift({ at, text: `Sent ${p.name} a copy of their records`, module: "EMR" });
  logAudit(d, "Sent records to patient", `${p.name}, ${share.to}: ${share.parts.map((x) => PART_LABEL[x].toLowerCase()).join("; ")}${share.via === "attachment" ? ". Ordinary email, patient accepted the risk" : ""}`, share.by);
}

export function newCode(): NonNullable<RecordShare["code"]> {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  return { value: String(n).padStart(6, "0"), at: Date.now(), tries: 0 };
}
export const codeLive = (c: RecordShare["code"], now = Date.now()) => !!c && c.tries < CODE_TRIES && now - c.at < CODE_MINUTES * 60000;
