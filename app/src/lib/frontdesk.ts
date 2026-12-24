// The front desk view of a day: what each visit still needs before the patient is seen (coverage, prior auth, forms,
// what they owe, a card on file, an old balance), read from the same records as Eligibility, Payments, the Inbox and
// the patient app, so fixing something here fixes it everywhere.
import { missingDocs } from "./asc";
import { checkable, collectShare, collectState, openFlags, type EligCheck } from "./eligibility";
import { date, isToday, money, time, uid } from "./format";
import { recordPayment } from "./ledger";
import { shortLink } from "./links";
import type { Appointment, Patient, PracticeData, SpecialtyId } from "./types";
import { copayDue } from "./workflow";

const DAY = 86400000;

export type DeskKey = "insurance" | "auth" | "forms" | "share" | "card" | "balance" | "app";
/** ok: done. bad: will cost a denial. warn: still missing. wait: asked for, or not due yet. na: doesn't apply. */
export type DeskTone = "ok" | "bad" | "warn" | "wait" | "na";
export interface DeskCheck { key: DeskKey; label: string; tone: DeskTone; text: string }

export interface DeskRow {
  a: Appointment;
  p: Patient;
  elig?: EligCheck;
  checks: DeskCheck[];
  /** Checks that still need someone. */
  open: DeskCheck[];
  ready: boolean;
  /** What the patient owes for this visit and hasn't paid. */
  share: number;
}

export const isFinished = (a: Appointment) => a.status === "done" || a.status === "no-show";
export const isHere = (a: Appointment) => a.status === "checked-in" || a.status === "in-room";
/** Who the practice talks to: the patient, or a pet's owner. */
export const contactName = (p: Patient) => p.pet?.owner ?? p.name;
export const contactFirst = (p: Patient) => (p.pet ? p.pet.owner.split(" ")[0] : p.firstName);

/** Columns this practice uses. Insurance and auth only apply where the practice bills a payer. */
export function deskKeys(d: PracticeData): DeskKey[] {
  return d.kind === "insurance" ? ["insurance", "auth", "forms", "share", "card", "balance", "app"] : ["forms", "card", "balance", "app"];
}

const LABEL: Record<DeskKey, string> = { insurance: "Insurance", auth: "Auth", forms: "Forms", share: "Due for visit", card: "Card on file", balance: "Balance", app: "Patient app" };
const SHORT_FLAG: Record<string, string> = { terminated: "Ended", replaced: "Wrong plan", "member-id": "Wrong ID", cob: "Other plan first", oon: "Not covered" };

/** What the patient still owes for this visit: the payer's estimate when there is one, otherwise the copay. */
export function shareDue(d: PracticeData, a: Appointment, c = d.eligibility?.find((x) => x.apptId === a.id)): number {
  if (a.copay || isFinished(a)) return 0;
  if (!c) return copayDue(d, a.id);
  return c.collect?.paidAt ? 0 : c.estimate.patient;
}

export function deskRow(d: PracticeData, a: Appointment): DeskRow {
  const p = d.patients.find((x) => x.id === a.patientId)!;
  const c = d.eligibility?.find((x) => x.apptId === a.id);
  const over = isFinished(a);
  const flags = c ? openFlags(c) : [];
  const share = shareDue(d, a, c);

  const one = (key: DeskKey): Omit<DeskCheck, "key" | "label"> => {
    if (key === "insurance") {
      if (!checkable(p.payer, p.memberId)) return { tone: "na", text: p.payer || "Self-pay" };
      if (!c) return over || a.status === "in-room" ? { tone: "na", text: "–" } : { tone: "wait", text: "Not checked" };
      const f = flags.find((x) => x.code !== "auth" && x.code !== "estimate");
      return f ? { tone: f.severity === "block" ? "bad" : "warn", text: SHORT_FLAG[f.code] ?? f.title } : { tone: "ok", text: "Active" };
    }
    if (key === "auth") {
      if (!c || c.auth === "not-required") return { tone: "na", text: "–" };
      return c.auth === "on-file" ? { tone: "ok", text: "On file" } : { tone: "bad", text: "Missing" };
    }
    if (key === "forms") {
      const sc = d.asc?.cases.find((x) => x.apptId === a.id);
      if (sc) {
        const left = missingDocs(sc);
        if (!left.length) return { tone: "ok", text: "Done" };
        const asked = left.every((x) => x.status === "requested");
        return over ? { tone: "na", text: "–" } : { tone: asked ? "wait" : "warn", text: asked ? "Requested" : `${left.length} missing` };
      }
      if (a.intake) return { tone: "ok", text: "Done" };
      if (over) return { tone: "na", text: "–" };
      return a.formsSentAt ? { tone: "wait", text: "Link sent" } : { tone: "warn", text: "Not done" };
    }
    if (key === "share") {
      if (a.copay || c?.collect?.paidAt) return { tone: "ok", text: `${money(a.copay ?? c?.collect?.paid ?? 0)} paid` };
      if (!share) return { tone: "na", text: "–" };
      return c && collectState(c) === "requested" ? { tone: "wait", text: `${money(share)} asked` } : { tone: "warn", text: `${money(share)} due` };
    }
    if (key === "card") {
      if (p.card) return { tone: "ok", text: `··${p.card.last4}` };
      return p.cardAskedAt ? { tone: "wait", text: "Link sent" } : { tone: "warn", text: "None" };
    }
    if (key === "balance") return p.balance > 0 ? { tone: "warn", text: money(p.balance, p.balance % 1 !== 0) } : { tone: "na", text: "–" };
    return p.app === "active" ? { tone: "ok", text: "Active" } : p.app === "invited" ? { tone: "wait", text: "Invited" } : { tone: "na", text: "Not yet" };
  };

  const checks = deskKeys(d).map((key) => ({ key, label: LABEL[key], ...one(key) }));
  const open = checks.filter((x) => x.tone === "bad" || x.tone === "warn");
  // Something asked for but not back yet still holds the visit.
  const ready = !open.length && !checks.some((x) => x.key !== "app" && x.tone === "wait");
  return { a, p, elig: c, checks, open, ready, share };
}

/** The estimate is only worth asking for once the coverage behind it is right. */
const payable = (r: DeskRow) => r.open.some((x) => x.key === "share") && !r.open.some((x) => x.key === "insurance");

/** What one text can ask this patient for. Coverage and auth are the practice's job, so they never go in it. */
export function askFor(r: DeskRow): string[] {
  if (r.a.status !== "scheduled" || new Date(r.a.start).getTime() < Date.now()) return [];
  const has = (k: DeskKey) => r.open.some((x) => x.key === k);
  // Surgery paperwork comes from several places; only the questionnaire is the patient's to fill in, and Chart prep asks for it.
  return [has("forms") && !r.checks.some((x) => x.key === "forms" && /missing/.test(x.text)) && "finish your forms", has("card") && "add a card", payable(r) && `pay ${money(r.share)} for this visit`].filter((x): x is string => !!x);
}

const andList = (l: string[]) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`);

/** Texts go by SMS unless this person opted out of texts; then by email. */
export function deskText(d: PracticeData, p: Patient, subject: string, body: string) {
  const at = new Date().toISOString();
  const channel = p.optOuts?.includes("sms") ? ("email" as const) : ("sms" as const);
  const msg = { id: uid("m"), dir: "out" as const, channel, author: "Front desk", body, at };
  const th = d.threads.find((t) => t.patientId === p.id && t.status === "open" && t.assignee === "Front desk");
  if (th) th.messages.push(msg);
  else d.threads.unshift({ id: uid("th"), patientId: p.id, subject, unread: false, status: "open", assignee: "Front desk", priority: "normal", messages: [msg] });
}

/** One message asking for everything this patient still owes the front desk. Returns what was asked for. */
export function askPatient(d: PracticeData, apptId: string, specialty: SpecialtyId): string[] {
  const a = d.appointments.find((x) => x.id === apptId)!;
  const r = deskRow(d, a);
  const asks = askFor(r);
  if (!asks.length) return [];
  const now = new Date().toISOString();
  const forms = asks[0] === "finish your forms";
  deskText(d, r.p, "Before your visit", `Hi ${contactFirst(r.p)}, before your visit at ${d.practice} on ${date(a.start, { weekday: "short", month: "short", day: "numeric" })} at ${time(a.start)}, please ${andList(asks)}: ${forms ? shortLink("intake", a.id, specialty) : shortLink("p", r.p.id, specialty)}`);
  if (forms) a.formsSentAt = now;
  if (asks.includes("add a card")) r.p.cardAskedAt = now;
  if (payable(r) && r.elig) collectShare(d, r.elig.id, "text", now);
  return asks;
}

/** Takes the visit's share at the desk or on the saved card, and keeps the visit and the eligibility check in step. */
export function takeShare(d: PracticeData, apptId: string, how: "Card on file" | "Tap to pay") {
  const a = d.appointments.find((x) => x.id === apptId)!;
  const c = d.eligibility?.find((x) => x.apptId === apptId);
  const amount = shareDue(d, a, c);
  if (!amount) return 0;
  const at = new Date().toISOString();
  const copay = !c || (c.copay > 0 && amount === c.copay);
  recordPayment(d, { patientId: a.patientId, amount, at, method: how, kind: copay ? "Copay" : "Estimated patient share" });
  if (copay) a.copay = amount;
  if (c) {
    c.collect = { ...c.collect, paidAt: at, paid: amount, method: how };
    c.flags.filter((f) => f.code === "estimate" && !f.fixedAt).forEach((f) => { f.fixedAt = at; f.fixedText = `${money(amount)} collected at the front desk`; });
    c.runs.push({ at, text: `${money(amount)} collected at the front desk` });
  }
  return amount;
}

// ---------- sample data

function rng(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const MEMOS = ["Needs a wheelchair at the door", "Prefers Spanish", "Daughter is driving, call her when it's time", "Has a new insurance card to scan", "Running about 10 minutes late, called ahead"];
const PET_MEMOS = ["Nervous in the waiting room, take straight to a room", "Owner will wait in the car", "Bringing records from the last clinic"];

/** Fills in cards on file, patient app status, confirmations, finished forms and notes, once per practice. */
export function addFrontDesk(d: PracticeData, now = Date.now()) {
  if (d.deskReady) return;
  d.deskReady = true;
  const iso = (ms: number) => new Date(Math.min(ms, now)).toISOString();
  for (const p of d.patients) {
    const r = rng(`desk:${p.id}`);
    if (r() < 0.78) p.card = { brand: r() < 0.6 ? "Visa" : "Mastercard", last4: String(1000 + Math.floor(r() * 9000)) };
    const x = r();
    p.app = x < 0.68 ? "active" : x < 0.84 ? "invited" : undefined;
  }
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  // The patient app preview opens on someone whose forms are still to do, so leave that person's next visit alone.
  const demo = d.patients.find((p) => d.carePlans?.some((c) => c.patientId === p.id && c.shared) && d.appointments.some((a) => a.patientId === p.id && a.video && a.status === "scheduled"))?.id;
  for (const a of d.appointments) {
    const t = new Date(a.start).getTime();
    if (t < today.getTime() || a.status === "cancelled" || a.status === "no-show") continue;
    const r = rng(`desk:${a.id}`);
    const away = Math.floor((t - today.getTime()) / DAY);
    const seen = a.status !== "scheduled";
    const [confirmed, forms, memo] = [r(), r(), r()];
    if (seen || confirmed < (away === 0 ? 0.85 : away === 1 ? 0.65 : 0.25)) a.confirmedAt = iso(t - (away === 0 ? 1 : away + 1) * DAY + 3 * 3600000);
    if (seen) a.checkedInAt = iso(Math.min(t, now) - (3 + Math.floor(r() * 14)) * 60000);
    if (!d.asc && !a.intake && a.patientId !== demo && (seen || forms < (away === 0 ? 0.68 : away === 1 ? 0.5 : 0.25)))
      a.intake = { at: iso(t - 2 * DAY), reason: "", medsConfirmed: true, consent: true, insuranceCard: d.kind === "insurance" };
    if (memo < 0.16) { const list = d.kind === "vet" ? PET_MEMOS : MEMOS; a.memo = list[Math.floor(r() * list.length)]; }
  }
}

/** Minutes since check-in, for people still in the waiting room today. */
export function waited(a: Appointment, now: number) {
  return a.status === "checked-in" && a.checkedInAt && isToday(a.start) ? Math.max(0, Math.round((now - new Date(a.checkedInAt).getTime()) / 60000)) : null;
}
