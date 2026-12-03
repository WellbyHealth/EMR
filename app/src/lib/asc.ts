import type { AscData, Appointment, CaseDoc, CaseStage, ImplantStock, NoteSection, Patient, PracticeData, PrefCard, SurgCase } from "./types";

const DAY = 86400000;
const MIN = 60000;

/* ---------- stages ---------- */

export const STAGES: CaseStage[] = ["booked", "pre-op", "in-or", "pacu", "discharged"];
export const STAGE_LABEL: Record<CaseStage, string> = {
  booked: "Booked", "pre-op": "In pre-op", "in-or": "In surgery", pacu: "Recovery", discharged: "Gone home", transferred: "Transferred",
};
/** Plain words for families on the lobby board. */
export const STAGE_FAMILY: Record<CaseStage, string> = {
  booked: "Not arrived yet", "pre-op": "Getting ready", "in-or": "In surgery", pacu: "In recovery", discharged: "Ready for pickup", transferred: "Moved to hospital care",
};
export const STAGE_STYLE: Record<CaseStage, { cls: string; icon: string }> = {
  booked: { cls: "", icon: "clock" },
  "pre-op": { cls: "peri", icon: "user" },
  "in-or": { cls: "warn", icon: "pulse" },
  pacu: { cls: "lab", icon: "heart" },
  discharged: { cls: "ok", icon: "check" },
  transferred: { cls: "bad", icon: "alert" },
};
export const APPT_FOR_STAGE: Record<CaseStage, Appointment["status"]> = {
  booked: "scheduled", "pre-op": "checked-in", "in-or": "in-room", pacu: "in-room", discharged: "done", transferred: "done",
};
export const nextStage = (s: CaseStage): CaseStage | null => (s === "discharged" || s === "transferred" ? null : STAGES[STAGES.indexOf(s) + 1]);
export const isActive = (s: CaseStage) => s === "pre-op" || s === "in-or" || s === "pacu";

/* ---------- procedures ---------- */

const CATARACT = /cataract/i;
export const isCataract = (procedure: string) => CATARACT.test(procedure);
export const eyeMod = (eye: SurgCase["eye"]) => (eye === "Right" ? "RT" : eye === "Left" ? "LT" : "50");

/** Diagnosis that goes on the claim and the op note, by procedure and eye. */
export function caseDx(c: Pick<SurgCase, "procedure" | "eye">): { code: string; label: string } {
  const r = c.eye !== "Left";
  if (isCataract(c.procedure)) return r ? { code: "H25.11", label: "Age-related nuclear cataract, right eye" } : { code: "H25.12", label: "Age-related nuclear cataract, left eye" };
  if (/YAG/.test(c.procedure)) return r ? { code: "H26.491", label: "Posterior capsule opacification, right eye" } : { code: "H26.492", label: "Posterior capsule opacification, left eye" };
  if (/SLT/.test(c.procedure)) return { code: "H40.1131", label: "Primary open-angle glaucoma, both eyes, mild" };
  if (/bleph/i.test(c.procedure)) return { code: "H02.833", label: "Dermatochalasis of both upper eyelids, affecting vision" };
  return r ? { code: "H11.001", label: "Pterygium of right eye" } : { code: "H11.002", label: "Pterygium of left eye" };
}

const S = (title: string, body: string): NoteSection => ({ title, body });
const NOTES: Record<string, NoteSection[]> = {
  cataract: [
    S("Procedure", "Phacoemulsification with posterior chamber lens implant, {eye} eye."),
    S("Anesthesia", "{anes}. Topical and intracameral lidocaine."),
    S("Implant", "{lens}, {power}, lot {lot}."),
    S("Description", "Patient identified and the {eye} eye confirmed at time-out. Clear corneal incision, continuous curvilinear capsulorhexis, hydrodissection and phacoemulsification of the nucleus. Cortex removed with irrigation and aspiration. Lens placed in the capsular bag and centred. Intracameral moxifloxacin given. Wounds watertight.{extra}"),
    S("Findings and complications", "Posterior capsule intact. No complications. Blood loss minimal. Operative time {minutes} min."),
    S("Plan", "To recovery in stable condition. Drops as ordered. Check tomorrow morning."),
  ],
  yag: [
    S("Procedure", "Nd:YAG laser capsulotomy, {eye} eye."),
    S("Anesthesia", "{anes}."),
    S("Description", "Contact lens placed. Central capsulotomy made with 42 shots at 1.8 mJ. Clear visual axis at the end."),
    S("Findings and complications", "No complications. Eye pressure 16 mmHg at 30 minutes."),
    S("Plan", "Home today. Check in 1 week."),
  ],
  slt: [
    S("Procedure", "Selective laser trabeculoplasty, {eye} eye."),
    S("Anesthesia", "{anes}."),
    S("Description", "Gonioscopy lens placed. 100 spots over 360 degrees at 0.8 to 1.0 mJ. Brimonidine given before and after."),
    S("Findings and complications", "No complications. Eye pressure 17 mmHg at 1 hour."),
    S("Plan", "Continue current drops. Pressure check in 6 weeks."),
  ],
  bleph: [
    S("Procedure", "Upper eyelid blepharoplasty, both upper lids."),
    S("Anesthesia", "{anes}. Local lidocaine with epinephrine."),
    S("Description", "Lid creases marked with the patient upright. Excess skin and a strip of orbicularis removed. Hemostasis with cautery. Closed with running 6-0 polypropylene."),
    S("Findings and complications", "No complications. Blood loss minimal. Operative time {minutes} min."),
    S("Plan", "Cold compresses for 48 hours. Sutures out in 1 week."),
  ],
  ptery: [
    S("Procedure", "Pterygium excision with conjunctival autograft, {eye} eye."),
    S("Anesthesia", "{anes}. Sub-conjunctival lidocaine."),
    S("Description", "Pterygium head dissected off the cornea and the body excised. Conjunctival graft harvested from the superior bulbar conjunctiva and secured with fibrin sealant."),
    S("Findings and complications", "No complications. Operative time {minutes} min."),
    S("Plan", "Steroid and antibiotic drops. Check in 1 week."),
  ],
};
const noteKey = (p: string) => (isCataract(p) ? "cataract" : /YAG/.test(p) ? "yag" : /SLT/.test(p) ? "slt" : /bleph/i.test(p) ? "bleph" : "ptery");

type Sup = { item: string; qty: number; unit: number };
const sup = (item: string, unit: number, qty = 1): Sup => ({ item, qty, unit });
const SUPPLIES: Record<string, Sup[]> = {
  cataract: [sup("Custom cataract pack", 78), sup("Phaco tip and sleeve", 32), sup("Viscoelastic, 0.85 mL", 46), sup("Intracameral moxifloxacin", 9), sup("Balanced salt solution, 500 mL", 11), sup("Dilating drops", 6)],
  yag: [sup("Laser contact lens (reprocessed)", 4), sup("Apraclonidine drop", 7)],
  slt: [sup("Gonioscopy lens (reprocessed)", 4), sup("Brimonidine drop", 6)],
  bleph: [sup("Oculoplastic pack", 64), sup("6-0 polypropylene suture", 14, 2), sup("Lidocaine with epinephrine", 8), sup("Cautery tip", 18)],
  ptery: [sup("Conjunctival surgery pack", 58), sup("Fibrin sealant", 210), sup("Mitomycin C", 34), sup("8-0 suture (backup)", 16)],
};
const PAYS: Record<string, number> = { cataract: 1105, yag: 260, slt: 265, bleph: 1140, ptery: 1300 };
/** Sample cost of an OR minute: staff, room and overhead. */
export const ROOM_MINUTE = 11;

export function cardFor(asc: AscData, surgeonId: string, procedure: string) {
  return asc.cards.find((c) => c.surgeonId === surgeonId && c.procedure === procedure) ?? asc.cards.find((c) => c.procedure === procedure);
}

export function caseCost(card: PrefCard, implantUnit?: number) {
  const supplies = card.supplies.reduce((s, x) => s + x.qty * x.unit, 0);
  const implant = implantUnit ?? card.implant?.unit ?? 0;
  const room = card.minutes * ROOM_MINUTE;
  return { supplies, implant, room, total: supplies + implant + room, margin: card.pays - (supplies + implant + room) };
}

/* ---------- op note ---------- */

export function draftOpNote(c: SurgCase, card: PrefCard | undefined): NoteSection[] {
  const tpl = card?.note ?? NOTES[noteKey(c.procedure)];
  const lens = c.implant ?? (c.plannedLens ? { model: c.plannedLens.model, power: c.plannedLens.power, lot: "(not scanned yet)" } : undefined);
  const minutes = c.times.pacu && c.times["in-or"] ? Math.max(6, Math.round((+new Date(c.times.pacu) - +new Date(c.times["in-or"])) / MIN)) : c.minutes;
  const fill = (t: string) => t
    .replace(/\{eye\}/g, c.eye === "Both" ? "both" : c.eye.toLowerCase())
    .replace(/\{anes\}/g, c.anesthesia === "Topical" ? "Topical" : `${c.anesthesia}, ${c.anesthetist}`)
    .replace(/\{lens\}/g, lens?.model ?? "Lens")
    .replace(/\{power\}/g, lens?.power ?? "")
    .replace(/\{lot\}/g, lens?.lot ?? "")
    .replace(/\{minutes\}/g, String(minutes))
    .replace(/\{extra\}/g, /complex/i.test(c.procedure) ? " Small pupil from tamsulosin use; pupil expansion ring placed and removed at the end." : "");
  const dx = caseDx(c);
  return [S("Pre-op diagnosis", `${dx.label} (${dx.code})`), ...tpl.map((s) => S(s.title, fill(s.body)))];
}

/* ---------- facility claim ---------- */

export interface ClaimLine { rev?: string; code: string; desc: string; amount: number; note?: string }
export function facilityClaim(c: SurgCase, p: Patient | undefined, billed: number) {
  const medicare = /medicare/i.test(p?.payer ?? "");
  const mod = eyeMod(c.eye);
  const lines: ClaimLine[] = [];
  const form = medicare ? "837P (CMS-1500), ASC facility fee" : "837I (UB-04), facility claim";
  if (medicare) {
    lines.push({ code: `${c.cpt}-${mod}`, desc: c.procedure, amount: billed, note: isCataract(c.procedure) ? "Standard lens is packaged into the facility rate" : undefined });
  } else {
    lines.push({ rev: "0360", code: `${c.cpt}-${mod}`, desc: `OR services, ${c.procedure.toLowerCase()}`, amount: billed });
    if (isCataract(c.procedure)) lines.push({ rev: "0278", code: "V2632", desc: "Posterior chamber lens", amount: 310 });
    lines.push({ rev: "0250", code: "", desc: "Pharmacy", amount: 85 });
  }
  const premium = c.plannedLens?.premium;
  return { form, medicare, lines, total: lines.reduce((s, l) => s + l.amount, 0), premium, dx: caseDx(c) };
}

/* ---------- scheduling ---------- */

/** First gap in a surgeon's day long enough for the case, inside their block. */
export function freeSlot(data: PracticeData, surgeonId: string, minutes: number, day: Date): Date | null {
  const d0 = new Date(day); d0.setHours(0, 0, 0, 0);
  const busy = data.appointments
    .filter((a) => a.providerId === surgeonId && a.status !== "cancelled" && new Date(a.start).toDateString() === d0.toDateString())
    .map((a) => { const s = (+new Date(a.start) - +d0) / MIN; return [s, s + a.minutes] as const; })
    .sort((a, b) => a[0] - b[0]);
  const nowMin = d0.toDateString() === new Date().toDateString() ? new Date().getHours() * 60 + new Date().getMinutes() + 60 : 0;
  for (let t = Math.max(7 * 60 + 30, Math.ceil(nowMin / 5) * 5); t + minutes <= 17 * 60; t += 5) {
    if (t < 13 * 60 && t + minutes > 12 * 60) { t = 13 * 60 - 5; continue; }
    if (!busy.some(([s, e]) => t < e && t + minutes > s)) return new Date(d0.getTime() + t * MIN);
  }
  return null;
}

export function blankDocs(procedure: string): CaseDoc[] {
  const d: CaseDoc[] = [
    { key: "hp", label: "History and physical", status: "missing" },
    { key: "consent", label: "Surgical consent", status: "missing" },
    { key: "questionnaire", label: "Health questionnaire", status: "missing" },
    { key: "meds", label: "Home medication list", status: "missing" },
  ];
  if (isCataract(procedure)) d.splice(2, 0, { key: "biometry", label: "Biometry and lens choice", status: "missing" });
  return d;
}

export const missingDocs = (c: SurgCase) => c.docs.filter((d) => d.status !== "done");

/* ---------- sample data ---------- */

const IMPLANTS: Omit<ImplantStock, "id" | "nextExpiry">[] = [
  { item: "Monofocal acrylic lens", onHand: 46, par: 40, unit: 165 },
  { item: "Toric lens, T3", onHand: 5, par: 8, unit: 395 },
  { item: "Toric lens, T4", onHand: 4, par: 4, unit: 395 },
  { item: "Extended depth of focus lens", onHand: 6, par: 6, unit: 520 },
  { item: "3-piece lens (sulcus backup)", onHand: 7, par: 6, unit: 140 },
  { item: "Pupil expansion ring", onHand: 3, par: 10, unit: 98 },
  { item: "Capsular tension ring", onHand: 7, par: 6, unit: 74 },
];
const ANES = ["Dana Whitcomb, CRNA", "Dr. Raj Venkat, anesthesiologist"];

export function buildAsc(data: PracticeData, r: () => number): AscData {
  const now = Date.now();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const iso = (t: number) => new Date(t).toISOString();

  const cards: PrefCard[] = [];
  for (const prov of data.providers) {
    const procs = [...new Set(data.appointments.filter((a) => a.providerId === prov.id).map((a) => a.type))];
    for (const proc of procs) {
      const vt = data.visitTypes.find((v) => v.name === proc)!;
      const k = noteKey(proc);
      const supplies = SUPPLIES[k].map((s) => ({ ...s }));
      if (/complex/i.test(proc)) supplies.push(sup("Pupil expansion ring", 98));
      cards.push({
        id: `pc-${prov.id}-${k}${/complex/i.test(proc) ? "x" : ""}`, surgeonId: prov.id, procedure: proc, cpt: vt.codes[0], minutes: vt.minutes,
        anesthesia: k === "cataract" ? "MAC" : k === "yag" || k === "slt" ? "Topical" : "Local with MAC",
        supplies, implant: k === "cataract" ? { item: "Monofocal acrylic lens", unit: 165 } : undefined,
        drugs: k === "cataract" ? ["Tropicamide and phenylephrine drops", "Intracameral lidocaine 1%", "Intracameral moxifloxacin"] : k === "yag" || k === "slt" ? ["Proparacaine drops", k === "slt" ? "Brimonidine 0.2%" : "Apraclonidine 0.5%"] : ["Lidocaine 1% with epinephrine", "Ophthalmic antibiotic ointment"],
        note: NOTES[k], pays: PAYS[k], updatedAt: iso(now - int(3, 60) * DAY),
      });
    }
  }

  const implants: ImplantStock[] = IMPLANTS.map((x, i) => ({ ...x, id: `imp${i + 1}`, nextExpiry: iso(today.getTime() + int(40, 400) * DAY) }));

  // Eyes for every cataract case, oldest first: a patient's second case is the other eye.
  const eyeOf = new Map<string, "Right" | "Left">();
  const firstOf = new Map<string, string>();
  const seen = new Map<string, { eye: "Right" | "Left"; start: string }>();
  for (const a of [...data.appointments].filter((x) => isCataract(x.type) && x.status !== "no-show" && x.status !== "cancelled").sort((x, y) => x.start.localeCompare(y.start))) {
    const p = data.patients.find((x) => x.id === a.patientId)!;
    const prev = seen.get(p.id);
    const eye = prev ? (prev.eye === "Right" ? "Left" : "Right") : p.problems.some((x) => x.code === "H25.12") && !p.problems.some((x) => x.code === "H25.11") ? "Left" : p.problems.some((x) => x.code === "H25.11") || r() < 0.55 ? "Right" : "Left";
    eyeOf.set(a.id, eye);
    if (prev) firstOf.set(a.id, prev.start);
    seen.set(p.id, { eye, start: a.start });
  }
  const codes = new Set<string>();
  const cases: SurgCase[] = [];
  const appts = data.appointments
    .filter((a) => a.status !== "no-show" && a.status !== "cancelled" && +new Date(a.start) >= today.getTime() - 2 * DAY)
    .sort((a, b) => a.start.localeCompare(b.start));
  for (const a of appts) {
    const p = data.patients.find((x) => x.id === a.patientId)!;
    const startT = +new Date(a.start);
    const dayOff = Math.round((new Date(a.start).setHours(0, 0, 0, 0) - today.getTime()) / DAY);
    const cat = isCataract(a.type);
    const eye: SurgCase["eye"] = /bleph|SLT/i.test(a.type) ? "Both" : eyeOf.get(a.id) ?? (r() < 0.5 ? "Right" : "Left");
    let code = ""; do { code = String(int(1000, 9999)); } while (codes.has(code)); codes.add(code);
    const k = noteKey(a.type);
    const toric = cat && r() < 0.3, edof = cat && !toric && r() < 0.12;
    const c: SurgCase = {
      id: `case-${a.id}`, apptId: a.id, patientId: p.id, surgeonId: a.providerId, procedure: a.type, cpt: data.visitTypes.find((v) => v.name === a.type)?.codes[0] ?? "",
      eye, room: a.room ?? "OR 1", start: a.start, minutes: a.minutes, stage: "booked", times: {},
      anesthesia: k === "cataract" ? "MAC" : k === "yag" || k === "slt" ? "Topical" : "Local with MAC", anesthetist: ANES[int(0, 1)],
      docs: blankDocs(a.type), code,
      plannedLens: cat ? { model: toric ? "Toric lens, T3" : edof ? "Extended depth of focus lens" : "Monofocal acrylic lens", power: `+${(18 + int(0, 11) * 0.5).toFixed(1)} D`, premium: toric ? 1250 : edof ? 2400 : undefined } : undefined,
    };
    if (firstOf.has(a.id)) c.firstEyeOn = firstOf.get(a.id);
    // Paperwork: everything is in for today and earlier; later cases still have gaps for the team to chase.
    const gap = dayOff <= 0 ? 0 : dayOff <= 3 ? 0.18 : 0.42;
    for (const d of c.docs) {
      if (r() >= gap) { d.status = "done"; d.at = iso(startT - int(2, 12) * DAY); }
      if (d.key === "questionnaire" && c.firstEyeOn) { d.status = "done"; d.note = "Reused from the first eye. Nurse call to confirm changes."; }
      if (d.key === "biometry" && d.status === "done") d.note = `${c.plannedLens!.model}, ${c.plannedLens!.power}`;
    }
    // Where the patient is right now.
    const end = startT + a.minutes * MIN;
    const preT = startT - 45 * MIN;
    if (a.status === "done") c.stage = now - end < 40 * MIN && dayOff === 0 ? "pacu" : "discharged";
    else if (a.status === "in-room") c.stage = "in-or";
    else if (a.status === "checked-in") c.stage = "pre-op";
    if (c.stage !== "booked") {
      c.times["pre-op"] = iso(preT);
      c.medsVerifiedAt = iso(preT + 12 * MIN);
    }
    if (c.stage === "in-or" || c.stage === "pacu" || c.stage === "discharged") {
      c.times["in-or"] = iso(startT);
      c.timeOutAt = iso(startT + 2 * MIN);
      if (cat && (c.stage !== "in-or" || now - startT > 8 * MIN)) {
        c.implant = { model: c.plannedLens!.model, power: c.plannedLens!.power, lot: `L${24 + int(0, 1)}-${int(10000, 99999)}`, serial: String(int(10000000, 99999999)), expires: iso(now + int(200, 700) * DAY), at: iso(startT + 9 * MIN) };
      }
    }
    if (c.stage === "pacu" || c.stage === "discharged") c.times.pacu = iso(end);
    if (c.stage === "discharged") {
      c.times.discharged = iso(end + int(28, 45) * MIN);
      c.opNote = { sections: [], signedAt: iso(end + 6 * MIN), signedBy: data.providers.find((x) => x.id === a.providerId)?.name };
      c.claim = dayOff < 0 ? "submitted" : "ready";
    }
    cases.push(c);
  }
  // The last two cases out today still need the surgeon's signature, so the op note to claim handoff has something to show.
  const todaysDone = cases.filter((c) => c.stage === "discharged" && new Date(c.start).toDateString() === today.toDateString()).sort((a, b) => b.start.localeCompare(a.start));
  for (const c of todaysDone.slice(0, 2)) { c.opNote = undefined; c.claim = "waiting"; }
  for (const c of cases.filter((x) => x.stage === "pacu")) c.claim = "waiting";
  // The hero patient is ready for pre-op with every document in.
  const hero = cases.find((c) => c.patientId === "pt5" && c.stage !== "discharged");
  if (hero) {
    hero.eye = "Right"; hero.plannedLens = { model: "Toric lens, T3", power: "+21.0 D", premium: 1250 }; hero.firstEyeOn = undefined;
    hero.docs.forEach((d) => { d.status = "done"; d.at = iso(+new Date(hero.start) - 6 * DAY); d.note = d.key === "biometry" ? "Toric lens, T3, +21.0 D" : undefined; });
  }

  return {
    rooms: [
      { name: "OR 1", surgeonId: "p1", note: "Cataract block, 7:30 to 5:00" },
      { name: "OR 2", surgeonId: "p2", note: "Cataract and glaucoma block, 7:30 to 5:00" },
      { name: "Procedure 1", surgeonId: "p3", note: "Oculoplastics and laser, 8:00 to 5:00" },
      { name: "Procedure 2", note: "Open block. Released to the waitlist 72 hours ahead." },
    ],
    cases, cards, implants,
  };
}
