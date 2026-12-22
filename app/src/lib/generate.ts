import { sampleFeed } from "./bankfeed";
import { NAMES, PET_NAMES, SPECIALTIES } from "./specialties";
import { buildAsc, caseDx, isClinicVisit } from "./asc";
import { buildPayouts } from "./payouts";
import { buildIdr } from "./idr";
import { signatureName } from "./format";
import { traineeLine } from "./cosign";
import { addExtras } from "./extras";
import type {
  Appointment, BankAccount, Bill, BookingSource, Campaign, Claim, ClaimStatus, DispenseOrder, Message, Patient,
  LabOrder, LabResultLine, Payment, PracticeData, Prescription, Product, SpecialtyId, SpendTxn, SurgCase, Task, Thread, VisitNote,
} from "./types";


type LabSeed = { test: string; lines: LabResultLine[] };
const L = (name: string, value: string, range: string, flag?: "H" | "L"): LabResultLine => ({ name, value, range, ...(flag ? { flag } : {}) });
const LAB_SEEDS: Record<SpecialtyId, LabSeed[]> = {
  "primary-care": [
    { test: "Hemoglobin A1c", lines: [L("A1c", "7.4 %", "4.0-5.6", "H")] },
    { test: "Lipid panel", lines: [L("Total cholesterol", "238 mg/dL", "<200", "H"), L("LDL", "162 mg/dL", "<100", "H"), L("HDL", "44 mg/dL", ">40"), L("Triglycerides", "158 mg/dL", "<150", "H")] },
    { test: "Basic metabolic panel", lines: [L("Sodium", "139 mmol/L", "135-145"), L("Potassium", "4.3 mmol/L", "3.5-5.1"), L("Creatinine", "0.92 mg/dL", "0.6-1.2"), L("Glucose", "96 mg/dL", "70-99")] },
    { test: "TSH", lines: [L("TSH", "2.14 mIU/L", "0.45-4.5")] },
    { test: "CBC with differential", lines: [] },
  ],
  dermatology: [
    { test: "Shave biopsy, left upper back", lines: [L("Diagnosis", "Dysplastic nevus, moderate atypia", "Margins involved", "H")] },
    { test: "Lipid panel (isotretinoin baseline)", lines: [L("Triglycerides", "212 mg/dL", "<150", "H"), L("LDL", "98 mg/dL", "<100")] },
    { test: "Hepatic function panel", lines: [L("ALT", "22 U/L", "7-56"), L("AST", "19 U/L", "10-40")] },
    { test: "hCG, serum (iPLEDGE)", lines: [L("hCG", "Negative", "Negative")] },
    { test: "Shave biopsy, right forearm", lines: [] },
  ],
  "med-spa": [
    { test: "Comprehensive metabolic panel (GLP-1 baseline)", lines: [L("Glucose", "104 mg/dL", "70-99", "H"), L("Creatinine", "0.81 mg/dL", "0.6-1.2"), L("ALT", "31 U/L", "7-56")] },
    { test: "Lipase", lines: [L("Lipase", "38 U/L", "13-60")] },
    { test: "hCG, urine (pre-treatment)", lines: [L("hCG", "Negative", "Negative")] },
    { test: "TSH", lines: [L("TSH", "1.88 mIU/L", "0.45-4.5")] },
    { test: "Hemoglobin A1c", lines: [] },
  ],
  "functional-medicine": [
    { test: "Iron panel with ferritin", lines: [L("Ferritin", "14 ng/mL", "30-400", "L"), L("Iron", "48 ug/dL", "60-170", "L"), L("TIBC", "412 ug/dL", "250-450")] },
    { test: "25-OH Vitamin D", lines: [L("Vitamin D, 25-OH", "22 ng/mL", "30-100", "L")] },
    { test: "Thyroid panel", lines: [L("TSH", "2.6 mIU/L", "0.45-4.5"), L("Free T4", "1.1 ng/dL", "0.8-1.8"), L("Free T3", "2.9 pg/mL", "2.3-4.2")] },
    { test: "hs-CRP", lines: [L("hs-CRP", "0.6 mg/L", "<1.0")] },
    { test: "GI-MAP stool panel", lines: [] },
  ],
  veterinary: [
    { test: "Chemistry panel", lines: [L("BUN", "38 mg/dL", "7-27", "H"), L("Creatinine", "2.1 mg/dL", "0.5-1.8", "H"), L("ALT", "54 U/L", "10-125")] },
    { test: "Ear cytology", lines: [L("Malassezia", "4+ per field", "0-1", "H"), L("Cocci", "2+ per field", "0", "H")] },
    { test: "CBC", lines: [L("HCT", "44 %", "37-55"), L("WBC", "9.8 K/uL", "5.5-16.9")] },
    { test: "Heartworm antigen (4Dx)", lines: [L("Heartworm", "Negative", "Negative"), L("Lyme", "Negative", "Negative")] },
    { test: "Urinalysis with culture", lines: [] },
  ],
  "surgery-center": [
    { test: "MRI, right knee without contrast", lines: [L("Medial meniscus", "Complex tear, posterior horn", "Intact", "H"), L("ACL", "Intact", "Intact"), L("Cartilage", "Grade 2 change, patella", "Normal", "H")] },
    { test: "Pre-op ECG", lines: [L("Rhythm", "Sinus rhythm, 72 bpm", "Normal"), L("QTc", "438 ms", "<450")] },
    { test: "Basic metabolic panel", lines: [L("Glucose", "142 mg/dL", "70-99", "H"), L("Potassium", "4.1 mmol/L", "3.5-5.1"), L("Creatinine", "0.98 mg/dL", "0.6-1.2")] },
    { test: "CBC", lines: [L("Hemoglobin", "13.6 g/dL", "12.0-16.0"), L("Platelets", "248 K/uL", "150-400")] },
    { test: "Hemoglobin A1c", lines: [] },
  ],
  "eye-care": [
    { test: "Hemoglobin A1c (pre-op)", lines: [L("A1c", "7.2 %", "4.0-5.6", "H")] },
    { test: "Basic metabolic panel", lines: [L("Glucose", "142 mg/dL", "70-99", "H"), L("Potassium", "4.1 mmol/L", "3.5-5.1"), L("Creatinine", "0.98 mg/dL", "0.6-1.2")] },
    { test: "Pre-op ECG", lines: [L("Rhythm", "Sinus rhythm, 72 bpm", "Normal"), L("QTc", "438 ms", "<450")] },
    { test: "PT/INR", lines: [L("INR", "1.1", "0.8-1.2")] },
    { test: "CBC", lines: [] },
  ],
  "spine-ortho": [
    { test: "Pre-op CBC", lines: [L("Hemoglobin", "13.8 g/dL", "12.0-16.0"), L("Platelets", "242 K/uL", "150-400")] },
    { test: "Basic metabolic panel", lines: [L("Glucose", "118 mg/dL", "70-99", "H"), L("Creatinine", "0.94 mg/dL", "0.6-1.2"), L("Potassium", "4.2 mmol/L", "3.5-5.1")] },
    { test: "Hemoglobin A1c (pre-op)", lines: [L("A1c", "6.4 %", "4.0-5.6", "H")] },
    { test: "PT/INR", lines: [L("INR", "1.0", "0.8-1.2")] },
    { test: "MRSA nasal screen", lines: [] },
  ],
  podiatry: [
    { test: "Wound culture, right hallux", lines: [L("Organism", "Staphylococcus aureus (MSSA), moderate growth", "No growth", "H"), L("Sensitive to", "Cephalexin, doxycycline", "")] },
    { test: "Nail PCR, onychomycosis panel", lines: [L("Trichophyton rubrum", "Detected", "Not detected", "H")] },
    { test: "Hemoglobin A1c", lines: [L("A1c", "8.1 %", "4.0-5.6", "H")] },
    { test: "Ankle-brachial index", lines: [L("ABI, right", "0.82", "1.0-1.4", "L"), L("ABI, left", "0.91", "1.0-1.4", "L")] },
    { test: "ESR and CRP", lines: [] },
  ],
  dental: [
    { test: "Salivary caries risk test", lines: [L("S. mutans", "High", "Low"), L("Saliva pH", "6.1", "6.5-7.5", "L")] },
  ],
};

/** Medications that match the problem list, so the chart tells one consistent story. */
const MED_FOR: [RegExp, RegExp][] = [
  [/hypertension/i, /lisinopril|amlodipine/i], [/diabetes/i, /metformin|semaglutide/i], [/lipid|cholesterol/i, /atorvastatin/i],
  [/hypothyroid|hashimoto|thyroid/i, /levothyroxine|armour/i], [/depress|anxiety/i, /sertraline/i], [/acne/i, /tretinoin|doxycycline|spironolactone/i],
  [/psoriasis/i, /clobetasol/i], [/dermatitis|eczema/i, /dupilumab|clobetasol/i], [/iron|anemia|fatigue/i, /iron/i], [/vitamin d/i, /vitamin d/i],
  [/atopic|allerg|pruritus/i, /apoquel/i], [/arthritis|osteo/i, /carprofen/i], [/kidney|renal/i, /renal diet/i],
  [/glaucoma/i, /latanoprost|timolol/i],
];
function medsFor(problems: { label: string }[], meds: string[], r: () => number) {
  const out = new Set<string>();
  for (const pr of problems) {
    const rule = MED_FOR.find(([d]) => d.test(pr.label));
    const m = rule && meds.find((x) => rule[1].test(x) && !out.has(x));
    if (m) out.add(m);
  }
  if (r() < 0.25) { const extra = meds[Math.floor(r() * meds.length)]; if (extra && extra !== "None") out.add(extra); }
  return [...out];
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = 86400000;

export function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

// The reasons the sample denials use, and the fix Arrow drafts for each.
const DENIAL_REASON: Record<string, string> = {
  "CO-4": "CO-4: Routine foot care billed without a Q modifier",
  "CO-11": "CO-11: Diagnosis inconsistent with procedure",
  "CO-16": "CO-16: Missing modifier 25",
  "CO-22": "CO-22: Coordination of benefits",
  "CO-27": "CO-27: Coverage ended before the visit",
  "CO-197": "CO-197: Prior authorization required",
};
const DENIAL_FIX: Record<string, string> = {
  "CO-4": "Fix: the note documents diabetes with neuropathy and absent pedal pulses, so Q8 applies. Added Q8 and the date last seen by the treating MD. Ready to resubmit.",
  "CO-11": "Fix: linked the diagnosis from the signed op note to the procedure line. Ready to resubmit.",
  "CO-16": "Fix: add modifier 25 to E/M line, documentation supports separate service. Ready to resubmit.",
  "CO-22": "Fix: another plan pays first. Bill the primary payer, then rebill this claim as secondary.",
  "CO-27": "Fix: a fresh eligibility check found the patient's new plan. Claim rebuilt for the new payer, ready to send.",
  "CO-197": "Fix: submit retro authorization with visit note; payer allows 14 days.",
};

export function generate(specialty: SpecialtyId): PracticeData {
  const cfg = SPECIALTIES[specialty];
  const r = rng([...specialty].reduce((s, c) => s * 31 + c.charCodeAt(0), 7));
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)];
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const today = startOfDay();
  const daysAgo = (n: number, h = 10, m = 0) => new Date(today.getTime() - n * DAY + h * 3600000 + m * 60000).toISOString();
  let idc = 0;
  const id = (p: string) => `${p}${++idc}`;
  const isVet = cfg.kind === "vet";
  const insured = cfg.kind === "insurance";

  // ---------- products
  const products: Product[] = cfg.products.map((p, i) => ({
    id: `prod${i + 1}`, name: p.name, category: p.category, price: p.price,
    cost: Math.round(p.price * 0.48), stock: int(4, 60),
  }));

  // ---------- patients
  const patients: Patient[] = [];
  const usedNames = new Set<string>(cfg.providers.map((x) => x.name.split(" ").slice(-1)[0]));
  // Dec 11: primary care's second doctor was renamed (now Dr. Robert Milstone). Keep reserving the surname that sat in
  // that doctor's slot (now "Harper" in the surname list) so the sample patient panel, and every screen built on it, stays the same.
  if (specialty === "primary-care") usedNames.add("Harper");
  // A surgery center sees far more people, mostly once or twice.
  const eye = specialty === "eye-care";
  const asc = specialty === "surgery-center" || eye;
  const bigPanel = asc || specialty === "spine-ortho";
  const usedFull = new Set<string>();
  for (let i = 0; i < (eye ? 460 : asc ? 220 : bigPanel ? 140 : 36); i++) {
    const sex: "F" | "M" = cfg.id === "med-spa" ? (r() < 0.85 ? "F" : "M") : r() < 0.55 ? "F" : "M";
    let first = "", last = "", full = "";
    do {
      first = pick(sex === "F" ? NAMES.FIRST_F : NAMES.FIRST_M);
      last = pick(NAMES.LAST);
      full = `${first} ${last}`;
    } while (bigPanel ? usedFull.has(full) || usedNames.has(last) && cfg.providers.some((x) => x.name.endsWith(last)) : usedNames.has(first) || usedNames.has(last));
    // No repeated first or last names: a real panel of 36 rarely has two Kims.
    usedNames.add(first); usedNames.add(last); usedFull.add(full);
    const sp = cfg.species ? pick(cfg.species) : undefined;
    const petName = isVet ? PET_NAMES[i % PET_NAMES.length] : "";
    const name = isVet ? `${petName} ${last}` : full;
    let age = isVet ? int(1, 14) : cfg.id === "med-spa" ? int(26, 62) : eye ? int(52, 86) : asc ? int(24, 84) : bigPanel ? int(28, 82) : int(19, 81);
    const nProb = int(1, 3);
    const problems = [...cfg.diagnoses].sort(() => r() - 0.5).slice(0, nProb);
    const status: Patient["status"] = i < 4 ? "new" : r() < 0.2 ? "lapsed" : "active";
    const lastVisitDays = status === "new" ? undefined : status === "lapsed" ? int(190, 420) : int(5, 160);
    const payer = pick(cfg.payers);
    if (eye && /medicare|humana gold/i.test(payer) && age < 65) age += 14;
    const membership = cfg.memberships.length && r() < 0.45 ? pick(cfg.memberships) : undefined;
    const ltv = Math.round((status === "new" ? 0 : int(400, 9000)) / 10) * 10;
    patients.push({
      id: `pt${i + 1}`,
      name,
      firstName: isVet ? first : first,
      age,
      sex,
      phone: `(555) ${int(200, 899)}-${String(int(1000, 9999))}`,
      email: `${first.toLowerCase()}.${last.toLowerCase()}@example.com`,
      pet: isVet && sp ? { species: sp.species, breed: pick(sp.breeds), owner: full, weightLb: sp.species === "Dog" ? int(14, 88) : int(7, 16) } : undefined,
      payer,
      memberId: insured ? `${payer.slice(0, 3).toUpperCase()}${int(100000000, 999999999)}` : "",
      membership,
      status,
      tags: [
        ...(membership ? ["Member"] : []),
        ...(ltv > 5000 ? ["VIP"] : []),
        ...(status === "new" ? ["New"] : []),
        ...(r() < 0.15 ? ["Prefers text"] : []),
      ],
      problems,
      meds: medsFor(problems, cfg.meds, r),
      allergies: r() < 0.25 ? [pick(["Penicillin", "Sulfa", "Latex", "Codeine", "Lidocaine"])] : [],
      vitals: isVet
        ? [{ label: "Weight", value: "" }, { label: "Temp", value: `${(100.5 + r() * 2).toFixed(1)} °F` }, { label: "HR", value: `${int(80, 140)} bpm` }]
        : [{ label: "BP", value: `${int(112, 148)}/${int(70, 92)}` }, { label: "HR", value: `${int(58, 92)}` }, { label: "BMI", value: (21 + r() * 11).toFixed(1) }],
      balance: r() < 0.3 ? int(25, 480) : 0,
      ltv,
      lastVisit: lastVisitDays !== undefined ? daysAgo(lastVisitDays) : undefined,
      notes: [],
      consentMarketing: r() < 0.8,
    });
  }
  for (const p of patients) {
    if (p.pet) p.vitals[0].value = `${p.pet.weightLb} lb`;
    // The full rooming set (Dec 10, chart Overview). Seeded from the patient id, not the shared generator,
    // so adding these doesn't move any other sample data.
    if (!p.pet) {
      let h = 0;
      for (const ch of p.id + cfg.id) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
      const q = () => { h = (Math.imul(h ^ (h >>> 13), 0x5bd1e995) + 0x6d2b79f5) | 0; return ((h >>> 0) % 10000) / 10000; };
      const heightIn = p.sex === "F" ? 61 + Math.round(q() * 7) : 66 + Math.round(q() * 7);
      const bmi = Number(p.vitals.find((v) => v.label === "BMI")?.value ?? 25);
      const lb = Math.round((bmi * heightIn * heightIn) / 703);
      p.vitals.push(
        { label: "Temp", value: (97.6 + q() * 1.2).toFixed(1) },
        { label: "SpO2", value: `${96 + Math.round(q() * 3)}` },
        { label: "RR", value: `${12 + Math.round(q() * 4)}` },
        { label: "Weight", value: `${lb}` },
        { label: "Height", value: `${Math.floor(heightIn / 12)}′ ${heightIn % 12}″` },
      );
    }
    if (p.lastVisit) {
      const vt = pick(cfg.visitTypes);
      const signer = pick(cfg.providers);
      const note: VisitNote = {
        id: id("note"),
        date: p.lastVisit,
        providerId: signer.id,
        visitType: vt.name,
        sections: [
          { title: isVet ? "History" : "Subjective", body: `Seen for ${vt.name.toLowerCase()}. ${p.problems[0]?.label ?? "No new concerns"}, stable.` },
          { title: "Assessment", body: p.problems.map((d) => `${d.label} (${d.code})`).join("; ") },
          { title: "Plan", body: "Continue current plan. Follow up as scheduled." },
        ],
        codes: [...vt.codes, ...p.problems.slice(0, 1).map((d) => d.code)],
        signed: true,
        signedBy: signatureName(signer),
        signedAt: p.lastVisit,
        aiDrafted: r() < 0.7,
      };
      p.notes.push(note);
    }
  }

  // ---------- appointments: past 14 days + today + next 14 days
  const appointments: Appointment[] = [];
  const sources: BookingSource[] = ["Front desk", "Online booking", "Arrow voice agent", "Arrow chat agent", "Partner AI assistant", "Patient portal"];
  const rooms = isVet ? ["Exam 1", "Exam 2", "Treatment"] : cfg.kind === "cash" ? ["Suite A", "Suite B", "Suite C"] : ["Room 1", "Room 2", "Room 3"];
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  for (let d = -14; d <= 14; d++) {
    const date = new Date(today.getTime() + d * DAY);
    const dow = date.getDay();
    if (dow === 0 || (dow === 6 && cfg.kind === "insurance")) continue;
    for (const prov of cfg.providers) {
      // Surgeons keep their own room so a day's cases never overlap; Procedure 2 is the open block.
      if (cfg.blockDays && !cfg.blockDays[prov.id]?.includes(dow)) continue;
      const vts = cfg.visitTypesFor?.[prov.id]?.map((n) => cfg.visitTypes.find((v) => v.name === n)!) ?? cfg.visitTypes;
      let t = 8 * 60 + (prov.id === "p2" ? 30 : 0);
      const end = dow === 6 ? 13 * 60 : 17 * 60;
      while (t < end) {
        const vt = pick(vts);
        const fill = d < 0 ? 0.62 : d === 0 ? 0.6 : Math.max(0.2, 0.55 - d * 0.03);
        if (r() < (eye ? fill * 0.75 : fill) && t + vt.minutes <= end) {
          const pt = pick(patients);
          const startD = new Date(date.getTime() + t * 60000);
          let status: Appointment["status"] = "scheduled";
          if (d < 0) status = r() < 0.06 ? "no-show" : "done";
          if (d === 0) {
            if (t + vt.minutes <= nowMin) status = "done";
            else if (t <= nowMin) status = "in-room";
            else if (t - nowMin < 30) status = "checked-in";
          }
          appointments.push({
            id: id("ap"), patientId: pt.id, providerId: prov.id, start: startD.toISOString(), minutes: vt.minutes, type: vt.name,
            status, source: asc ? ascSource(r()) : r() < 0.45 ? "Front desk" : pick(sources), room: asc ? ({ p1: "OR 1", p2: "OR 2", p3: "Procedure 1", p4: "Exam 1" } as Record<string, string>)[prov.id] : pick(rooms),
          });
          t += vt.minutes;
        } else {
          t += 15;
        }
        if (t >= 12 * 60 && t < 13 * 60) t = 13 * 60;
      }
    }
  }
  // make sure first 4 patients ("new") appear today/tomorrow and hero patient (pt5) is up next
  const todays = appointments.filter((a) => startOfDay(new Date(a.start)).getTime() === today.getTime());
  // The next visit up is the one the sample scribe recording is about, so give it the patient whose chart matches.
  const upcomingToday = todays.filter((a) => a.status === "scheduled" || a.status === "checked-in" || a.status === "in-room").sort((a, b) => a.start.localeCompare(b.start));
  if (asc) {
    // The hero is the next knee arthroscopy (or cataract surgery) in the first surgeon's room; the sample pre-op recording is about this patient.
    const h = upcomingToday.find((a) => a.providerId === "p1") ?? upcomingToday.find((a) => a.providerId === "p2");
    if (h) { upcomingToday.splice(upcomingToday.indexOf(h), 1); upcomingToday.unshift(h); h.type = eye ? "Cataract surgery" : "Knee arthroscopy with meniscectomy"; h.minutes = eye ? 20 : 45; }
  } else {
    // The hero visit is on the signed-in clinician's own schedule, so it is the one Today puts first under Mine.
    const h = upcomingToday.find((a) => a.providerId === cfg.providers[0].id);
    if (h) { upcomingToday.splice(upcomingToday.indexOf(h), 1); upcomingToday.unshift(h); }
  }
  if (upcomingToday[0]) { upcomingToday[0].patientId = "pt5"; if (!asc) upcomingToday[0].type = cfg.visitTypes[cfg.kind === "insurance" ? 1 : 0].name; }
  const eyeSides = eye ? assignEyePatients(patients, appointments, upcomingToday[0]) : undefined;
  if (asc && !eye) {
    // One case per patient per day; a second knee replacement or carpal tunnel release comes a few weeks after the first, on the other side.
    const pool = patients.filter((p) => p.id !== "pt5");
    const last = new Map<string, { at: number; n: number }>();
    const hero = upcomingToday[0];
    let k = 0;
    for (const a of [...appointments].sort((x, y) => x.start.localeCompare(y.start))) {
      if (a === hero) continue;
      const t = +new Date(a.start);
      const ok = (p: Patient) => { const l = last.get(p.id); return !l || (l.n < 2 && t - l.at >= 14 * DAY); };
      let pt = /knee replacement|carpal tunnel/i.test(a.type) ? pool.find((p) => { const l = last.get(p.id); return l && ok(p) && t - l.at <= 35 * DAY && r() < 0.5; }) : undefined;
      for (let tries = 0; !pt && tries < pool.length; tries++) { const c = pool[(k++) % pool.length]; if (ok(c)) pt = c; }
      pt ??= pool[(k++) % pool.length];
      a.patientId = pt.id;
      const l = last.get(pt.id); last.set(pt.id, { at: t, n: (l?.n ?? 0) + 1 });
    }
  }
  if (upcomingToday[1] && !asc) upcomingToday[1].patientId = "pt1";
  if (upcomingToday[2] && !asc) { upcomingToday[2].patientId = "pt6"; upcomingToday[2].source = "Partner AI assistant"; }
  const HERO: Record<SpecialtyId, RegExp> = { "primary-care": /diabetes|hypertension/i, dermatology: /acne|rosacea/i, "med-spa": /glabellar|photodamage/i, "functional-medicine": /iron|vitamin d|fatigue/i, veterinary: /otitis|atopic/i, "surgery-center": /medial meniscus, current injury, right|diabetes|hypertension/i, "eye-care": /nuclear cataract, right|diabetes|hypertension/i, "spine-ortho": /stenosis|hypertension/i, dental: /caries|periodontitis/i, podiatry: /diabetes|ulcer|vascular/i };
  const hero = patients.find((x) => x.id === "pt5");
  if (hero) {
    hero.problems = cfg.diagnoses.filter((d) => HERO[specialty].test(d.label)).slice(0, 3);
    hero.meds = medsFor(hero.problems, cfg.meds, () => 0.9);
    if (specialty === "surgery-center") hero.meds = ["Meloxicam 15 mg daily (stopped 7 days before surgery)", ...hero.meds.filter((m) => !/meloxicam/i.test(m))];
    // Dec 20 (Yaniv: "put her on Cigna"): the hero at the surgery center is on a commercial plan, so the site shots show Cigna.
    if (specialty === "surgery-center") { hero.payer = "Cigna Open Access"; hero.memberId = `CIG${hero.memberId.replace(/^\D+/, "") || "416450243"}`; }
    if (eye) {
      hero.meds = ["Moxifloxacin 0.5% drops, right eye TID (started 3 days before surgery)", ...hero.meds.filter((m) => /metformin|lisinopril/i.test(m))];
      hero.payer = "Medicare Part B"; hero.memberId = `MED${hero.memberId.replace(/^\D+/, "")}`;
      hero.age = 71;
    }
    if (specialty === "primary-care") hero.meds = hero.meds.map((m) => (/metformin/i.test(m) ? "Metformin 500 mg BID" : m));
    if (hero.status === "new") { hero.status = "active"; hero.tags = hero.tags.filter((t) => t !== "New"); }
    if (!hero.lastVisit) hero.lastVisit = daysAgo(92);
    // Dec 21 (Yaniv: "make sure the conversations make sense"): when the sample visit recording says a blood pressure,
    // the hero's chart shows the same reading, so the chart and the conversation agree.
    // The vet sample recording is about a 62 lb dog with itchy ears who is due for rabies and DHPP.
    if (specialty === "veterinary" && hero.pet) { hero.pet = { ...hero.pet, species: "Dog", breed: "Labrador", weightLb: 62 }; hero.age = 6; hero.vitals[0].value = "62 lb"; }
    const bp = cfg.transcript.join(" ").match(/(\d{2,3}) over (\d{2,3})/);
    if (bp) { const v = hero.vitals.find((x) => x.label === "BP"); if (v) v.value = `${bp[1]}/${bp[2]}`; }
    // The earlier visit on the eye center chart is the exam that found the cataract.
    if (eye) for (const n of hero.notes) {
      n.visitType = "Cataract evaluation"; n.codes = ["92004", "92136"];
      n.sections = n.sections.map((x) => /plan/i.test(x.title) ? { ...x, body: "Went over cataract surgery and lens options. Measured the right eye for a toric lens. Surgery to be booked." } : x);
    }
    for (const n of hero.notes) {
      n.sections = n.sections.map((x) => /assess/i.test(x.title) ? { ...x, body: hero.problems.map((d) => `${d.label} (${d.code})`).join("; ") } : /subjective|history/i.test(x.title) ? { ...x, body: `Seen for ${n.visitType.toLowerCase()}. ${hero.problems[0]?.label ?? "No new concerns"}, stable.` } : x);
      n.codes = [...n.codes.filter((c) => !/^[A-Z]\d/.test(c)), ...hero.problems.slice(0, 1).map((d) => d.code)];
    }
  }

  if (eyeSides) alignEyeCharts(patients, appointments, eyeSides, cfg.diagnoses, (pr) => medsFor(pr, cfg.meds, () => 0.9));

  // Rooming and check-in for visits already under way today, and one note left to sign.
  for (const a of todays) {
    const p = patients.find((x) => x.id === a.patientId)!;
    if (insured && a.status !== "scheduled") a.copay = 30;
    if (a.status === "in-room" || a.status === "done") {
      a.rooming = {
        at: new Date(new Date(a.start).getTime() - 6 * 60000).toISOString(), by: isVet ? "Tech (front team)" : "MA (front team)",
        // Dec 21 (Yaniv): a plain reason, not the full billing description of the diagnosis. A surgery day is about the
        // procedure and a wellness exam is about the exam, so only a follow-up names the diagnosis.
        chiefComplaint: /follow/i.test(a.type) && p.problems[0] ? `Follow-up on ${plainDx(p.problems[0].label)}` : a.type,
        vitals: p.vitals.filter((v) => v.value), medsReviewed: true, allergiesReviewed: true,
      };
    }
  }
  const unsignedFor = todays.filter((a) => a.status === "done").sort((a, b) => b.start.localeCompare(a.start))[0];
  if (unsignedFor) {
    const p = patients.find((x) => x.id === unsignedFor.patientId)!;
    const vt = cfg.visitTypes.find((v) => v.name === unsignedFor.type) ?? cfg.visitTypes[0];
    p.notes.unshift({
      id: id("note"), date: unsignedFor.start, providerId: unsignedFor.providerId, visitType: unsignedFor.type, apptId: unsignedFor.id,
      sections: [
        { title: isVet ? "History" : "Subjective", body: `Here for ${unsignedFor.type.toLowerCase()}. ${p.problems[0] ? `${p.problems[0].label} is about the same since the last visit.` : "No new concerns."} No new medications.${!isVet && p.meds[0] && p.meds[0] !== "None" ? ` Patient claims ${p.meds[0].split(" ")[0].toLowerCase()} upsets the stomach. Noncompliant on weekends.` : ""}` },
        { title: isVet ? "Exam" : "Objective", body: p.vitals.filter((v) => v.value).map((v) => `${v.label} ${v.value}`).join(", ") + ". Exam otherwise unremarkable." },
        { title: "Assessment", body: p.problems.slice(0, 2).map((d) => `${d.label} (${d.code})`).join("; ") || "Well visit" },
        { title: "Plan", body: "Continue current plan. Recheck at the next visit." },
      ],
      codes: [...vt.codes, ...p.problems.slice(0, 1).map((d) => d.code)], signed: false, aiDrafted: true,
    });
  }

  // A resident's note from earlier today, waiting for the attending's attestation and cosign.
  const resident = cfg.trainees?.find((t) => !/student/i.test(t.level));
  const forCosign = resident && todays.filter((a) => a.status === "done" && a.id !== unsignedFor?.id && a.providerId === resident.supervisorId).sort((a, b) => b.start.localeCompare(a.start))[0];
  if (resident && forCosign) {
    const p = patients.find((x) => x.id === forCosign.patientId)!;
    const vt = cfg.visitTypes.find((v) => v.name === forCosign.type) ?? cfg.visitTypes[0];
    const by = traineeLine(resident);
    const signedAt = new Date(new Date(forCosign.start).getTime() + (forCosign.minutes + 20) * 60000).toISOString();
    p.notes = p.notes.filter((n) => n.apptId !== forCosign.id);
    p.notes.unshift({
      id: id("note"), date: forCosign.start, providerId: forCosign.providerId, visitType: forCosign.type, apptId: forCosign.id,
      sections: [
        { title: "Subjective", body: `Seen with ${resident.name} for ${forCosign.type.toLowerCase()}. ${p.problems[0] ? `${p.problems[0].label} is stable on the current plan.` : "No new concerns."} No new medications.` },
        { title: "Objective", body: p.vitals.filter((v) => v.value).map((v) => `${v.label} ${v.value}`).join(", ") + ". Exam otherwise unremarkable." },
        { title: "Assessment", body: p.problems.slice(0, 2).map((d) => `${d.label} (${d.code})`).join("; ") || "Well visit" },
        { title: "Plan", body: "Continue current plan. Labs before the next visit. Recheck in 3 months." },
      ],
      codes: [...vt.codes, ...p.problems.slice(0, 1).map((d) => d.code)], signed: false, aiDrafted: true, format: "SOAP",
      history: [
        { at: forCosign.start, by: "Arrow scribe", what: "Drafted a SOAP note from the visit conversation" },
        { at: signedAt, by, what: `Signed and sent to ${cfg.providers.find((x) => x.id === resident.supervisorId)?.name} for attestation and cosign` },
      ],
      cosign: { status: "pending", by, at: signedAt, supervisorId: resident.supervisorId, billCodes: vt.codes.filter((c) => /^\d/.test(c)) },
    });
  }

  // Last visit follows the schedule: a finished appointment in the past two weeks is the patient's latest visit.
  for (const a of appointments) {
    if (a.status !== "done") continue;
    const p = patients.find((x) => x.id === a.patientId);
    if (!p || (p.lastVisit && p.lastVisit >= a.start)) continue;
    p.lastVisit = a.start;
    // Someone seen this fortnight is neither new nor lapsed.
    if (p.status === "new" || p.status === "lapsed") { p.status = "active"; p.tags = p.tags.filter((t) => t !== "New" && t !== "Lapsed"); }
  }

  // ---------- inbox threads
  const threads: Thread[] = [];
  const team = ["Front desk", "Billing", "Nursing", cfg.providers[0].name];
  // A message about a recent surgery comes from someone who actually had one: the most recent finished surgery before today.
  const usedPostOp = new Set<string>();
  const recentSurgery = () => [...appointments].filter((a) => a.status === "done" && +new Date(a.start) < startOfDay(today).getTime() && (eye ? /cataract surgery/i : /surgery|excision|blepharoplasty/i).test(a.type) && !usedPostOp.has(a.patientId))
    .sort((a, b) => b.start.localeCompare(a.start))[0];
  cfg.inbound.forEach((m, i) => {
    let pt = patients[(i * 5 + 2) % patients.length];
    if (/operated on yesterday|after surgery|after knee replacement|first eye/i.test(m.subject + " " + m.body)) {
      const a = recentSurgery();
      const who = a && patients.find((p) => p.id === a.patientId);
      if (who) { pt = who; usedPostOp.add(who.id); }
    }
    const at = new Date(Date.now() - (m.minsAgo ?? i * 47 + 12) * 60000).toISOString();
    // The second knee: the visit the conversation books is on the calendar, and the chart shows the knee still to be done.
    let say = (x: string) => x;
    if (/second eye date/i.test(m.subject)) {
      // The first eye was a month ago and healed; the visit the conversation books is on the calendar for the other eye.
      const d = new Date(today.getTime() + 13 * DAY + 7.5 * 3600000);
      while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
      say = (x) => x.replaceAll("{secondEye}", d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }));
      const vt = cfg.visitTypes[0], prov = cfg.providers[0];
      for (let k = appointments.length - 1; k >= 0; k--) if (appointments[k].patientId === pt.id) appointments.splice(k, 1);
      const second = { id: id("ap"), patientId: pt.id, providerId: prov.id, start: d.toISOString(), minutes: vt.minutes, type: vt.name, status: "scheduled" as const, source: "Patient portal" as const, room: "OR 1" };
      appointments.push(second);
      eyeSides!.set(second.id, "Left");
      pt.problems = cfg.diagnoses.filter((x) => x.code === "H25.12");
      pt.lastVisit = daysAgo(28);
      if (pt.status !== "active") { pt.status = "active"; pt.tags = pt.tags.filter((t) => t !== "New" && t !== "Lapsed"); }
    }
    if (/blood thinner/i.test(m.subject) && eye && !pt.meds.some((x) => /apixaban/i.test(x))) pt.meds = [...pt.meds, "Apixaban 5 mg BID"];
    if (/second knee date/i.test(m.subject)) {
      const d = new Date(today.getTime() + 42 * DAY + 7.5 * 3600000);
      while (d.getDay() !== 4) d.setDate(d.getDate() + 1);
      say = (x) => x.replaceAll("{secondKnee}", d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }));
      const vt = cfg.visitTypes.find((v) => v.name === "Total knee replacement"), prov = cfg.providers.find((x) => /Okonjo/.test(x.name));
      if (vt && prov) appointments.push({ id: id("ap"), patientId: pt.id, providerId: prov.id, start: d.toISOString(), minutes: vt.minutes, type: vt.name, status: "scheduled", source: "Patient portal", room: "OR 2" });
      pt.problems = cfg.diagnoses.filter((x) => x.code === "M17.12");
      pt.lastVisit = daysAgo(49);
      if (pt.status === "new") { pt.status = "active"; pt.tags = pt.tags.filter((t) => t !== "New"); }
    }
    const msgs: Message[] = [];
    // A refill request is for a drug the patient actually takes.
    if (/refill/i.test(m.subject + m.body)) {
      const med = cfg.meds.find((x) => m.body.toLowerCase().includes(x.split(" ")[0].toLowerCase()));
      if (med && !pt.meds.includes(med)) pt.meds = [med, ...pt.meds.filter((x) => x !== "None")];
      if (!pt.lastVisit) pt.lastVisit = daysAgo(64);
    }
    if (i % 2 === 0 && !m.reply) {
      msgs.push({ id: id("m"), dir: "out", channel: "sms", author: "Arrow", body: `Reminder: your visit at ${cfg.practice} is coming up. Reply YES to confirm or call us to reschedule.`, at: daysAgo(6, 9), ai: true });
      msgs.push({ id: id("m"), dir: "in", channel: "sms", author: pt.name, body: "Yes, see you then.", at: daysAgo(6, 9, 4) });
    }
    if (i === 1 && !m.then) msgs.push({ id: id("m"), dir: "internal", channel: "note", author: team[0], body: "Checked the schedule, Tue 3:15 or Wed 10:00 are open.", at: daysAgo(0, 8, 2) });
    // A visit Anna booked reads the same in the conversation and beside it: it is the patient's own next visit.
    if ([m.reply, ...(m.then ?? []).map((x) => x[1])].some((x) => x?.includes("{bookedAt}"))) {
      // At the eye center the call books a clinic evaluation, so clear any surgery the sample schedule gave this patient.
      if (eye) for (let k = appointments.length - 1; k >= 0; k--) if (appointments[k].patientId === pt.id) appointments.splice(k, 1);
      let next = appointments.filter((a) => a.patientId === pt.id && a.status === "scheduled" && Date.parse(a.start) > today.getTime() + DAY).sort((a, b) => a.start.localeCompare(b.start))[0];
      if (!next) {
        const d = new Date(today.getTime() + 5 * DAY + 10.5 * 3600000);
        if (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 2);
        const vt = eye ? cfg.visitTypes.find((v) => v.name === "Cataract evaluation")! : cfg.visitTypes[0], prov = eye ? cfg.providers[3] : cfg.providers[0];
        if (eye) { const t0 = +d, t1 = t0 + vt.minutes * 60000; for (let k = appointments.length - 1; k >= 0; k--) { const a = appointments[k], s = Date.parse(a.start); if (a.providerId === prov.id && s < t1 && s + a.minutes * 60000 > t0) appointments.splice(k, 1); } }
        next = { id: id("ap"), patientId: pt.id, providerId: prov.id, start: d.toISOString(), minutes: vt.minutes, type: vt.name, status: "scheduled", source: eye ? "Arrow voice agent" : "Arrow chat agent", room: eye ? "Exam 1" : pick(rooms) };
        appointments.push(next);
      }
      const d = new Date(next.start), prov = cfg.providers.find((x) => x.id === next.providerId) ?? cfg.providers[0];
      const on = d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) + " at " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      say = (x) => x.replaceAll("{bookedWith}", prov.name).replaceAll("{bookedAt}", on);
      if (/^new patient/i.test(m.subject)) { pt.lastVisit = undefined; pt.balance = 0; if (eye) { pt.notes = []; pt.status = "new"; pt.problems = cfg.diagnoses.filter((x) => x.code === "H25.11"); pt.meds = []; } }
    }
    if (pt.pet) { const f = say, pet = pt.name.split(" ")[0]; say = (x) => f(x).replaceAll("{pet}", pet); }
    msgs.push({ id: id("m"), dir: "in", channel: m.channel, author: isVet ? pt.pet!.owner : pt.name, body: say(m.body), at });
    if (m.reply) msgs.push({ id: id("m"), dir: "out", channel: m.channel, author: "Anna", body: say(m.reply), at: new Date(Date.parse(at) + 3 * 60000).toISOString(), ai: true });
    m.then?.forEach(([who, text], k) => msgs.push({ id: id("m"), dir: who === "anna" ? "out" : "in", channel: m.channel, author: who === "anna" ? "Anna" : isVet ? pt.pet!.owner : pt.name, body: say(text), at: new Date(Date.parse(at) + (8 + k * 2) * 60000).toISOString(), ...(who === "anna" ? { ai: true } : {}) }));
    threads.push({
      id: id("th"), patientId: pt.id, subject: m.subject, messages: msgs, unread: (i < 4 || !!m.priority) && !m.reply && !m.read, status: "open",
      // Route by what the message needs: billing to billing, symptoms and refills to nursing, results to the ordering provider.
      assignee: /bill|superbill|claim/i.test(m.subject) ? "Billing" : m.priority || /refill|prior auth/i.test(m.subject + m.body) ? "Nursing" : /result|biopsy/i.test(m.subject) ? cfg.providers[0].name : "Front desk",
      priority: m.priority ?? "normal",
    });
  });
  // some resolved history
  for (let i = 0; i < 4; i++) {
    const pt = patients[(i * 7 + 3) % patients.length];
    threads.push({
      id: id("th"), patientId: pt.id, subject: pick(["Appointment confirmed", "Receipt request", "Directions", "Form received"]), unread: false, status: "done", assignee: "Front desk", priority: "normal",
      messages: [
        { id: id("m"), dir: "in", channel: pick(["sms", "email", "portal"] as const), author: pt.name, body: pick(["Thanks so much!", "Got it, see you then.", "Can you send my receipt?", "Where do I park?"]), at: daysAgo(i + 1, 14) },
        { id: id("m"), dir: "out", channel: "sms", author: "Arrow", body: "Happy to help! Let us know if you need anything else.", at: daysAgo(i + 1, 14, 3), ai: true },
      ],
    });
  }

  // ---------- claims (insurance practices) and payments
  const claims: Claim[] = [];
  const payments: Payment[] = [];
  const pastDone = appointments.filter((a) => a.status === "done").sort((a, b) => b.start.localeCompare(a.start));
  // A healthy practice: most claims go out clean and get paid. Keep it to two denials, each for a different reason,
  // and give yesterday's visits a realistic queue (one prior auth to send, a few ready). Every r() call is kept,
  // so the rest of the sample data (patients, labs, Rx, campaigns) doesn't shift.
  const MAX_DENIED = 2;
  // A surgeon group needs prior auths for its surgeries, not its office visits.
  const authMin = specialty === "spine-ortho" ? 5000 : 150;
  const deniedReasons: string[] = [];
  let yesterdayK = 0, priorAuthDone = false;
  // Two denials, two different reasons, each one that fits the claim, and each with the fix Arrow drafted.
  const denyClaim = (c: Claim, n: number) => {
    const codes = c.codes;
    const emPlusProc = codes.some((x) => /^99\d{3}$/.test(x)) && codes.some((x) => /^\d{5}$/.test(x) && !/^99/.test(x));
    const footCare = codes.some((x) => /^1172[01]$|^1105[567]$/.test(x));
    const options = eye ? (/^Medicare/.test(c.payer) ? ["CO-11", "CO-22"] : ["CO-197", "CO-11"]) : asc ? ["CO-11", "CO-197"] : footCare ? ["CO-4", "CO-27"] : emPlusProc ? ["CO-16", "CO-22"] : /^Medicare/.test(c.payer) ? ["CO-22", "CO-27"] : ["CO-27", "CO-22"];  // Medicare is often secondary; commercial plans change
    const code = options.find((x) => !deniedReasons.slice(0, n).some((y) => y.startsWith(x + ":"))) ?? options[0];
    c.denialReason = DENIAL_REASON[code];
    // Medicare denies CO-22 when another plan pays first (an employer plan, for example), so say that plainly
    c.aiNote = code === "CO-22" && /^Medicare/.test(c.payer) ? "Fix: an employer plan pays before Medicare. Bill it first, then send Medicare the balance." : DENIAL_FIX[code];
    return c.denialReason;
  };
  pastDone.forEach((a, i) => {
    const pt = patients.find((p) => p.id === a.patientId)!;
    const vt = cfg.visitTypes.find((v) => v.name === a.type)!;
    if (insured && vt.codes[0] !== "Self-pay" && i % 4 === 0) {
      const ageDays = Math.round((today.getTime() - startOfDay(new Date(a.start)).getTime()) / DAY);
      let status: ClaimStatus;
      if (ageDays <= 0) status = i % 5 === 0 && !/^Medicare Part B/.test(pt.payer) && vt.price >= authMin ? "prior-auth" : i % 3 === 0 ? "eligibility" : "ready";
      else if (ageDays < 4) status = r() < 0.94 ? "submitted" : "denied";
      else status = r() < 0.95 ? "paid" : "denied";
      const rolledDenied = status === "denied";
      if (rolledDenied && deniedReasons.length >= MAX_DENIED) status = ageDays < 4 ? "submitted" : "paid";
      if (rolledDenied && status === "denied") deniedReasons.push("");
      const capped = rolledDenied && status !== "denied";
      if (ageDays === 1 && status === "submitted" && !capped) {
        const k = yesterdayK++;
        if (!priorAuthDone && !/^Medicare/.test(pt.payer) && vt.price >= authMin) { status = "prior-auth"; priorAuthDone = true; }
        else if (k === 2) status = "eligibility";  // a new card scanned at check-in, still to verify
        else if (k % 3 === 1) status = "ready";
      }
      const billed = vt.price;
      const allowed = Math.round(billed * (0.62 + r() * 0.2));
      const copay = pick([0, 20, 30, 40]);
      const denials = ["CO-16: Missing modifier 25", "CO-197: Prior authorization required", "CO-50: Not medically necessary", "CO-22: Coordination of benefits", "CO-29: Timely filing"];
      const c: Claim = {
        id: `CLM-${2400 + i}`, patientId: pt.id, payer: pt.payer, dos: a.start, codes: vt.codes, icd: eyeSides ? eyeDx(a, eyeSides, pt) : asc ? procedureDx(a.type, pt.problems.map((d) => d.code)) : pt.problems.slice(0, 2).map((d) => d.code),
        billed, allowed: status === "paid" ? allowed : 0, paid: status === "paid" ? allowed - copay : 0, patientResp: copay, status,
        history: [{ at: a.start, text: "Encounter signed, charges captured" }],
      };
      if (status !== "eligibility") c.history.push({ at: a.start, text: "Eligibility verified (270/271): active coverage" });
      if (status === "prior-auth") c.aiNote = "Needs a prior auth. Request drafted from the chart, ready to send.";
      if (status === "ready") c.aiNote = "Codes validated. No scrubber errors.";
      if (status === "eligibility") c.aiNote = "New insurance card scanned at check-in. Arrow is checking coverage before the claim goes out.";
      if (["submitted", "paid", "denied"].includes(status)) c.history.push({ at: a.start, text: "Claim scrubbed and submitted (837P)" });
      if (status === "paid") {
        // the ERA lands 6 to 18 days after the visit, but never after today
        const lag = capped ? 9 : int(6, 18);
        const eraDays = Math.max(1, Math.min(lag, ageDays - 1));
        c.history.push({ at: new Date(new Date(a.start).getTime() + eraDays * DAY).toISOString(), text: `ERA received, $${c.paid} posted automatically` });
      }
      if (rolledDenied) pick(denials);  // keeps the random sequence; the reason is chosen below to fit the claim
      if (status === "denied") {
        const n = deniedReasons.length - 1;
        deniedReasons[n] = denyClaim(c, n);
        // the first came back in this morning's ERA; the other a few days ago
        const deniedAt = n === 0 ? new Date(today.getTime() + 7 * 3600000) : new Date(new Date(a.start).getTime() + Math.max(1, Math.min(5, ageDays - 1)) * DAY);
        c.history.push({ at: deniedAt.toISOString(), text: `Denied: ${c.denialReason}` });
      }
      claims.push(c);
      if (status === "paid") payments.push({ id: id("pay"), patientId: pt.id, amount: c.paid, at: c.history[c.history.length - 1].at, method: "Insurance (ERA)", kind: `Claim ${c.id}` });
      if (copay) payments.push({ id: id("pay"), patientId: pt.id, amount: copay, at: a.start, method: pick(["Card on file", "Tap to pay", "HSA card"]), kind: "Copay" });
    } else {
      const amt = pt.membership && r() < 0.5 ? 0 : vt.price;
      if (amt > 0) payments.push({ id: id("pay"), patientId: pt.id, amount: amt, at: a.start, method: pick(["Card on file", "Tap to pay", "Text-to-pay", "HSA card"]), kind: a.type });
    }
  });
  // Every insured practice shows at least one denial, so the AI fix is there to see: the payer bounced the most
  // recent claim that is a few days out.
  if (claims.length && !deniedReasons.length) {
    const c = claims.find((x) => x.status === "submitted" && Date.now() - new Date(x.dos).getTime() >= 2 * DAY);
    if (c) {
      c.status = "denied";
      deniedReasons.push(denyClaim(c, 0));
      c.history.push({ at: new Date(today.getTime() + 7 * 3600000).toISOString(), text: `Denied: ${c.denialReason}` });
    }
  }
  // Earlier history (days 15 to 30): the schedule only covers two weeks back, so add payments at a similar daily pace
  // so 30-day reports aren't half empty. Each is tied to a real sample patient.
  const recent = payments.filter((p) => p.method !== "Membership");
  const perDay = Math.max(1, Math.round(recent.length / 14));
  for (let dAgo = 15; dAgo <= 30; dAgo++) {
    const day = new Date(today.getTime() - dAgo * DAY);
    if (day.getDay() === 0) continue;
    for (let k = 0; k < perDay; k++) {
      const src = recent[int(0, recent.length - 1)];
      if (!src) break;
      payments.push({ ...src, id: id("pay"), patientId: patients[int(0, patients.length - 1)].id, at: daysAgo(dAgo, int(8, 17)), kind: src.method === "Insurance (ERA)" ? "ERA batch (earlier claims)" : src.kind });
    }
  }
  // At an insured practice the plan pays for the visit and the patient pays the copay, so split each billed visit in two.
  // Done after the draws above, so the rest of the sample data doesn't shift.
  if (insured) {
    const billed = new Map(cfg.visitTypes.filter((v) => v.codes[0] !== "Self-pay").map((v) => [v.name, v]));
    payments.filter((p) => billed.has(p.kind) && p.amount > 60).forEach((p, i) => {
      const copay = [20, 25, 30, 40, 50][i % 5];
      payments.push({ ...p, id: id("pay"), amount: copay, kind: "Copay" });
      Object.assign(p, { amount: p.amount - copay, method: "Insurance (ERA)", kind: "ERA batch" });
    });
  }
  if (cfg.memberships.length) {
    patients.filter((p) => p.membership).forEach((p, i) => {
      const price = Number((p.membership!.match(/\$(\d+)/) || [0, 99])[1]);
      payments.push({ id: id("pay"), patientId: p.id, amount: price, at: daysAgo((i % 28) + 1, 6), method: "Membership", kind: p.membership!.split(" (")[0] });
    });
  }

  // ---------- lab orders: three back and waiting on review, one already reviewed, one still out at the lab
  const labs: LabOrder[] = LAB_SEEDS[specialty].map((seed, i) => {
    const pt = patients[(i * 7 + 3) % patients.length];
    const orderedAt = daysAgo(i === 4 ? 1 : 3 + i, 9 + i);
    const base: LabOrder = { id: `LAB-${4100 + i}`, patientId: pt.id, providerId: cfg.providers[i % 2].id, test: seed.test, orderedAt, status: "ordered" };
    if (!seed.lines.length) return base;
    const resulted: LabOrder = { ...base, status: "resulted", resultAt: daysAgo(i === 3 ? 2 : 0, 7 + i, 12 * i), lines: seed.lines, abnormal: seed.lines.some((l) => l.flag) };
    return i === 3 ? { ...resulted, status: "reviewed", reviewedAt: daysAgo(1, 16), reviewedBy: cfg.providers[1].name, disposition: "Normal. Patient notified through the portal." } : resulted;
  });

  // ---------- prescriptions and dispensing
  const prescriptions: Prescription[] = [];
  const orders: DispenseOrder[] = [];
  for (let i = 0; i < 8; i++) {
    const pt = patients[(i * 3 + 1) % patients.length];
    const rx = pick(cfg.rx);
    prescriptions.push({ id: id("rx"), patientId: pt.id, drug: rx.drug, sig: rx.sig, qty: rx.qty, refills: int(0, 3), pharmacy: isVet ? "In-house pharmacy" : pick(["CVS #4410, Main St", "Walgreens #1182", "Costco Pharmacy", "Mail order (Amazon Pharmacy)"]), status: i < 1 ? "draft" : i < 5 ? "sent" : "filled", at: daysAgo(i, 11) });
  }
  // Drops at the eye center follow the chart: pressure drops for glaucoma, and the usual three after surgery for everyone else.
  if (eye) prescriptions.forEach((x, i) => {
    const pt = patients.find((q) => q.id === x.patientId)!;
    const rx = pt.problems.some((q) => /glaucoma/i.test(q.label)) ? cfg.rx[3] : cfg.rx[i % 3];
    Object.assign(x, { drug: rx.drug, qty: rx.qty, sig: pt.id === "pt5" ? "1 drop in the right eye 4 times a day for 1 week after surgery, then taper" : rx.sig });
    if (pt.id === "pt5") x.drug = cfg.rx[0].drug;
  });
  for (let i = 0; i < 10; i++) {
    const pt = patients[(i * 4 + 2) % patients.length];
    const items = [...products].sort(() => r() - 0.5).slice(0, int(1, 3)).map((p) => ({ productId: p.id, qty: 1 }));
    const total = items.reduce((s, it) => s + products.find((p) => p.id === it.productId)!.price * it.qty, 0);
    const status: DispenseOrder["status"] = i < 2 ? "recommended" : i < 4 ? "paid" : i < 6 ? "shipped" : "delivered";
    orders.push({ id: `ORD-${3100 + i}`, patientId: pt.id, items, total, status, at: daysAgo(i * 2, 13), autoship: r() < 0.4 });
    if (status !== "recommended") payments.push({ id: id("pay"), patientId: pt.id, amount: total, at: daysAgo(i * 2, 13), method: "Card on file", kind: "Dispensary order" });
  }

  // ---------- CRM campaigns
  const campaigns: Campaign[] = cfg.segments.map((s, i) => {
    const audience = int(18, 140);
    const sent = i === 0;
    return {
      id: id("cmp"), name: s.name, goal: s.goal, segment: s.name, audience, channels: i === 2 ? ["email"] : ["sms", "email"],
      status: sent ? "sent" : i === 1 ? "scheduled" : "draft", message: s.message,
      stats: sent ? { delivered: audience - 2, opened: Math.round(audience * 0.71), booked: Math.round(audience * 0.19), revenue: Math.round(audience * 0.19 * cfg.visitTypes[0].price) } : undefined,
    };
  });

  // ---------- finance
  const bills: Bill[] = cfg.vendors.map((v, i) => ({
    id: `BILL-${880 + i}`, vendor: v.vendor, category: v.category, amount: v.amount, due: new Date(today.getTime() + (i * 4 - 2) * DAY).toISOString(),
    status: i < 2 ? "needs approval" : i < 4 ? "scheduled" : "paid", memo: i === 0 ? "Invoice matched to PO-1142; 1 line short-shipped" : v.category === "Rent" ? "Monthly lease, autopay" : "Matched to receiving log", poMatch: i !== 0,
  }));
  // Payroll is the biggest cost for most practices; two runs in the last 30 days and one coming up.
  const payroll = Math.round((cfg.providers.length * 7200 + 3 * 2300) / 10) * 10;
  [-14, -1, 13].forEach((dd, i) => bills.push({ id: `PAY-${310 + i}`, vendor: "Payroll (Gusto)", category: "Payroll", amount: payroll, due: new Date(today.getTime() + dd * DAY).toISOString(), status: dd < 0 ? "paid" : "scheduled", memo: `Semi-monthly payroll, ${cfg.providers.length} providers and 3 staff`, poMatch: true }));
  // Dec 18: an ASC's case volume dwarfs the vendor list above, so the owner view showed a 98% margin (97% for the spine group). Real surgery
  // centers keep roughly 25 to 35 cents of each dollar. Add the month's case costs (implants and supplies, the OR team,
  // anesthesia, facility and the surgeons' share) sized to what the center actually collected, landing near 30%.
  if (asc || specialty === "spine-ortho") {
    const rent = cfg.vendors.find((v) => /rent/i.test(v.category))?.vendor ?? "Medical office landlord";
    const month = payments.filter((p) => today.getTime() - new Date(p.at).getTime() <= 30 * DAY).reduce((s, p) => s + p.amount, 0);
    const costs: [string, string, number][] = eye ? [
      ["Alcon Vision", "Intraocular lenses", 0.13], ["Johnson & Johnson Vision", "Viscoelastic and phaco supplies", 0.05], ["Medline", "Drapes and custom packs", 0.04],
      ["Payroll (Gusto)", "Payroll", 0.25], ["Summit Anesthesia Partners", "Anesthesia services", 0.06],
      ["Physician partners", "Surgeon distributions", 0.13], [rent, "Rent and facility", 0.04],
    ] : [
      ["Stryker", "Joint implants", 0.16], ["Arthrex", "Arthroscopy implants and shavers", 0.06], ["Medline", "Drapes and custom packs", 0.04],
      ["Payroll (Gusto)", "Payroll", 0.22], ["Summit Anesthesia Partners", "Anesthesia services", 0.07],
      ["Physician partners", "Surgeon distributions", 0.12], [rent, "Rent and facility", 0.03],
    ];
    // two halves of each cost, one in each half of the month, so the 14-day view lands near the same margin
    costs.forEach(([vendor, category, share], i) => [3 + i, 17 + i].forEach((ago, h) => bills.push({ id: `ASC-${410 + i * 2 + h}`, vendor, category, amount: Math.round((month * share) / 200) * 100, due: new Date(today.getTime() - ago * DAY).toISOString(), status: "paid", memo: category === "Payroll" ? "Semi-monthly payroll, OR nurses, techs and front desk" : "Matched to case log", poMatch: true })));
  }
  const accounts: BankAccount[] = [
    { id: "acc1", name: "Operating", bank: "First Republic Business", balance: int(84000, 160000), last4: "4471" },
    { id: "acc2", name: "Payroll", bank: "First Republic Business", balance: int(38000, 72000), last4: "9902" },
    { id: "acc3", name: "Tax reserve", bank: "Arrow Treasury (4.1% APY)", balance: int(22000, 51000), last4: "1180" },
  ];
  const merchants = [["Amazon Business", "Office supplies"], ["Staples", "Office supplies"], ["Uber", "Travel"], ["Google Workspace", "Software"], ["Zoom", "Software"], ["Costco", "Breakroom"], ["Shell", "Travel"], ["Canva", "Marketing"]];
  const spend: SpendTxn[] = Array.from({ length: 12 }, (_, i) => {
    const [m, c] = pick(merchants);
    return { id: id("tx"), at: daysAgo(i, int(9, 18)), merchant: m, category: c, amount: Math.round((15 + r() * 380) * 100) / 100, card: pick(["Front desk card ··2210", "Dr. card ··8841", "Practice manager card ··5530"]), receipt: r() < 0.75 };
  });

  // ---------- tasks and activity
  // "Needs you" items are derived live from the data (see briefing.ts); this only holds the ones ticked off.
  const tasks: Task[] = [];
  const activity = [
    { at: new Date(Date.now() - 6 * 60000).toISOString(), text: `Partner AI assistant booked ${patients[5].name} for ${cfg.visitTypes[0].name.toLowerCase()}`, module: "Scheduling" },
    { at: new Date(Date.now() - 22 * 60000).toISOString(), text: insured ? "ERA from Aetna auto-posted to 6 claims" : "Membership renewals collected for 9 clients", module: "Payments" },
    { at: new Date(Date.now() - 41 * 60000).toISOString(), text: "Voice agent answered 4 calls, booked 2, routed 1 to nursing", module: "Inbox" },
    { at: new Date(Date.now() - 95 * 60000).toISOString(), text: `Win-back campaign booked ${campaigns[0].stats?.booked ?? 4} visits`, module: "CRM" },
  ];

  const out: PracticeData = {
    specialty, practice: cfg.practice, kind: cfg.kind, providers: cfg.providers, visitTypes: cfg.visitTypes, products, patients, appointments,
    threads, claims, payments, campaigns, prescriptions, labs, orders, bills, accounts, spend, tasks, activity,
  };
  if (asc) out.asc = buildAsc(out, r, eyeSides);
  if (specialty === "spine-ortho") { out.payouts = buildPayouts(out); out.idr = buildIdr(out); }
  out.bankTxns = sampleFeed(out);
  return addExtras(out);
}

// ---------- eye center: who is on which day, and which eye

const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
type EyeSide = SurgCase["side"];

/**
 * Gives each visit at the eye center a patient whose history makes sense: a cataract evaluation comes before surgery,
 * the second eye follows the first by at least two weeks, glaucoma checks follow a laser, and nobody has two visits in a day.
 * Returns the eye for every visit, so charts, cases and claims all name the same one.
 */
function assignEyePatients(patients: Patient[], appointments: Appointment[], hero?: Appointment): Map<string, EyeSide> {
  const sides = new Map<string, EyeSide>();
  const pool = patients.filter((p) => p.id !== "pt5");
  const seen = new Map<string, { at: number; type: string; side: EyeSide }[]>();
  const cataract = (t: string) => /cataract surgery/i.test(t);
  const open = (h: { at: number; type: string }[]) => h.length === 0;
  let next = 0;
  for (const a of [...appointments].sort((x, y) => x.start.localeCompare(y.start))) {
    if (a === hero) { a.patientId = "pt5"; sides.set(a.id, "Right"); continue; }
    const t = +new Date(a.start);
    const past = (p: Patient) => seen.get(p.id) ?? [];
    // A patient already in the building's calendar who is due for exactly this visit.
    const due = hash(a.id) % 5 < 3 ? pool.find((p) => {
      const h = past(p), l = h[h.length - 1];
      if (!l) return false;
      const gap = (t - l.at) / DAY;
      if (cataract(a.type)) return /evaluation/i.test(l.type) ? gap >= 7 : cataract(l.type) && gap >= 14 && h.filter((x) => cataract(x.type)).length < 2;
      return /glaucoma/i.test(a.type) && /SLT/.test(l.type) && gap >= 7;
    }) : undefined;
    let p = due;
    for (let i = 0; !p && i < pool.length; i++) { const c = pool[next++ % pool.length]; if (open(past(c))) p = c; }
    // Nobody left without a visit this month: leave the slot open rather than give someone a visit that makes no sense.
    if (!p) { appointments.splice(appointments.indexOf(a), 1); continue; }
    a.patientId = p.id;
    const h = past(p);
    const first = h.find((x) => cataract(x.type));
    const side: EyeSide = /SLT|blepharoplasty|glaucoma/i.test(a.type) ? "Both"
      : cataract(a.type) && first ? (first.side === "Right" ? "Left" : "Right")
      : h.find((x) => /evaluation/i.test(x.type))?.side ?? (hash(p.id + p.name) % 9 < 5 ? "Right" : "Left");
    sides.set(a.id, side);
    seen.set(p.id, [...h, { at: t, type: a.type, side }]);
  }
  return sides;
}

/** Diagnosis codes for an eye center visit, on the eye it is for. */
const eyeCodes = (type: string, side: EyeSide) => caseDx({ procedure: isClinicVisit(type) ? (/glaucoma/i.test(type) ? "SLT" : "Cataract surgery") : type, side }).code.split(", ");
function eyeDx(a: Appointment, sides: Map<string, EyeSide>, p: Patient): string[] {
  const second = p.problems.find((x) => /^E11|^I10/.test(x.code));
  return [...eyeCodes(a.type, sides.get(a.id) ?? "Right"), ...(second ? [second.code] : [])];
}

/** The problem list and medicines follow the visits: someone booked for cataract surgery on the left eye has that cataract on the chart. */
function alignEyeCharts(patients: Patient[], appointments: Appointment[], sides: Map<string, EyeSide>, dx: { code: string; label: string }[], meds: (problems: Patient["problems"]) => string[]) {
  const byPatient = new Map<string, Appointment[]>();
  for (const a of appointments) byPatient.set(a.patientId, [...(byPatient.get(a.patientId) ?? []), a]);
  for (const p of patients) {
    const visits = byPatient.get(p.id);
    if (!visits || p.id === "pt5") continue;
    const codes = [...new Set(visits.sort((x, y) => x.start.localeCompare(y.start)).flatMap((a) => eyeCodes(a.type, sides.get(a.id) ?? "Right")))];
    p.problems = [...codes.map((c) => dx.find((x) => x.code === c)!), ...p.problems.filter((x) => /^E11|^I10/.test(x.code))];
    p.meds = meds(p.problems);
    for (const n of p.notes) {
      // The older visit on the chart is the referral exam that found the problem.
      const glaucoma = codes.includes("H40.1131");
      n.visitType = glaucoma ? "Glaucoma follow-up" : "Cataract evaluation";
      n.sections = [
        { title: "Subjective", body: `Seen for an eye exam. ${p.problems[0].label}.` },
        { title: "Assessment", body: p.problems.map((d) => `${d.label} (${d.code})`).join("; ") },
        { title: "Plan", body: "Reviewed the findings and options. Will return to go over next steps." },
      ];
      n.codes = [glaucoma ? "92012" : "92004", p.problems[0].code];
    }
  }
}

/** Surgery-center bookings: mostly the surgeon's office and the patient portal, some by the AI agents (one draw, so the rest of the sample data stays put). */
function ascSource(x: number): BookingSource {
  return x < 0.7 ? "Front desk" : x < 0.86 ? "Patient portal" : x < 0.93 ? "Arrow voice agent" : x < 0.97 ? "Arrow chat agent" : "Partner AI assistant";
}

/** The diagnosis that supports each surgery-center procedure, preferring the one already on the patient's problem list. */
function procedureDx(procedure: string, problems: string[]): string[] {
  const options: [RegExp, string[]][] = [
    [/meniscectomy|arthroscopy/i, ["S83.241A", "S83.242A"]], [/ACL/i, ["S83.511A"]], [/rotator cuff/i, ["M75.121"]],
    [/knee replacement/i, ["M17.11", "M17.12"]], [/hip replacement/i, ["M16.11"]], [/carpal tunnel/i, ["G56.01", "G56.02"]], [/trigger finger/i, ["M65.331"]],
  ];
  const codes = options.find(([re]) => re.test(procedure))?.[1];
  if (!codes) return problems.slice(0, 2);
  const primary = problems.find((c) => codes.includes(c)) ?? codes[0];
  const second = problems.find((c) => /^E11|^I10/.test(c));
  return second ? [primary, second] : [primary];
}

/** A diagnosis label as a person would say it: the coding qualifiers ("initial encounter", "current injury",
 *  "without complications") are dropped and the first letter is lowercased. */
export function plainDx(label: string): string {
  const t = label.split(/,\s*/).filter((x) => !/encounter|current injury|without complications|unspecified/i.test(x)).join(", ");
  return (t || label).replace(/^Other /, "").replace(/^\w/, (c) => c.toLowerCase());
}
