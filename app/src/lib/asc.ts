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

type Kind = "scope" | "acl" | "cuff" | "tka" | "tha" | "ctr" | "trigger" | EyeKind;
type EyeKind = "cataract" | "yag" | "slt" | "bleph" | "ptery";
const EYE: Kind[] = ["cataract", "yag", "slt", "bleph", "ptery"];
/** Clinic visits on a surgery center's calendar: they aren't cases, so they stay off the case board. */
export const isClinicVisit = (type: string) => /evaluation|follow-up/i.test(type);
export function kindOf(procedure: string): Kind {
  if (/cataract/i.test(procedure)) return "cataract";
  if (/YAG/.test(procedure)) return "yag";
  if (/SLT/.test(procedure)) return "slt";
  if (/blepharoplasty/i.test(procedure)) return "bleph";
  if (/pterygium/i.test(procedure)) return "ptery";
  if (/ACL/i.test(procedure)) return "acl";
  if (/rotator cuff/i.test(procedure)) return "cuff";
  if (/knee replacement/i.test(procedure)) return "tka";
  if (/hip replacement/i.test(procedure)) return "tha";
  if (/carpal tunnel/i.test(procedure)) return "ctr";
  if (/trigger finger/i.test(procedure)) return "trigger";
  return "scope";
}
/** Cases that need an implant planned from imaging before the day of surgery. */
export const needsImplant = (procedure: string) => ["acl", "cuff", "tka", "tha", "cataract"].includes(kindOf(procedure));
/** Cases a patient often has on both sides, a few weeks apart. */
export const twoSided = (procedure: string) => ["tka", "ctr", "cataract"].includes(kindOf(procedure));
/** CPT laterality modifier. A trigger finger is coded to the digit: F7 right middle finger, F2 left middle finger. */
export const sideMod = (c: Pick<SurgCase, "procedure" | "side">) =>
  kindOf(c.procedure) === "trigger" ? (c.side === "Left" ? "F2" : "F7") : c.side === "Right" ? "RT" : c.side === "Left" ? "LT" : "50";
/** The body part a case is on, for "right knee", "left wrist" and the like. */
export const partOf = (procedure: string) => ({ scope: "knee", acl: "knee", tka: "knee", cuff: "shoulder", tha: "hip", ctr: "wrist", trigger: "middle finger", cataract: "eye", yag: "eye", slt: "eye", bleph: "upper eyelid", ptery: "eye" } as const)[kindOf(procedure)];
const isEye = (procedure: string) => EYE.includes(kindOf(procedure));
/** "Second eye" at an eye center, "Second side" everywhere else. */
export const secondLabel = (procedure: string) => (isEye(procedure) ? "Second eye" : "Second side");
/** Lenses beyond the standard monofocal need their own planning and stock, so the board tags them. */
export const lensTag = (c: Pick<SurgCase, "procedure" | "plannedImplant">) => (kindOf(c.procedure) === "cataract" && c.plannedImplant && !/monofocal/i.test(c.plannedImplant.model) ? c.plannedImplant.model.split(",")[0] : null);
/** Lasers are done with numbing drops and no anesthesia provider. */
export const anesthesiaBy = (c: Pick<SurgCase, "anesthesia" | "anesthetist">) => (c.anesthesia === "Topical" ? "Topical anesthesia" : `${c.anesthesia}, ${c.anesthetist}`);
export const siteLabel = (c: Pick<SurgCase, "procedure" | "side">) => `${c.side === "Both" ? "both" : c.side.toLowerCase()} ${partOf(c.procedure)}${c.side === "Both" ? "s" : ""}`;

/** Diagnosis that goes on the claim and the op note, by procedure and side. */
export function caseDx(c: Pick<SurgCase, "procedure" | "side">): { code: string; label: string } {
  const r = c.side !== "Left";
  switch (kindOf(c.procedure)) {
    case "cataract": return r ? { code: "H25.11", label: "Age-related nuclear cataract, right eye" } : { code: "H25.12", label: "Age-related nuclear cataract, left eye" };
    case "yag": return r ? { code: "H26.491", label: "Other secondary cataract, right eye" } : { code: "H26.492", label: "Other secondary cataract, left eye" };
    case "slt": return { code: "H40.1131", label: "Primary open-angle glaucoma, bilateral, mild stage" };
    case "bleph": return { code: "H02.831, H02.834", label: "Dermatochalasis of both upper eyelids" };
    case "ptery": return r ? { code: "H11.051", label: "Peripheral pterygium, progressive, right eye" } : { code: "H11.052", label: "Peripheral pterygium, progressive, left eye" };
    case "scope": return r ? { code: "S83.241A", label: "Other tear of medial meniscus, current injury, right knee, initial encounter" } : { code: "S83.242A", label: "Other tear of medial meniscus, current injury, left knee, initial encounter" };
    case "acl": return r ? { code: "S83.511A", label: "Sprain of anterior cruciate ligament of right knee, initial encounter" } : { code: "S83.512A", label: "Sprain of anterior cruciate ligament of left knee, initial encounter" };
    case "cuff": return r ? { code: "M75.121", label: "Complete rotator cuff tear or rupture of right shoulder, not specified as traumatic" } : { code: "M75.122", label: "Complete rotator cuff tear or rupture of left shoulder, not specified as traumatic" };
    case "tka": return r ? { code: "M17.11", label: "Unilateral primary osteoarthritis, right knee" } : { code: "M17.12", label: "Unilateral primary osteoarthritis, left knee" };
    case "tha": return r ? { code: "M16.11", label: "Unilateral primary osteoarthritis, right hip" } : { code: "M16.12", label: "Unilateral primary osteoarthritis, left hip" };
    case "ctr": return r ? { code: "G56.01", label: "Carpal tunnel syndrome, right upper limb" } : { code: "G56.02", label: "Carpal tunnel syndrome, left upper limb" };
    default: return r ? { code: "M65.331", label: "Trigger finger, right middle finger" } : { code: "M65.332", label: "Trigger finger, left middle finger" };
  }
}

const S = (title: string, body: string): NoteSection => ({ title, body });
const NOTES: Record<Kind, NoteSection[]> = {
  cataract: [
    S("Procedure", "Phacoemulsification of cataract with posterior chamber intraocular lens implant, {side} eye."),
    S("Anesthesia", "{anes}. Topical and intracameral lidocaine."),
    S("Implant", "{implant}, {size}, lot {lot}."),
    S("Description", "Patient identified and the {side} eye confirmed at time-out. Clear corneal incision and paracentesis. Viscoelastic placed.{extra} Continuous curvilinear capsulorhexis, hydrodissection and phacoemulsification of the nucleus. Cortex removed with irrigation and aspiration. Lens placed in the capsular bag and centered.{toric} Viscoelastic removed. Intracameral moxifloxacin given. Wounds watertight."),
    S("Findings and complications", "Posterior capsule intact. No complications. Blood loss minimal. Operative time {minutes} min."),
    S("Plan", "Clear shield tonight. Antibiotic, steroid and anti-inflammatory drops as ordered. Post-op check tomorrow."),
  ],
  yag: [
    S("Procedure", "Nd:YAG laser posterior capsulotomy, {side} eye."),
    S("Anesthesia", "{anes}."),
    S("Description", "Patient identified and the {side} eye confirmed at time-out. Contact lens placed. Central capsulotomy made with 24 shots at 1.8 mJ. Clear visual axis at the end."),
    S("Findings and complications", "No complications. Eye pressure 16 mmHg at 30 minutes."),
    S("Plan", "Home today. Return precautions for flashes, floaters or a curtain in the vision. Check in 2 weeks."),
  ],
  slt: [
    S("Procedure", "Selective laser trabeculoplasty, {side} eyes."),
    S("Anesthesia", "{anes}."),
    S("Description", "Patient identified and {side} eyes confirmed at time-out. Gonioscopy lens placed. 100 spots over 360 degrees in each eye at 0.8 to 1.0 mJ. Brimonidine given before and after."),
    S("Findings and complications", "No complications. Eye pressure 17 mmHg right and 16 mmHg left at 1 hour."),
    S("Plan", "Continue current drops. Pressure check in 6 weeks."),
  ],
  bleph: [
    S("Procedure", "Upper eyelid blepharoplasty, {side} upper eyelids."),
    S("Anesthesia", "{anes}. Local lidocaine with epinephrine."),
    S("Description", "Patient identified and {side} upper eyelids confirmed at time-out. Lid creases marked with the patient upright. Excess skin and a strip of orbicularis removed. Hemostasis with cautery. Closed with running 6-0 polypropylene."),
    S("Findings and complications", "No complications. Blood loss minimal. Operative time {minutes} min."),
    S("Plan", "Cold compresses for 48 hours. Antibiotic ointment. Sutures out in 1 week."),
  ],
  ptery: [
    S("Procedure", "Pterygium excision with conjunctival autograft, {side} eye."),
    S("Anesthesia", "{anes}. Subconjunctival lidocaine."),
    S("Description", "Patient identified and the {side} eye confirmed at time-out. Pterygium head dissected off the cornea and the body excised. Conjunctival graft harvested from the superior bulbar conjunctiva and secured with fibrin sealant."),
    S("Findings and complications", "Graft flat and in place. No complications. Operative time {minutes} min."),
    S("Plan", "Steroid and antibiotic drops. Check in 1 week."),
  ],
  scope: [
    S("Procedure", "Arthroscopic partial medial meniscectomy, {side} knee."),
    S("Anesthesia", "{anes}. Local anesthetic in the portals."),
    S("Description", "Patient identified and the {side} knee confirmed at time-out. Thigh tourniquet not inflated. Standard anterolateral and anteromedial portals. Diagnostic arthroscopy: patellofemoral joint with grade 2 chondral change, lateral compartment normal, ACL intact. Complex tear of the posterior horn of the medial meniscus trimmed back to a stable rim with biter and shaver. Portals closed with nylon."),
    S("Findings and complications", "Stable meniscal rim at the end. No complications. Blood loss minimal. Operative time {minutes} min."),
    S("Plan", "Weight bearing as tolerated. Ice and elevation. Physical therapy in 1 week. Post-op check in 2 weeks."),
  ],
  acl: [
    S("Procedure", "Arthroscopic anterior cruciate ligament reconstruction, {side} knee, with hamstring autograft."),
    S("Anesthesia", "{anes}."),
    S("Implant", "{implant}, {size}, lot {lot}."),
    S("Description", "Patient identified and the {side} knee confirmed at time-out. Exam under anesthesia: 2+ Lachman, positive pivot shift. Semitendinosus and gracilis harvested and prepared as a quadrupled graft. Femoral tunnel drilled through the anteromedial portal, tibial tunnel at the native footprint. Graft passed, fixed with a suspensory button on the femur and an interference screw on the tibia in 20 degrees of flexion."),
    S("Findings and complications", "Stable Lachman with a firm end point at the end. No complications. Operative time {minutes} min."),
    S("Plan", "Hinged brace locked in extension for walking. Crutches, weight bearing as tolerated. Physical therapy on day 3. Aspirin 81 mg twice a day for 4 weeks."),
  ],
  cuff: [
    S("Procedure", "Arthroscopic rotator cuff repair, {side} shoulder, double row."),
    S("Anesthesia", "{anes}."),
    S("Implant", "{implant}, {size}, lot {lot}."),
    S("Description", "Patient identified and the {side} shoulder confirmed at time-out. Beach chair position. Full-thickness supraspinatus tear, 2.5 cm, retracted to the top of the humeral head. Subacromial bursectomy and acromioplasty. Footprint prepared. Two medial anchors and two lateral row anchors placed and the tendon reduced to the footprint."),
    S("Findings and complications", "Watertight repair with the arm at the side. No complications. Operative time {minutes} min."),
    S("Plan", "Sling with abduction pillow for 6 weeks. Pendulum exercises only. Physical therapy in 1 week. Post-op check in 2 weeks."),
  ],
  tka: [
    S("Procedure", "Total knee arthroplasty, {side} knee, cemented."),
    S("Anesthesia", "{anes}."),
    S("Implant", "{implant}, {size}, lot {lot}."),
    S("Description", "Patient identified and the {side} knee confirmed at time-out. Medial parapatellar approach. Tricompartmental arthritis, worst medially. Distal femoral and proximal tibial cuts with balanced flexion and extension gaps. Trials showed full extension and stable ligaments. Components cemented and the patella resurfaced. Tranexamic acid given. Layered closure."),
    S("Findings and complications", "Full extension, flexion to 120 degrees on the table. No complications. Blood loss 150 mL. Operative time {minutes} min."),
    S("Plan", "Physical therapy walks the patient in recovery. Home today once walking and voiding. Aspirin 81 mg twice a day for 4 weeks. Post-op check in 2 weeks."),
  ],
  tha: [
    S("Procedure", "Total hip arthroplasty, {side} hip, direct anterior approach, cementless."),
    S("Anesthesia", "{anes}."),
    S("Implant", "{implant}, {size}, lot {lot}."),
    S("Description", "Patient identified and the {side} hip confirmed at time-out. Direct anterior approach. Femoral neck cut and head removed. Acetabulum reamed and the cup impacted at 40 degrees of inclination. Femur broached and the stem placed. Leg lengths and offset checked with fluoroscopy. Stable through full range of motion."),
    S("Findings and complications", "No complications. Blood loss 250 mL. Operative time {minutes} min."),
    S("Plan", "Walking with physical therapy in recovery. Home today once cleared. Aspirin 81 mg twice a day for 4 weeks. Post-op check in 2 weeks."),
  ],
  ctr: [
    S("Procedure", "Open carpal tunnel release, {side} wrist."),
    S("Anesthesia", "{anes}. Local lidocaine and bupivacaine."),
    S("Description", "Patient identified and the {side} wrist confirmed at time-out. Forearm tourniquet. Longitudinal palmar incision in line with the radial border of the ring finger. Transverse carpal ligament fully released under direct vision. Median nerve flattened and hyperemic, no mass. Closed with nylon."),
    S("Findings and complications", "Complete release. No complications. Operative time {minutes} min."),
    S("Plan", "Soft dressing. Move the fingers right away. Sutures out in 10 to 14 days."),
  ],
  trigger: [
    S("Procedure", "A1 pulley release, {side}."),
    S("Anesthesia", "{anes}. Local lidocaine."),
    S("Description", "Patient identified and the {side} confirmed at time-out. Transverse incision over the A1 pulley. Pulley released under direct vision with the neurovascular bundles protected. Full active flexion and extension without triggering."),
    S("Findings and complications", "No complications. Operative time {minutes} min."),
    S("Plan", "Soft dressing. Move the finger right away. Sutures out in 10 to 14 days."),
  ],
};

type Sup = { item: string; qty: number; unit: number };
const sup = (item: string, unit: number, qty = 1): Sup => ({ item, qty, unit });
const SUPPLIES: Record<Kind, Sup[]> = {
  cataract: [sup("Phaco pack", 95), sup("Viscoelastic, 0.85 mL", 42), sup("Intracameral moxifloxacin", 12), sup("Balanced salt solution, 500 mL", 11), sup("Dilating drops", 6)],
  yag: [sup("Laser contact lens (reprocessed)", 4), sup("Apraclonidine drop", 7)],
  slt: [sup("Gonioscopy lens (reprocessed)", 4), sup("Brimonidine drop", 6)],
  bleph: [sup("Oculoplastic pack", 64), sup("6-0 polypropylene suture", 14, 2), sup("Lidocaine with epinephrine", 8), sup("Cautery tip", 18)],
  ptery: [sup("Conjunctival surgery pack", 58), sup("Fibrin sealant", 210), sup("8-0 suture (backup)", 16)],
  scope: [sup("Knee arthroscopy pack", 96), sup("Shaver blade", 165), sup("Radiofrequency wand", 210), sup("Arthroscopy fluid, 3 L", 14, 4)],
  acl: [sup("Knee arthroscopy pack", 96), sup("Shaver blade", 165), sup("ACL guide and reamer set (single use)", 340), sup("Arthroscopy fluid, 3 L", 14, 6), sup("Hinged knee brace", 145)],
  cuff: [sup("Shoulder arthroscopy pack", 110), sup("Shaver blade", 165), sup("Radiofrequency wand", 210), sup("Arthroscopy fluid, 3 L", 14, 8), sup("Sling with abduction pillow", 85)],
  tka: [sup("Total joint pack", 240), sup("Bone cement, 2 bags", 165, 2), sup("Saw blades", 95, 2), sup("Pulsed lavage", 78), sup("Tranexamic acid, 1 g", 12)],
  tha: [sup("Total joint pack", 240), sup("Saw blade", 95), sup("Acetabular reamers (single use)", 420), sup("Tranexamic acid, 1 g", 12)],
  ctr: [sup("Hand pack", 62), sup("Forearm tourniquet cuff", 18), sup("4-0 nylon suture", 9, 2), sup("Lidocaine and bupivacaine", 8)],
  trigger: [sup("Hand pack", 62), sup("4-0 nylon suture", 9), sup("Lidocaine 1%", 4)],
};
const IMPLANT_OF: Partial<Record<Kind, { item: string; unit: number }>> = {
  acl: { item: "ACL fixation (button and interference screw)", unit: 720 },
  cuff: { item: "Suture anchors, 4", unit: 1480 },
  tka: { item: "Total knee system, cemented", unit: 4200 },
  tha: { item: "Total hip system, cementless", unit: 4650 },
  cataract: { item: "Monofocal acrylic lens", unit: 165 },
};
const ANESTHESIA: Record<Kind, SurgCase["anesthesia"]> = { scope: "General", acl: "General with nerve block", cuff: "General with nerve block", tka: "Spinal with nerve block", tha: "Spinal with nerve block", ctr: "Local with MAC", trigger: "Local with MAC", cataract: "MAC", yag: "Topical", slt: "Topical", bleph: "Local with MAC", ptery: "Local with MAC" };
const DRUGS: Record<Kind, string[]> = {
  scope: ["Cefazolin 2 g IV", "Bupivacaine 0.5% in the portals"],
  acl: ["Cefazolin 2 g IV", "Adductor canal block, ropivacaine", "Dexamethasone 8 mg IV"],
  cuff: ["Cefazolin 2 g IV", "Interscalene block, ropivacaine", "Dexamethasone 8 mg IV"],
  tka: ["Cefazolin 2 g IV", "Tranexamic acid 1 g IV", "Adductor canal block, ropivacaine", "Periarticular injection"],
  tha: ["Cefazolin 2 g IV", "Tranexamic acid 1 g IV", "Dexamethasone 8 mg IV"],
  ctr: ["Lidocaine 1% and bupivacaine 0.5%", "Cefazolin 2 g IV"],
  trigger: ["Lidocaine 1%"],
  cataract: ["Tropicamide and phenylephrine drops", "Intracameral lidocaine 1%", "Intracameral moxifloxacin"],
  yag: ["Proparacaine drops", "Apraclonidine 0.5%"],
  slt: ["Proparacaine drops", "Brimonidine 0.2%"],
  bleph: ["Lidocaine 1% with epinephrine", "Erythromycin ophthalmic ointment"],
  ptery: ["Lidocaine 1% with epinephrine", "Moxifloxacin 0.5% drops"],
};
/** Sample facility payments, close to the Medicare ASC rates. Joint replacement rates include the implant. */
const PAYS: Record<Kind, number> = { scope: 1520, acl: 4680, cuff: 4390, tka: 10450, tha: 10720, ctr: 1180, trigger: 1040, cataract: 1105, yag: 260, slt: 265, bleph: 1140, ptery: 1300 };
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
  const tpl = card?.note ?? NOTES[kindOf(c.procedure)];
  const imp = c.implant ?? (c.plannedImplant ? { model: c.plannedImplant.model, size: c.plannedImplant.size, lot: "(not scanned yet)" } : undefined);
  const minutes = c.times.pacu && c.times["in-or"] ? Math.max(6, Math.round((+new Date(c.times.pacu) - +new Date(c.times["in-or"])) / MIN)) : c.minutes;
  const side = kindOf(c.procedure) === "trigger" ? siteLabel(c) : c.side === "Both" ? "both" : c.side.toLowerCase();
  const fill = (t: string) => t
    .replace(/\{side\}/g, side)
    .replace(/\{anes\}/g, anesthesiaBy(c))
    .replace(/\{extra\}/g, /complex/i.test(c.procedure) ? " The pupil dilated poorly, so a pupil expansion ring was placed and removed at the end." : "")
    .replace(/\{toric\}/g, /toric/i.test(imp?.model ?? "") ? " Toric marks aligned to the planned axis." : "")
    .replace(/\{implant\}/g, imp?.model ?? "Implant")
    .replace(/\{size\}/g, imp?.size ?? "")
    .replace(/\{lot\}/g, imp?.lot ?? "")
    .replace(/\{minutes\}/g, String(minutes));
  const dx = caseDx(c);
  return [S("Pre-op diagnosis", `${dx.label} (${dx.code})`), ...tpl.map((s) => S(s.title, fill(s.body)))];
}

/* ---------- facility claim ---------- */

export interface ClaimLine { rev?: string; code: string; desc: string; amount: number; note?: string }
export function facilityClaim(c: SurgCase, p: Patient | undefined, billed: number) {
  const medicare = /medicare/i.test(p?.payer ?? "");
  const mod = sideMod(c);
  const k = kindOf(c.procedure);
  const lines: ClaimLine[] = [];
  const form = medicare ? "837P (CMS-1500), ASC facility fee" : "837I (UB-04), facility claim";
  if (medicare) {
    lines.push({ code: `${c.cpt}-${mod}`, desc: c.procedure, amount: billed, note: k === "cataract" ? "The standard lens is packaged into the facility rate" : k === "tka" || k === "tha" ? "Device-intensive procedure: the implant is packaged into the facility rate" : undefined });
  } else {
    lines.push({ rev: "0360", code: `${c.cpt}-${mod}`, desc: `OR services, ${c.procedure.toLowerCase()}`, amount: billed });
    const imp = IMPLANT_OF[k];
    if (imp) lines.push({ rev: k === "cataract" ? "0276" : "0278", code: k === "cataract" ? "V2632" : "", desc: k === "cataract" ? "Intraocular lens, posterior chamber" : `Implants: ${imp.item.toLowerCase()}, billed at invoice`, amount: Math.round(imp.unit * 1.25), note: "Implant carve-out under the payer contract" });
    lines.push({ rev: "0250", code: "", desc: "Pharmacy", amount: k === "ctr" || k === "trigger" || k === "yag" || k === "slt" ? 45 : isEye(c.procedure) ? 85 : 140 });
  }
  return { form, medicare, lines, total: lines.reduce((s, l) => s + l.amount, 0), dx: caseDx(c) };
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
  if (needsImplant(procedure)) d.splice(2, 0, { key: "imaging", label: kindOf(procedure) === "cataract" ? "Biometry and lens choice" : "Imaging and implant plan", status: "missing" });
  return d;
}

export const missingDocs = (c: SurgCase) => c.docs.filter((d) => d.status !== "done");

/* ---------- sample data ---------- */

const IMPLANTS: Omit<ImplantStock, "id" | "nextExpiry">[] = [
  { item: "Total knee system, cemented", onHand: 9, par: 8, unit: 4200 },
  { item: "Total hip system, cementless", onHand: 4, par: 6, unit: 4650 },
  { item: "Suture anchors, 4", onHand: 14, par: 12, unit: 1480 },
  { item: "ACL fixation (button and interference screw)", onHand: 6, par: 6, unit: 720 },
  { item: "Allograft tendon (backup)", onHand: 2, par: 3, unit: 1950 },
  { item: "Patellar button, cemented", onHand: 11, par: 8, unit: 380 },
  { item: "Bone cement, 40 g", onHand: 30, par: 24, unit: 82 },
];
const EYE_IMPLANTS: Omit<ImplantStock, "id" | "nextExpiry">[] = [
  { item: "Monofocal acrylic lens", onHand: 46, par: 40, unit: 165 },
  { item: "Toric lens, T3", onHand: 5, par: 8, unit: 395 },
  { item: "Toric lens, T4", onHand: 4, par: 4, unit: 395 },
  { item: "Extended depth of focus lens", onHand: 6, par: 6, unit: 520 },
  { item: "3-piece lens (sulcus backup)", onHand: 7, par: 6, unit: 140 },
  { item: "Pupil expansion ring", onHand: 3, par: 10, unit: 98 },
  { item: "Capsular tension ring", onHand: 7, par: 6, unit: 74 },
];
const ANES = ["Dana Whitcomb, CRNA", "Dr. Raj Venkat, anesthesiologist"];
const SIZES: Record<string, (int: (a: number, b: number) => number) => string> = {
  acl: (int) => `hamstring autograft, ${8 + int(0, 2) * 0.5} mm`,
  cuff: () => "2 medial and 2 lateral row, 4.75 mm",
  tka: (int) => { const f = int(3, 7); return `femur ${f}, tibia ${Math.max(2, f - int(0, 1))}, ${[9, 10, 11, 12][int(0, 3)]} mm insert`; },
  tha: (int) => `stem ${int(4, 9)}, cup ${[50, 52, 54, 56, 58][int(0, 4)]} mm, 36 mm head`,
};

/** A sample lens: mostly monofocal, some toric for astigmatism, a few extended depth of focus. */
function planLens(int: (a: number, b: number) => number): { model: string; size: string } {
  const x = int(1, 20);
  return { model: x <= 5 ? "Toric lens, T3" : x === 6 ? "Toric lens, T4" : x === 7 ? "Extended depth of focus lens" : "Monofocal acrylic lens", size: `+${(18 + int(0, 11) * 0.5).toFixed(1)} D` };
}

/** `sides` fixes the operative side of a visit when the sample data already decided it (the eye center does, so charts, cases and claims agree). */
export function buildAsc(data: PracticeData, r: () => number, sides?: Map<string, SurgCase["side"]>): AscData {
  const eye = data.specialty === "eye-care";
  const now = Date.now();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const iso = (t: number) => new Date(t).toISOString();

  const cards: PrefCard[] = [];
  for (const prov of data.providers) {
    const procs = [...new Set(data.appointments.filter((a) => a.providerId === prov.id && !isClinicVisit(a.type)).map((a) => a.type))];
    for (const proc of procs) {
      const vt = data.visitTypes.find((v) => v.name === proc)!;
      const k = kindOf(proc);
      const complex = k === "cataract" && /complex/i.test(proc);
      cards.push({
        id: `pc-${prov.id}-${k}${complex ? "-c" : ""}`, surgeonId: prov.id, procedure: proc, cpt: vt.codes[0], minutes: vt.minutes,
        anesthesia: ANESTHESIA[k], supplies: [...SUPPLIES[k].map((s) => ({ ...s })), ...(complex ? [sup("Pupil expansion ring", 98)] : [])], implant: IMPLANT_OF[k] ? { ...IMPLANT_OF[k]! } : undefined,
        drugs: DRUGS[k], note: NOTES[k], pays: PAYS[k], updatedAt: iso(now - int(3, 60) * DAY),
      });
    }
  }

  const implants: ImplantStock[] = (eye ? EYE_IMPLANTS : IMPLANTS).map((x, i) => ({ ...x, id: `imp${i + 1}`, nextExpiry: iso(today.getTime() + int(40, 400) * DAY) }));

  // Sides for every case, oldest first: a patient's second knee replacement or carpal tunnel release is the other side.
  const DX_SIDE: [RegExp, "Right" | "Left"][] = [[/right/i, "Right"], [/left/i, "Left"]];
  const sideOf = new Map<string, SurgCase["side"]>();
  const firstOf = new Map<string, string>();
  const seen = new Map<string, { side: SurgCase["side"]; start: string; kind: Kind }>();
  for (const a of [...data.appointments].filter((x) => x.status !== "no-show" && x.status !== "cancelled" && !isClinicVisit(x.type)).sort((x, y) => x.start.localeCompare(y.start))) {
    const p = data.patients.find((x) => x.id === a.patientId)!;
    const k = kindOf(a.type);
    const prev = seen.get(p.id);
    const fromDx = p.problems.map((x) => x.label).filter((l) => new RegExp(partOf(a.type) === "middle finger" ? "finger" : partOf(a.type) === "wrist" ? "carpal" : partOf(a.type), "i").test(l)).map((l) => DX_SIDE.find(([re]) => re.test(l))?.[1]).find(Boolean);
    const side = sides?.get(a.id) ?? (prev && prev.kind === k && twoSided(a.type) ? (prev.side === "Right" ? "Left" : "Right") : fromDx ?? (r() < 0.55 ? "Right" : "Left"));
    sideOf.set(a.id, side);
    if (prev && prev.kind === k && twoSided(a.type)) firstOf.set(a.id, prev.start);
    seen.set(p.id, { side, start: a.start, kind: k });
  }
  const codes = new Set<string>();
  const cases: SurgCase[] = [];
  const appts = data.appointments
    .filter((a) => a.status !== "no-show" && a.status !== "cancelled" && !isClinicVisit(a.type) && +new Date(a.start) >= today.getTime() - 2 * DAY)
    .sort((a, b) => a.start.localeCompare(b.start));
  for (const a of appts) {
    const p = data.patients.find((x) => x.id === a.patientId)!;
    const startT = +new Date(a.start);
    const dayOff = Math.round((new Date(a.start).setHours(0, 0, 0, 0) - today.getTime()) / DAY);
    const k = kindOf(a.type);
    const imp = IMPLANT_OF[k];
    let code = ""; do { code = String(int(1000, 9999)); } while (codes.has(code)); codes.add(code);
    const c: SurgCase = {
      id: `case-${a.id}`, apptId: a.id, patientId: p.id, surgeonId: a.providerId, procedure: a.type, cpt: data.visitTypes.find((v) => v.name === a.type)?.codes[0] ?? "",
      side: sideOf.get(a.id) ?? (r() < 0.5 ? "Right" : "Left"), room: a.room ?? "OR 1", start: a.start, minutes: a.minutes, stage: "booked", times: {},
      anesthesia: ANESTHESIA[k], anesthetist: ANES[int(0, 1)],
      docs: blankDocs(a.type), code,
      plannedImplant: k === "cataract" ? planLens(int) : imp ? { model: imp.item, size: SIZES[k](int) } : undefined,
    };
    if (firstOf.has(a.id)) c.firstSideOn = firstOf.get(a.id);
    // Paperwork: everything is in for today and earlier; later cases still have gaps for the team to chase.
    const gap = dayOff <= 0 ? 0 : dayOff <= 3 ? 0.18 : 0.42;
    for (const d of c.docs) {
      if (r() >= gap) { d.status = "done"; d.at = iso(startT - int(2, 12) * DAY); }
      if (d.key === "questionnaire" && c.firstSideOn) { d.status = "done"; d.note = `Reused from the first ${eye ? "eye" : "side"}. Nurse call to confirm changes.`; }
      if (d.key === "imaging" && d.status === "done") d.note = `${c.plannedImplant!.model}, ${c.plannedImplant!.size}`;
    }
    // Where the patient is right now.
    const end = startT + a.minutes * MIN;
    const preT = startT - (eye ? 45 : 60) * MIN;
    if (a.status === "done") c.stage = now - end < 50 * MIN && dayOff === 0 ? "pacu" : "discharged";
    else if (a.status === "in-room") c.stage = "in-or";
    else if (a.status === "checked-in") c.stage = "pre-op";
    if (c.stage !== "booked") {
      c.times["pre-op"] = iso(preT);
      c.medsVerifiedAt = iso(preT + 12 * MIN);
    }
    if (c.stage === "in-or" || c.stage === "pacu" || c.stage === "discharged") {
      c.times["in-or"] = iso(startT);
      c.timeOutAt = iso(startT + 2 * MIN);
      if (imp && (c.stage !== "in-or" || now - startT > (eye ? 8 : 25) * MIN)) {
        c.implant = { model: c.plannedImplant!.model, size: c.plannedImplant!.size, lot: `L${24 + int(0, 1)}-${int(10000, 99999)}`, serial: String(int(10000000, 99999999)), expires: iso(now + int(200, 1400) * DAY), at: iso(startT + Math.round(a.minutes * 0.6) * MIN) };
      }
    }
    if (c.stage === "pacu" || c.stage === "discharged") c.times.pacu = iso(end);
    if (c.stage === "discharged") {
      c.times.discharged = iso(end + int(k === "tka" || k === "tha" ? 120 : 40, k === "tka" || k === "tha" ? 180 : 70) * MIN);
      c.opNote = { sections: [], signedAt: iso(end + 6 * MIN), signedBy: data.providers.find((x) => x.id === a.providerId)?.name };
      c.claim = dayOff < 0 ? "submitted" : "ready";
    }
    cases.push(c);
  }
  // The last two cases out today still need the surgeon's signature, so the op note to claim handoff has something to show.
  const todaysDone = cases.filter((c) => c.stage === "discharged" && new Date(c.start).toDateString() === today.toDateString()).sort((a, b) => b.start.localeCompare(a.start));
  for (const c of todaysDone.slice(0, 2)) { c.opNote = undefined; c.claim = "waiting"; }
  for (const c of cases.filter((x) => x.stage === "pacu")) c.claim = "waiting";
  // The hero patient is ready for pre-op with every document in: a right knee arthroscopy.
  const hero = cases.find((c) => c.patientId === "pt5" && c.stage !== "discharged");
  if (hero) {
    hero.side = "Right"; hero.firstSideOn = undefined;
    hero.docs.forEach((d) => { d.status = "done"; d.at = iso(+new Date(hero.start) - 6 * DAY); d.note = undefined; });
    if (eye) {
      hero.plannedImplant = { model: "Toric lens, T3", size: "+21.0 D" };
      hero.docs.forEach((d) => { if (d.key === "imaging") d.note = "Toric lens, T3, +21.0 D"; });
      if (hero.implant) hero.implant = { ...hero.implant, ...hero.plannedImplant };
    }
  }

  return {
    rooms: eye ? [
      { name: "OR 1", surgeonId: "p1", note: "Cataract block, 7:30 to 5:00" },
      { name: "OR 2", surgeonId: "p2", note: "Cataract and laser block, 7:30 to 5:00" },
      { name: "Procedure 1", surgeonId: "p3", note: "Eyelid surgery block, 8:00 to 5:00" },
      { name: "Procedure 2", note: "Open block. Released to the waitlist 72 hours ahead." },
    ] : [
      { name: "OR 1", surgeonId: "p1", note: "Sports medicine block, 7:30 to 5:00" },
      { name: "OR 2", surgeonId: "p2", note: "Joint replacement block, 7:00 to 5:00" },
      { name: "Procedure 1", surgeonId: "p3", note: "Hand surgery block, 8:00 to 5:00" },
      { name: "Procedure 2", note: "Open block. Released to the waitlist 72 hours ahead." },
    ],
    cases, cards, implants,
  };
}
