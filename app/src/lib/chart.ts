// The longitudinal chart: the structured data that outlives any one visit note.
// Problem list status, allergy reactions, medication reconciliation, immunizations,
// preventive care, code status and advance directives, and consent or refusal records.
// Sample data only. Older saved practices get a chart derived from the patient on first read.
import type { Patient, PracticeData, SpecialtyId } from "./types";

export type ProblemStatus = "active" | "chronic" | "resolved";
export interface ProblemDetail { code: string; status: ProblemStatus; onset: string; resolvedAt?: string }

export type Severity = "mild" | "moderate" | "severe";
export interface Allergy { substance: string; reaction: string; severity: Severity; kind: "drug" | "food" | "environmental" }

export type MedKind = "Rx" | "OTC" | "Supplement";
export type MedStatus = "taking" | "not-taking" | "changed" | "unconfirmed";
export interface MedLine { med: string; kind: MedKind; status: MedStatus; note?: string }
export interface MedRec { at?: string; by?: string; items: MedLine[] }

export interface Immunization { vaccine: string; date: string; by?: string }
export interface Preventive { item: string; due: string; status: "due" | "overdue" | "done"; last?: string }

export type CodeStatus = "Full code" | "DNR" | "DNR/DNI" | "Not discussed";
export interface Directives {
  codeStatus: CodeStatus;
  advanceDirective?: { kind: string; at: string };
  polst?: boolean;
  proxy?: { name: string; relation: string; phone: string };
  reviewedAt?: string;
}

export interface ConsentRecord {
  id: string;
  at: string;
  by: string;
  kind: "procedure" | "refusal" | "ama" | "telehealth" | "release";
  title: string;
  detail: string;
}

export interface ChartRecord {
  problems: ProblemDetail[];
  allergies: Allergy[];
  medRec: MedRec;
  immunizations: Immunization[];
  preventive: Preventive[];
  directives: Directives;
  consents: ConsentRecord[];
  /** Last time the problem list was reconciled, at a handoff or transfer of care. */
  problemsReconciled?: { at: string; by: string };
  /** What a clinician decided about each suggestion on the chart Overview, by its key. */
  suggestions?: Record<string, "accepted" | "dismissed">;
}

const DAY = 86400000;
const iso = (daysAgo: number) => new Date(Date.now() - daysAgo * DAY).toISOString();
const isoAhead = (days: number) => new Date(Date.now() + days * DAY).toISOString();

function seeded(id: string) {
  let a = 0;
  for (const ch of id) a = (Math.imul(a, 31) + ch.charCodeAt(0)) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** What each allergen usually does, so the chart reads like a real one: the reaction decides how hard the Rx check stops you. */
const REACTION: Record<string, [string, Severity, Allergy["kind"]][]> = {
  Penicillin: [["Hives", "moderate", "drug"], ["Anaphylaxis", "severe", "drug"], ["Rash", "mild", "drug"]],
  Sulfa: [["Rash", "mild", "drug"], ["Hives", "moderate", "drug"]],
  Latex: [["Contact dermatitis", "mild", "environmental"], ["Hives and wheeze", "severe", "environmental"]],
  Codeine: [["Nausea and vomiting", "mild", "drug"], ["Itching", "mild", "drug"]],
  Lidocaine: [["Swelling at injection site", "moderate", "drug"]],
};

const SUPPLEMENTS: [string, MedKind][] = [["Vitamin D3 2,000 IU daily", "Supplement"], ["Fish oil 1 g daily", "Supplement"], ["Ibuprofen 400 mg as needed", "OTC"], ["Loratadine 10 mg daily", "OTC"], ["Magnesium glycinate 200 mg nightly", "Supplement"]];

const medKind = (m: string): MedKind => /vitamin|probiotic|inositol|bisglycinate|fish oil|magnesium/i.test(m) ? "Supplement" : /ibuprofen|loratadine|acetaminophen/i.test(m) ? "OTC" : "Rx";

/** Which specialties keep immunizations and preventive care on the chart. */
export const tracksPrevention = (s: SpecialtyId) => s === "primary-care" || s === "functional-medicine" || s === "veterinary";
/** Code status and advance directives matter where a patient could decline, be sedated, or be older and sicker. */
export const tracksDirectives = (s: SpecialtyId) => s !== "veterinary" && s !== "med-spa";

function preventiveFor(p: Patient, r: () => number, specialty: SpecialtyId): Preventive[] {
  if (p.pet) return [
    { item: "Annual wellness exam", due: isoAhead(Math.round(r() * 120) - 30), status: "due" },
    { item: "Heartworm test", due: isoAhead(Math.round(r() * 200)), status: "due" },
  ].map((x) => ({ ...x, status: new Date(x.due).getTime() < Date.now() ? "overdue" : "due" }));
  if (!tracksPrevention(specialty)) return [];
  const out: Preventive[] = [];
  const due = (item: string, ahead: number, last?: number) => out.push({ item, due: isoAhead(ahead), status: ahead < 0 ? "overdue" : "due", ...(last ? { last: iso(last) } : {}) });
  if (p.age >= 45 && p.age <= 75) due("Colorectal cancer screening", r() < 0.4 ? -40 : 300, r() < 0.5 ? 3300 : undefined);
  if (p.sex === "F" && p.age >= 40 && p.age <= 74) due("Mammogram", r() < 0.35 ? -20 : 200, 400);
  if (p.sex === "F" && p.age >= 21 && p.age <= 65) due("Cervical cancer screening", 600, 500);
  if (p.problems.some((x) => /diabetes/i.test(x.label))) { due("Diabetic eye exam", -15, 400); due("Urine albumin-creatinine ratio", 60, 300); }
  if (p.age >= 35) due("Lipid panel", r() < 0.3 ? -10 : 220, 500);
  if (p.age >= 65) due("Fall risk screening", 30, 380);
  if (p.age >= 18) due("Depression screening (PHQ-9)", r() < 0.5 ? 0 : 180, 330);
  return out;
}

function immunizationsFor(p: Patient, r: () => number): Immunization[] {
  if (p.pet) {
    const dog = p.pet.species === "Dog";
    return (dog ? ["Rabies (3-year)", "DHPP", "Bordetella", "Leptospirosis"] : ["Rabies (1-year)", "FVRCP", "FeLV"]).map((v, i) => ({ vaccine: v, date: iso(40 + Math.round(r() * 300) + i * 7) }));
  }
  const out: Immunization[] = [
    { vaccine: "Influenza, 2026-27 season", date: iso(20 + Math.round(r() * 50)) },
    { vaccine: "COVID-19, 2026-27 formula", date: iso(30 + Math.round(r() * 60)) },
    { vaccine: "Tdap", date: iso(900 + Math.round(r() * 2000)) },
  ];
  if (p.age >= 50) out.push({ vaccine: "Shingles (RZV), dose 2 of 2", date: iso(400 + Math.round(r() * 600)) });
  if (p.age >= 50) out.push({ vaccine: "Pneumococcal (PCV20)", date: iso(300 + Math.round(r() * 900)) });
  if (r() < 0.3) out.shift(); // No flu shot yet this season: shows up as due.
  return out;
}

/** The chart for a patient, built from what's already known when it hasn't been saved yet. Pure: doesn't change the patient. */
export function chartFor(p: Patient, specialty: SpecialtyId): ChartRecord {
  if (p.chart) return p.chart as ChartRecord;
  const r = seeded(p.id + specialty);
  const problems: ProblemDetail[] = p.problems.map((x) => {
    const acute = /acute|infection|strain|sprain|otitis|URI/i.test(x.label);
    return { code: x.code, status: acute ? "active" : "chronic", onset: iso(acute ? 10 + Math.round(r() * 20) : 365 + Math.round(r() * 2500)) };
  });
  // A resolved problem shows the list is kept, not just added to.
  if (!p.pet && r() < 0.5) problems.push({ code: "J02.9", status: "resolved", onset: iso(500), resolvedAt: iso(490) });
  const allergies: Allergy[] = p.allergies.map((a) => {
    const opts = REACTION[a] ?? [["Reaction not recorded", "moderate", "drug"] as [string, Severity, Allergy["kind"]]];
    const [reaction, severity, kind] = opts[Math.floor(r() * opts.length)];
    return { substance: a, reaction, severity, kind };
  });
  const items: MedLine[] = p.meds.filter((m) => m !== "None").map((m) => ({ med: m, kind: medKind(m), status: "unconfirmed" }));
  if (!p.pet && r() < 0.6) { const s = SUPPLEMENTS[Math.floor(r() * SUPPLEMENTS.length)]; if (!items.some((x) => x.med === s[0])) items.push({ med: s[0], kind: s[1], status: "unconfirmed" }); }
  const lastRec = p.lastVisit ? { at: p.lastVisit, by: "MA at rooming" } : {};
  const old = p.age >= 65 || specialty === "surgery-center";
  const directives: Directives = p.pet
    ? { codeStatus: r() < 0.8 ? "Full code" : "DNR" }
    : {
        codeStatus: old ? (r() < 0.25 ? "DNR/DNI" : "Full code") : r() < 0.6 ? "Full code" : "Not discussed",
        ...(old || r() < 0.3 ? { advanceDirective: { kind: r() < 0.5 ? "Living will" : "Healthcare power of attorney", at: iso(200 + Math.round(r() * 900)) } } : {}),
        ...(old && r() < 0.3 ? { polst: true } : {}),
        ...(old || r() < 0.4 ? { proxy: { name: `${r() < 0.5 ? "Daniel" : "Maria"} ${p.name.split(" ").slice(-1)[0]}`, relation: p.age < 40 ? (r() < 0.5 ? "Parent" : "Spouse") : r() < 0.5 ? "Spouse" : "Daughter", phone: `(555) ${300 + Math.round(r() * 500)}-${1000 + Math.round(r() * 8999)}` } } : {}),
        ...(p.lastVisit ? { reviewedAt: p.lastVisit } : {}),
      };
  return {
    problems,
    allergies,
    medRec: { ...lastRec, items },
    immunizations: immunizationsFor(p, r),
    preventive: preventiveFor(p, r, specialty),
    directives,
    consents: sampleConsents(p, specialty),
  };
}

/** A couple of dated records on the sample patient everyone opens first, so the card isn't empty in a demo. */
function sampleConsents(p: Patient, specialty: SpecialtyId): ConsentRecord[] {
  if (p.id !== "pt5") return [];
  const by = "Signed by the treating clinician";
  if (specialty === "primary-care") return [
    { id: "cn-s1", at: iso(92), by, kind: "refusal", title: "Declined colonoscopy", detail: "Recommended colonoscopy for colorectal cancer screening. Explained that screening finds cancer early, when it is most treatable. Prefers a stool test (FIT) for now. Understands the trade-offs. FIT kit mailed." },
    { id: "cn-s2", at: iso(380), by, kind: "telehealth", title: "Telehealth consent", detail: "Agreed to video visits from home. Knows they can ask to be seen in person at any time." },
  ];
  if (specialty === "dermatology" || specialty === "surgery-center" || specialty === "med-spa" || specialty === "podiatry") return [
    { id: "cn-s1", at: iso(92), by, kind: "procedure", title: specialty === "podiatry" ? "Wound debridement, right great toe" : specialty === "dermatology" ? "Shave biopsy, left upper back" : specialty === "med-spa" ? "Botulinum toxin, glabellar lines" : "Right knee arthroscopy with partial meniscectomy", detail: "Risks, benefits and alternatives discussed in plain language, including bleeding, infection and scarring. Questions answered. Signed in the patient app." },
  ];
  if (specialty === "eye-care") return [
    { id: "cn-s1", at: iso(14), by, kind: "procedure", title: "Cataract surgery with toric lens, right eye", detail: "Risks, benefits and alternatives discussed in plain language, including infection, swelling, retinal detachment and the chance of still needing glasses. Chose a toric lens to correct astigmatism. Questions answered. Signed in the patient app." },
  ];
  if (specialty === "veterinary") return [
    { id: "cn-s1", at: iso(92), by, kind: "procedure", title: "Sedation for ear flush", detail: "Owner agreed to light sedation. Risks of anesthesia discussed. Estimate approved." },
  ];
  return [];
}

/** Get the patient's chart inside an update, saving the derived one so edits stick. */
export function ensureChart(d: PracticeData, pid: string): ChartRecord {
  const p = d.patients.find((x) => x.id === pid)!;
  if (!p.chart) p.chart = chartFor(p, d.specialty);
  return p.chart as ChartRecord;
}

/** Days since the meds were last reconciled, or null if never. */
export const recAge = (rec: MedRec) => (rec.at ? Math.floor((Date.now() - new Date(rec.at).getTime()) / DAY) : null);

export const SEVERITY_PILL: Record<Severity, string> = { mild: "warn", moderate: "warn", severe: "bad" };

/** Words that read as judgment when a patient opens their note. Each has a plainer, neutral replacement. */
export const LOADED: { re: RegExp; say: string; why: string }[] = [
  { re: /\bnon-?compliant\b/gi, say: "not taking it", why: "Describes the behavior, not the person" },
  { re: /\bnon-?adherent\b/gi, say: "not taking it", why: "Describes the behavior, not the person" },
  { re: /\brefuses\b/gi, say: "declines", why: "Declining is a patient's right" },
  { re: /\brefused\b/gi, say: "declined", why: "Declining is a patient's right" },
  { re: /\bclaims\b/gi, say: "reports", why: "Doesn't cast doubt on what the patient said" },
  { re: /\binsists\b/gi, say: "states", why: "Neutral" },
  { re: /\bdrug[- ]seeking\b/gi, say: "requesting pain medication", why: "Describes the request, not a motive" },
  { re: /\b(alcoholic|addict|abuser)\b/gi, say: "person with a substance use disorder", why: "Person-first language" },
  { re: /\bpoor historian\b/gi, say: "unsure of some details", why: "Says what was missing" },
  { re: /\b(uncooperative|difficult patient)\b/gi, say: "had concerns about the plan", why: "Says what happened" },
  { re: /\bobese patient\b/gi, say: "patient with obesity", why: "Person-first language" },
  { re: /\bdiabetic patient\b/gi, say: "patient with diabetes", why: "Person-first language" },
  { re: /\bfailed (therapy|treatment)\b/gi, say: "treatment did not work", why: "The treatment failed, not the patient" },
];

export function loadedWords(text: string) {
  const hits: { word: string; say: string; why: string }[] = [];
  for (const l of LOADED) for (const m of text.matchAll(l.re)) if (!hits.some((h) => h.word.toLowerCase() === m[0].toLowerCase())) hits.push({ word: m[0], say: l.say, why: l.why });
  return hits;
}
export function neutralize(text: string) {
  return LOADED.reduce((t, l) => t.replace(l.re, (m) => (m[0] === m[0].toUpperCase() ? l.say[0].toUpperCase() + l.say.slice(1) : l.say)), text);
}
