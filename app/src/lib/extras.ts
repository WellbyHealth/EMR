// Sample data for the features added on Dec 9: video visits, imaging, care plans, chronic care time (CCM), journals,
// inventory by lot, faxes and referrals, the team with roles and pay, timesheets and the activity log.
// Filled in once for every practice, including ones saved before these features existed (see store.tsx).
import type {
  AuditEvent, CarePlan, CareTimeEntry, CcmEnrollment, Fax, ImagingOrder, JournalEntry, PracticeData, Referral, Role,
  StaffMember, StockLot, StockUse, TimeEntry,
} from "./types";
import { addCampaignData } from "./campaigns";
import { addLeads } from "./leads";
import { addFinanceConnections } from "./finconnect";
import { addProcedures } from "./procedures";
import { addEligibility } from "./eligibility";
import { addDxHolds } from "./specificity";
import { addFrontDesk } from "./frontdesk";

const DAY = 86400000;

function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const iso = (ms: number) => new Date(ms).toISOString();
const at = (daysAgo: number, hour: number, min = 0) => {
  const d = new Date();
  d.setHours(hour, min, 0, 0);
  return iso(d.getTime() - daysAgo * DAY);
};

const IMAGING: Record<string, { study: string; reason: string; facility: string; report?: string; impression?: string; abnormal?: boolean }[]> = {
  "primary-care": [
    { study: "Chest X-ray, 2 views", reason: "Cough for 3 weeks", facility: "Valley Imaging Center", report: "Lungs are clear. No focal consolidation, effusion or pneumothorax. Heart size normal.", impression: "No acute cardiopulmonary process." },
    { study: "DEXA bone density", reason: "Osteoporosis screening, age 67", facility: "Valley Imaging Center", report: "Lumbar spine T-score -2.6. Left femoral neck T-score -2.1.", impression: "Osteoporosis of the lumbar spine.", abnormal: true },
    { study: "Ultrasound, abdomen complete", reason: "Elevated ALT, fatty liver?", facility: "Mercy Radiology" },
    { study: "Screening mammogram, bilateral", reason: "Annual screening", facility: "Women's Imaging of Maple" },
  ],
  dermatology: [
    { study: "Ultrasound, soft tissue neck", reason: "Enlarged lymph node near prior melanoma site", facility: "Mercy Radiology", report: "1.4 cm oval node with preserved fatty hilum.", impression: "Likely reactive lymph node. Consider follow-up ultrasound in 3 months." },
    { study: "CT chest with contrast", reason: "Melanoma stage IIB surveillance", facility: "Valley Imaging Center" },
  ],
  "med-spa": [
    { study: "Ultrasound, soft tissue face", reason: "Firm nodule after filler, rule out abscess", facility: "Mercy Radiology", report: "Well-defined hypoechoic deposit consistent with filler. No fluid collection.", impression: "Filler nodule. No abscess." },
  ],
  "functional-medicine": [
    { study: "Ultrasound, thyroid", reason: "Thyroid nodule on exam", facility: "Valley Imaging Center", report: "Right lobe 9 mm nodule, solid, isoechoic, TI-RADS 3.", impression: "TI-RADS 3 nodule. Follow-up ultrasound in 1 year.", abnormal: true },
    { study: "DEXA bone density", reason: "Long-term PPI use, perimenopause", facility: "Valley Imaging Center" },
  ],
  veterinary: [
    { study: "Radiographs, thorax 3 views", reason: "Cough and exercise intolerance", facility: "In-house digital X-ray", report: "Mild generalized cardiomegaly. Lungs clear.", impression: "Cardiomegaly. Recommend echocardiogram.", abnormal: true },
    { study: "Abdominal ultrasound", reason: "Vomiting, elevated liver values", facility: "Mobile Vet Imaging" },
  ],
  podiatry: [
    { study: "X-ray, right foot, 3 views", reason: "Ulcer under the 1st metatarsal head, rule out osteomyelitis", facility: "Westside Imaging", report: "No cortical erosion or periosteal reaction. Soft tissue swelling plantar to the 1st MTP joint.", impression: "No radiographic sign of osteomyelitis." },
    { study: "MRI, left forefoot without contrast", reason: "3rd interspace pain, suspected Morton's neuroma", facility: "Westside Imaging", report: "8 mm dumbbell-shaped mass in the 3rd intermetatarsal space.", impression: "Consistent with Morton's neuroma.", abnormal: true },
    { study: "Arterial Doppler with ABI, both legs", reason: "Faint pedal pulses with a diabetic foot ulcer", facility: "Mercy Vascular Lab" },
  ],
  "eye-care": [
    { study: "Optical biometry (IOLMaster), right eye", reason: "Lens choice before cataract surgery", facility: "Clearsight Eye Center", report: "Axial length 23.62 mm. K1 43.25 D, K2 44.75 D at 92 degrees. Corneal astigmatism 1.50 D.", impression: "Toric lens suggested, T3, +21.0 D, for a plano target." },
    { study: "OCT, optic nerve, both eyes", reason: "Primary open-angle glaucoma, yearly check", facility: "Clearsight Eye Center", report: "Average nerve fiber layer 78 microns right, 82 microns left. Thinning in the lower quadrant of the right eye.", impression: "Mild glaucoma damage in the right eye, unchanged from last year.", abnormal: true },
    { study: "Visual field test (24-2), both eyes", reason: "Primary open-angle glaucoma", facility: "Clearsight Eye Center" },
  ],
  "surgery-center": [
    { study: "X-ray, right knee, standing, 3 views", reason: "Templating before total knee replacement", facility: "Riverbend Orthopedic Surgery Center", report: "Bone-on-bone medial joint space with osteophytes. Varus alignment 7 degrees.", impression: "Severe medial compartment osteoarthritis. Templated for a size 5 femur and size 4 tibia.", abnormal: true },
    { study: "MRI, right shoulder without contrast", reason: "Weakness and night pain after a fall", facility: "Lenox Imaging", report: "Full-thickness supraspinatus tear, 2.4 cm, retracted to the humeral head. No muscle atrophy.", impression: "Repairable full-thickness rotator cuff tear.", abnormal: true },
  ],
};

const STOCK: Record<string, [string, string, string, number, number, string][]> = {
  // item, category, unit, cost per unit, reorder at, vendor
  "primary-care": [["Influenza vaccine (Fluzone HD)", "Vaccines", "dose", 62, 20, "Sanofi"], ["Tdap vaccine (Boostrix)", "Vaccines", "dose", 41, 10, "GSK"], ["Shingrix", "Vaccines", "dose", 172, 6, "GSK"], ["Ceftriaxone 1 g", "Injectables", "vial", 4, 10, "McKesson"], ["Kenalog-40 (triamcinolone)", "Injectables", "mL", 9, 10, "Henry Schein"]],
  dermatology: [["Lidocaine 1% with epinephrine", "Injectables", "mL", 0.6, 100, "Henry Schein"], ["Kenalog-10", "Injectables", "mL", 7, 15, "Henry Schein"], ["Botox 100 units", "Neurotoxins", "units", 6.1, 200, "Allergan"], ["Liquid nitrogen", "Supplies", "liter", 2.5, 40, "Airgas"]],
  "med-spa": [["Botox 100 units", "Neurotoxins", "units", 6.1, 300, "Allergan"], ["Dysport 300 units", "Neurotoxins", "units", 1.9, 600, "Galderma"], ["Juvederm Ultra XC", "Fillers", "syringe", 285, 6, "Allergan"], ["Restylane Lyft", "Fillers", "syringe", 270, 6, "Galderma"], ["Semaglutide 2.5 mg/mL", "GLP-1", "mL", 38, 10, "Empower Pharmacy"]],
  "functional-medicine": [["Vitamin B12 (cyanocobalamin) 1000 mcg/mL", "Injectables", "mL", 1.8, 30, "Empower Pharmacy"], ["NAD+ 500 mg", "IV", "vial", 64, 8, "Olympia Pharmacy"], ["Myers' cocktail kit", "IV", "kit", 28, 10, "Olympia Pharmacy"], ["Glutathione 200 mg/mL", "Injectables", "mL", 5, 20, "Empower Pharmacy"]],
  veterinary: [["Rabies vaccine (1 year)", "Vaccines", "dose", 3.2, 30, "Covetrus"], ["DHPP vaccine", "Vaccines", "dose", 4.1, 30, "Covetrus"], ["Cerenia 10 mg/mL", "Injectables", "mL", 7.5, 20, "Zoetis"], ["Convenia", "Injectables", "mL", 22, 10, "Zoetis"]],
  "eye-care": [["Phaco pack", "OR supplies", "kit", 95, 30, "Alcon"], ["Viscoelastic (Healon)", "OR supplies", "syringe", 42, 30, "Johnson & Johnson Vision"], ["Trypan blue", "OR supplies", "syringe", 38, 10, "Dutch Ophthalmic"], ["Moxifloxacin, intracameral", "Injectables", "vial", 12, 30, "ImprimisRx"], ["Balanced salt solution, 500 mL", "OR supplies", "bottle", 11, 40, "Alcon"]],
  "surgery-center": [["Knee arthroscopy pack", "OR supplies", "kit", 96, 15, "Medline"], ["Shaver blade", "OR supplies", "each", 165, 20, "Arthrex"], ["Bone cement, 40 g", "OR supplies", "bag", 82, 24, "Stryker"], ["Ropivacaine 0.5%", "Injectables", "vial", 9, 30, "McKesson"], ["Cefazolin 2 g", "Injectables", "vial", 6, 40, "McKesson"]],
  podiatry: [["Dexamethasone sodium phosphate 4 mg/mL", "Injectables", "mL", 1.2, 30, "Henry Schein"], ["Lidocaine 1%", "Injectables", "mL", 0.4, 100, "McKesson"], ["Silver alginate dressing 4x4", "Wound care", "each", 6.5, 40, "Smith+Nephew"], ["Felt offloading pads", "Wound care", "sheet", 4.2, 20, "Hapad"], ["Sterile nail nippers, single use", "Supplies", "each", 3.8, 50, "Henry Schein"]],
};

// Two sites per sample practice, so multi-location views have something to show.
const SITES: Record<string, [string, string][]> = {
  "primary-care": [["Downtown", "Portland, OR"], ["Northside", "Vancouver, WA"]],
  dermatology: [["Main Street", "Austin, TX"], ["Lakeway", "Lakeway, TX"]],
  "med-spa": [["Uptown", "Dallas, TX"], ["Plano", "Plano, TX"]],
  "functional-medicine": [["Boulder", "Boulder, CO"], ["Denver", "Denver, CO"]],
  veterinary: [["Oak Street", "Sacramento, CA"], ["Midtown", "Sacramento, CA"]],
  "eye-care": [["Surgery center", "Raleigh, NC"], ["Eye clinic", "Raleigh, NC"]],
  "surgery-center": [["Riverbend ASC", "Columbus, OH"], ["Eastside Sports Clinic", "Columbus, OH"]],
  "spine-ortho": [["Midtown", "New York, NY"], ["Great Neck", "Great Neck, NY"]],
  podiatry: [["Westside", "Phoenix, AZ"], ["Scottsdale", "Scottsdale, AZ"]],
};

export function addLocations(d: PracticeData): PracticeData {
  if (d.locations?.length) return d;
  const sites = SITES[d.specialty] ?? [["Main", ""], ["Second site", ""]];
  d.locations = sites.map(([name, city], i) => ({ id: `loc${i + 1}`, name, city }));
  // The first clinician (the owner) and every other one after them anchor the main site; the rest work at the second.
  // At the eye center every surgeon operates at the surgery center and the optometrist runs the clinic.
  d.providers.forEach((p, i) => { p.locationId = d.locations![d.specialty === "eye-care" ? (/^OD/.test(p.role) ? 1 : 0) : i % 2 === 0 ? 0 : 1].id; });
  return d;
}

/** Clinicians at a site, or everyone when looking at all sites. */
export const siteProviders = (d: PracticeData, site: string) => (site === "all" ? d.providers : d.providers.filter((p) => p.locationId === site));

/** Location of an appointment: the site of the clinician it's booked with. */
export const apptLocation = (d: PracticeData, providerId: string) => d.providers.find((p) => p.id === providerId)?.locationId ?? d.locations?.[0]?.id;

export function addExtras(d: PracticeData): PracticeData {
  addLocations(d);
  addLeads(d);
  const r = rng(`${d.specialty}:extras`);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const pts = d.patients.filter((p) => p.status !== "new");
  const prov = d.providers[0];
  const isVet = d.kind === "vet";

  // Video visits: telehealth visit types are video, plus one follow-up later today in every practice.
  if (!d.appointments.some((a) => a.video)) {
    d.appointments.forEach((a) => { if (/telehealth|video/i.test(a.type)) a.video = true; });
    const later = d.appointments.filter((a) => a.status === "scheduled" && new Date(a.start).getTime() > Date.now() && new Date(a.start).toDateString() === new Date().toDateString());
    // Never a surgery: a surgery center has no visit type that can happen over video.
    // An eye check needs the slit lamp, so it is never a video visit either.
    const v = d.specialty === "eye-care" ? undefined : later.find((a) => /follow|check|consult|recheck|post/i.test(a.type)) ?? (d.asc ? undefined : later[0]);
    if (v) v.video = true;
  }

  const videoPt = d.appointments.find((a) => a.video && a.status === "scheduled" && new Date(a.start).getTime() > Date.now() && new Date(a.start).toDateString() === new Date().toDateString())?.patientId;

  if (!d.imaging) {
    d.imaging = (IMAGING[d.specialty] ?? []).map((s, i): ImagingOrder => {
      // The eye studies go to patients who have that problem: the biometry to the cataract patient up next, the glaucoma tests to glaucoma patients.
      const p = (d.specialty === "eye-care" ? (i === 0 ? pts.find((x) => x.id === "pt5") : pts.filter((x) => x.problems.some((c) => /glaucoma/i.test(c.label)))[i]) : undefined) ?? pts[(i * 3 + 2) % pts.length];
      const done = !!s.report;
      return {
        id: `IMG-${410 + i}`, patientId: p.id, providerId: d.providers[i % d.providers.length].id, study: s.study, reason: s.reason, facility: s.facility,
        orderedAt: at(8 - i, 10), status: done ? "resulted" : i % 2 ? "scheduled" : "ordered", scheduledFor: done ? undefined : at(-(i + 2), 9),
        resultAt: done ? at(1, 15 - i) : undefined, report: s.report, impression: s.impression, abnormal: s.abnormal,
      };
    });
  }

  // Care plans for patients with chronic problems.
  if (!d.carePlans) {
    // The patient with today's video visit comes first, so the patient app preview shows the whole flow.
    const chronic = [...pts.filter((p) => p.id === videoPt && p.problems.length > 0), ...pts.filter((p) => p.id !== videoPt && (d.specialty === "eye-care" ? p.problems.some((x) => /^E11|^I10/.test(x.code)) : p.problems.length > 0))].slice(0, isVet ? 2 : 4);
    d.carePlans = chronic.map((p, i): CarePlan => {
      const cond = p.problems.slice(0, 2).map((x) => x.label);
      const dm = p.problems.some((c) => /diabet/i.test(c.label));
      const htn = p.problems.some((c) => /hypertens/i.test(c.label));
      const goals = [
        dm ? { text: "Bring A1c under 7%", target: "A1c < 7.0% by March" } : htn ? { text: "Blood pressure under 130/80", target: "Home readings < 130/80" } : { text: `Fewer flare-ups of ${cond[0]?.toLowerCase() ?? "symptoms"}`, target: "No more than 1 a month" },
        { text: "Take medicines as prescribed", target: "No missed doses in a week" },
        isVet ? { text: "Keep a healthy weight", target: `${(p.pet?.weightLb ?? 40) - 3} lb by spring` } : { text: "Walk most days", target: "30 minutes, 5 days a week" },
      ];
      return {
        id: `CP-${210 + i}`, patientId: p.id, title: dm ? "Diabetes care plan" : htn ? "Blood pressure care plan" : cond.length ? `${cond[0]} care plan` : "Care plan", conditions: cond,
        goals: goals.map((g, k) => ({ id: `g${i}${k}`, ...g, status: k === 0 && i % 2 ? "needs attention" : k === 2 && i === 0 ? "met" : "on track" })),
        actions: [
          { id: `a${i}0`, text: dm ? "Recheck A1c in 3 months" : "Recheck at next visit", owner: "Provider", done: false },
          { id: `a${i}1`, text: "Monthly check-in call with the care team", owner: "Care team", done: i % 2 === 0 },
          { id: `a${i}2`, text: htn ? "Log home blood pressure twice a week" : dm ? "Check fasting sugar 3 mornings a week" : "Log symptoms in the journal", owner: "Patient", done: false },
          { id: `a${i}3`, text: isVet ? "Two walks a day, measured meals" : "Walk 30 minutes after dinner", owner: "Patient", done: i % 2 === 1 },
        ],
        reviewBy: iso(Date.now() + (20 + i * 9) * DAY), updatedAt: at(6 + i * 4, 11), updatedBy: d.providers[i % d.providers.length].name, shared: i !== 2,
      };
    });
  }

  // Chronic care management: insurance practices only (CCM is a Medicare and payer program).
  if (!d.ccm) {
    if (d.kind === "insurance" && d.specialty !== "surgery-center" && d.specialty !== "eye-care") {
      const enrolled = pts.filter((p) => p.problems.length >= 1).slice(0, 7);
      d.ccm = enrolled.map((p, i): CcmEnrollment => ({ patientId: p.id, consentAt: at(40 + i * 11, 10), consentBy: i % 2 ? "Verbal, by phone" : "Signed in the patient app", program: p.problems.length >= 2 || i < 5 ? "CCM" : "PCM" }));
      const staff = ["Devon Shaw, MA", "Nurse Alicia Gomez", prov.name];
      const acts = ["Monthly check-in call", "Medication review", "Care plan update", "Coordinated with pharmacy on refill", "Reviewed home BP log", "Called patient about lab results", "Arranged transportation to imaging"];
      const month0 = new Date(); month0.setDate(1); month0.setHours(8, 0, 0, 0);
      const daysIn = Math.max(1, Math.floor((Date.now() - month0.getTime()) / DAY));
      d.careTime = enrolled.flatMap((p, i) => {
        const goal = [24, 41, 14, 19, 9, 33, 6][i] ?? 10;
        const out: CareTimeEntry[] = [];
        let left = goal;
        let k = 0;
        while (left > 0) {
          const m = Math.min(left, int(4, 14));
          out.push({ id: `ct${i}${k}`, patientId: p.id, at: iso(month0.getTime() + Math.floor(r() * daysIn) * DAY + int(9, 16) * 3600000), minutes: m, by: pick(staff), activity: pick(acts) });
          left -= m; k++;
        }
        return out;
      });
    } else { d.ccm = []; d.careTime = []; }
  }

  // Patient journals: food, sleep, symptoms and mood logged in the patient app.
  if (!d.journals) {
    const who = [...pts.filter((p) => p.id === videoPt), ...pts.filter((p) => p.id !== videoPt)].slice(0, 3);
    const food = ["Oatmeal with berries, black coffee", "Grilled chicken salad", "Salmon, rice and broccoli", "Greek yogurt and almonds", "Turkey sandwich, apple", "Pasta with vegetables, small portion"];
    const sym = isVet ? ["Coughed twice after the walk", "Ate all breakfast, normal energy", "Scratching left ear", "Vomited once in the morning"] : ["Mild headache in the afternoon", "Tingling in feet at night", "Bloating after dinner", "Felt dizzy standing up", "No symptoms today"];
    d.journals = who.flatMap((p, i) => Array.from({ length: 9 }, (_, k): JournalEntry => {
      const kind = (["food", "sleep", "symptom", "mood", "activity"] as const)[(k + i) % 5];
      const base = { id: `jr${i}${k}`, patientId: p.id, at: iso(Math.min(Date.now() - (k + 1) * 20 * 60000, new Date(at(Math.floor(k / 2), [8, 22, 14, 19, 17][(k + i) % 5], 10 * (k % 5))).getTime())), kind };
      if (kind === "food") return { ...base, text: pick(food) };
      if (kind === "sleep") { const h = Math.round((5.5 + r() * 3) * 2) / 2; return { ...base, text: `Slept ${h} hours${h < 6.5 ? ", woke up twice" : ""}`, value: h }; }
      if (kind === "symptom") { const s = pick(sym); const v = /No symptoms|normal energy/.test(s) ? 0 : int(2, 6); return { ...base, text: s, value: v }; }
      if (kind === "mood") { const v = int(2, 5); return { ...base, text: ["", "Rough day", "Tired", "Okay", "Good", "Great"][v], value: v }; }
      const m = int(15, 45); return { ...base, text: `Walked ${m} minutes`, value: m };
    }));
  }

  // Inventory by lot and expiry.
  if (!d.stock) {
    const items = STOCK[d.specialty] ?? [];
    const lots: StockLot[] = [];
    items.forEach(([item, category, unit, cost, reorderAt, vendor], i) => {
      const n = i === 1 ? 1 : i % 2 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const low = i === 1 && k === n - 1;
        lots.push({
          id: `lot${i}${k}`, item, category, unit, costPerUnit: cost, reorderAt, vendor,
          lot: `${item.replace(/[^A-Z]/g, "").slice(0, 2) || "LT"}${int(1000, 9999)}${String.fromCharCode(65 + k)}`,
          expires: iso(Date.now() + (k === 0 && i === 2 ? 24 : 70 + int(0, 300)) * DAY),
          qty: low ? Math.max(1, Math.floor(reorderAt / 2)) : reorderAt * int(2, 4),
          location: k ? "Back stock, room 2" : category === "Vaccines" ? "Vaccine fridge" : "Med room",
        });
      }
    });
    d.stock = lots;
    d.stockUse = lots.slice(0, 4).map((l, i): StockUse => ({ id: `su${i}`, at: at(i, 10 + i), item: l.item, lot: l.lot, qty: l.unit === "units" ? 20 + i * 4 : 1, unit: l.unit, patientId: pts[i].id, by: d.providers[i % d.providers.length].name, note: "Used at visit" }));
  }

  // Faxes and referrals.
  if (!d.faxes) {
    const spine = d.specialty === "spine-ortho";
    const pod = d.specialty === "podiatry";
    const eye = d.specialty === "eye-care";
    const docs = isVet
      ? [["Riverside Animal ER", "Emergency visit summary"], ["IDEXX Reference Labs", "Lab report"], ["Pawsome Boarding", "Vaccine record request"]]
      : eye
      ? [["Dr. Anita Rao, Optometry", "Referral letter"], ["Retina Associates", "Consult note"], ["Humana Gold", "Prior authorization decision"], ["Dr. Robert Hale, Family Medicine", "History and physical"], ["UnitedHealthcare", "Records request"]]
      : pod
      ? [["Dr. Robert Hale, Family Medicine", "Referral letter"], ["Westside Imaging", "Imaging report"], ["Humana Gold", "Prior authorization decision"], ["Dr. Robert Hale, Family Medicine", "Diabetic shoe certification"], ["UnitedHealthcare", "Records request"]]
      : spine
      ? [["Lenox Hill Radiology", "MRI report"], ["Dr. Robert Hale, Family Medicine", "Referral letter"], ["Aetna Open Access", "Prior authorization decision"], ["Workers' comp carrier", "Records request"], ["Hudson Physical Therapy", "Progress note"]]
      : [["Mercy Hospital", "Discharge summary"], ["Dr. Linda Park, Cardiology", "Consult note"], ["CVS Pharmacy #4471", "Prior authorization request"], ["Blue Cross PPO", "Records request"], ["Valley Imaging Center", "Imaging report"]];
    d.faxes = docs.map(([from, docType], i): Fax => {
      const p = pts[(i * 5 + 1) % pts.length];
      return {
        id: `FX-${720 + i}`, from, fromNumber: `(555) ${int(200, 899)}-${int(1000, 9999)}`, pages: int(1, 9), receivedAt: iso(Math.min(new Date(at(i < 3 ? 0 : 1, 8 + i * 2, 15)).getTime(), Date.now() - (3 - Math.min(i, 2)) * 40 * 60000)),
        docType, patientId: i === docs.length - 1 && !isVet ? undefined : p.id, status: i < 3 ? "new" : "filed", dir: "in",
        summary: eye && docType === "Referral letter" ? "Cataract in the right eye, best corrected vision 20/70 with glare at night. Asking for a cataract surgery evaluation."
          : eye && docType === "Consult note" ? "Retina exam before cataract surgery. No diabetic retinopathy, maculas flat in both eyes. Clear to proceed."
          : eye && docType === "Prior authorization decision" ? "Upper eyelid blepharoplasty (15823), both eyes, approved. Valid for 90 days."
          : eye && docType === "History and physical" ? "Pre-op exam for cataract surgery. Blood pressure and diabetes controlled. Cleared for surgery with monitored anesthesia care."
          : pod && docType === "Referral letter" ? "Diabetic patient with a new ulcer under the right great toe. Asking for wound care and a diabetic foot exam."
          : pod && docType === "Imaging report" ? "Right foot X-ray: no cortical erosion or periosteal reaction. Soft tissue swelling under the 1st MTP joint."
          : pod && docType === "Prior authorization decision" ? "Custom molded orthotics (L3000) approved, one pair. Valid for 90 days."
          : docType === "Diabetic shoe certification" ? "Signed certifying statement for therapeutic shoes and inserts (A5500, A5512). Diabetes with peripheral neuropathy and callus formation."
          : docType === "MRI report" ? "Lumbar MRI: L4-5 disc herniation with moderate central stenosis and right L5 nerve root contact. No fracture."
          : docType === "Referral letter" ? "Six weeks of right leg pain despite PT and NSAIDs. Asking for a spine surgery consult."
          : docType === "Prior authorization decision" ? "L4-5 transforaminal epidural steroid injection approved. Valid for 60 days, one level."
          : docType === "Progress note" ? "8 of 12 PT visits done. Back pain down from 7 to 4. Still limited sitting more than 30 minutes."
          : docType === "Records request" && spine ? "Carrier requests the op note and last 2 visit notes for a claim review."
          : docType === "Discharge summary" ? `Admitted 3 days for community-acquired pneumonia. Discharged on amoxicillin-clavulanate. Follow-up with primary care within 7 days.`
          : docType === "Consult note" ? "Echo shows preserved EF 60%. Recommends continuing current BP medicines and a lipid recheck in 3 months."
          : docType === "Prior authorization request" ? "Pharmacy asks for prior authorization for a GLP-1 refill. Needs last A1c and BMI."
          : docType === "Records request" ? "Payer requests the last 2 visit notes for a claim review. No patient named on the cover sheet."
          : docType === "Emergency visit summary" ? "Seen overnight for vomiting. X-rays normal. Sent home on maropitant. Recheck with primary vet in 48 hours."
          : `${docType} for ${p.name}.`,
        ...(i >= 3 ? { filedAt: at(1, 12), filedBy: "Maria Lopez" } : {}),
      };
    });
  }
  if (!d.referrals) {
    const outTo = isVet
      ? [["Animal Specialty Center", "Cardiology"], ["Veterinary Dermatology Clinic", "Dermatology"]]
      : d.specialty === "eye-care" ? [["Retina Associates", "Retina"], ["Eastside Cornea Specialists", "Cornea"]]
      : d.specialty === "surgery-center" ? [["Hudson Physical Therapy", "Physical therapy"]]
      : d.specialty === "podiatry" ? [["Westside Imaging", "MRI"], ["Mercy Vascular Surgery", "Vascular surgery"], ["Desert Physical Therapy", "Physical therapy"]]
      : d.specialty === "spine-ortho" ? [["Lenox Hill Radiology", "MRI"], ["Manhattan Pain Management", "Pain management"], ["Hudson Physical Therapy", "Physical therapy"], ["Midtown Neurology", "EMG and nerve study"]]
      : [["Dr. Linda Park, Cardiology", "Cardiology"], ["Lakeside Endocrinology", "Endocrinology"], ["Northside Physical Therapy", "Physical therapy"], ["Valley Gastroenterology", "Gastroenterology"]];
    const statuses: Referral["status"][] = ["sent", "scheduled", "seen", "draft"];
    d.referrals = [
      ...outTo.map(([party, specialty], i): Referral => {
        const p = pts[(i * 4 + 3) % pts.length];
        const st = statuses[i % statuses.length];
        const hist = [{ at: at(14 - i * 3, 11), text: `Referral created by ${d.providers[i % d.providers.length].name}` }];
        if (st !== "draft") hist.push({ at: at(14 - i * 3, 11, 20), text: `Sent by fax to ${party} with the last note, problem list and medicines` });
        if (st === "scheduled" || st === "seen") hist.push({ at: at(9 - i, 9), text: `${party} booked the visit` });
        if (st === "seen") hist.push({ at: at(2, 16), text: "Consult note received and filed to the chart" });
        return { id: `REF-${530 + i}`, patientId: p.id, dir: "out", party, specialty, reason: d.specialty === "eye-care" ? (specialty === "Retina" ? "Retina check before cataract surgery" : "Corneal swelling, left eye, before cataract surgery") : d.specialty === "podiatry" ? (specialty === "MRI" ? "Left forefoot pain, rule out Morton's neuroma" : specialty === "Vascular surgery" ? "ABI 0.82 with a nonhealing diabetic foot ulcer" : "Plantar fasciitis, 8 weeks, stretching and gait training") : specialty === "MRI" ? "Lumbar MRI before surgical consult" : specialty === "Pain management" ? "L4-5 epidural steroid injection" : specialty === "EMG and nerve study" ? "Right leg numbness, rule out radiculopathy" : specialty === "Physical therapy" && d.specialty === "spine-ortho" ? "Post-op rehab after L4-5 microdiscectomy" : specialty === "Physical therapy" && d.specialty === "surgery-center" ? "Post-op rehab after right knee arthroscopy" : specialty === "Cardiology" ? "Palpitations and abnormal ECG" : specialty === "Endocrinology" ? "A1c above goal on two medicines" : specialty === "Physical therapy" ? "Low back pain, 6 weeks" : `Evaluation by ${specialty.toLowerCase()}`, status: st, at: hist[0].at, via: "fax", urgency: i === 0 ? "urgent" : "routine", history: hist };
      }),
      ...[0, 1].map((i): Referral => {
        const p = pts[(i * 6 + 7) % pts.length];
        return { id: `REF-${560 + i}`, patientId: p.id, dir: "in", party: d.specialty === "eye-care" ? (i ? "Dr. Marcus Bell, Optometry" : "Dr. Anita Rao, Optometry") : i ? (d.specialty === "spine-ortho" || d.specialty === "surgery-center" ? "Midtown Urgent Care" : d.specialty === "podiatry" ? "Desert Urgent Care" : "Maple Urgent Care") : "Dr. Robert Hale, Family Medicine", specialty: d.specialty === "eye-care" ? (i ? "Glaucoma evaluation" : "Cataract evaluation") : d.specialty === "surgery-center" ? "Orthopedic surgery" : d.specialty === "podiatry" ? (i ? "Ingrown toenail" : "Diabetic foot ulcer") : d.specialty === "spine-ortho" ? (i ? "Orthopedic consult" : "Spine surgery consult") : "New patient", reason: d.specialty === "eye-care" ? (i ? "Eye pressure 27 in both eyes, family history of glaucoma" : "Cataract, right eye, 20/70 with glare at night") : d.specialty === "podiatry" ? (i ? "Infected ingrown toenail, started on cephalexin" : "New ulcer under the right great toe, A1c 8.1") : d.specialty === "surgery-center" ? (i ? "Knee injury at work, MRI shows meniscus tear" : "Right knee osteoarthritis, failed injections, ready for replacement") : d.specialty === "spine-ortho" ? (i ? "Knee injury at work, MRI shows meniscus tear" : "Lumbar stenosis, failed 6 weeks of PT") : i ? "Follow-up after urgent care visit" : "Establish care, moving to the area", status: i ? "booked" : "received", at: at(i + 1, 10), via: "fax", urgency: "routine", history: [{ at: at(i + 1, 10), text: "Referral received by fax and matched to the patient" }, ...(i ? [{ at: at(0, 9), text: "Visit booked" }] : [])] };
      }),
    ];
  }

  // The team: every clinician plus front desk, a medical assistant and billing.
  if (!d.team) {
    const roleFor = (i: number): Role => (i === 0 ? "Owner" : "Clinician");
    const team: StaffMember[] = d.providers.map((p, i) => ({
      id: `st${i}`, name: p.name, email: `${p.name.replace(/^(Dr\.?|Coach)\s+/i, "").split(" ")[0].toLowerCase()}@${d.practice.toLowerCase().replace(/[^a-z]+/g, "")}.com`,
      role: roleFor(i), providerId: p.id, twoStep: true, status: "active", lastActive: iso(Date.now() - (i + 1) * 7 * 60000),
      pay: i === 0 ? { type: "salary", annual: 260000 } : { type: "production", percent: 34 + (i % 2) * 4, base: 6000 },
    }));
    const dom = team[0].email.split("@")[1];
    team.push(
      { id: "st-fd", name: "Maria Lopez", email: `maria@${dom}`, role: "Front desk", twoStep: true, status: "active", lastActive: iso(Date.now() - 3 * 60000), pay: { type: "hourly", rate: 24 } },
      { id: "st-ma", name: "Devon Shaw", email: `devon@${dom}`, role: "Medical assistant", twoStep: false, status: "active", lastActive: iso(Date.now() - 18 * 60000), pay: { type: "hourly", rate: 26 } },
      { id: "st-bl", name: "Ana Ruiz", email: `ana@${dom}`, role: "Billing", twoStep: true, status: "active", lastActive: iso(Date.now() - 2 * 3600000), pay: { type: "hourly", rate: 31 } },
      { id: "st-inv", name: "Jordan Kim", email: `jordan@${dom}`, role: "Front desk", twoStep: false, status: "invited", pay: { type: "hourly", rate: 22 } },
    );
    d.team = team;
    d.security = { requireTwoStep: false, sessionMinutes: 30 };
  }
  if (!d.timesheets) {
    const hourly = (d.team ?? []).filter((m) => m.pay.type === "hourly" && m.status === "active");
    const out: TimeEntry[] = [];
    hourly.forEach((m, i) => {
      for (let k = 13; k >= 0; k--) {
        const day = new Date(Date.now() - k * DAY);
        if (day.getDay() === 0 || day.getDay() === 6) continue;
        const start = new Date(day); start.setHours(7 + (i % 2), 30 + int(0, 25), 0, 0);
        if (k === 0) { if (Date.now() > start.getTime()) out.push({ id: `te${i}${k}`, staffId: m.id, in: iso(start.getTime()), breakMin: 0 }); continue; }
        const len = (8 + (r() < 0.2 ? 1.5 : 0) + r() * 0.6) * 3600000;
        out.push({ id: `te${i}${k}`, staffId: m.id, in: iso(start.getTime()), out: iso(start.getTime() + len + 30 * 60000), breakMin: 30, ...(k === 3 && i === 1 ? { note: "Missed clock-out, fixed by manager" } : {}) });
      }
    });
    d.timesheets = out;
  }
  if (!d.audit) {
    const ev: [number, string, string, string][] = [
      [4, "Maria Lopez", "Opened chart", pts[0].name], [9, prov.name, "Signed note", pts[1].name], [16, "Ana Ruiz", "Submitted claims", "6 claims"],
      [27, "Devon Shaw", "Recorded vitals", pts[2].name], [41, prov.name, "Sent prescription", pts[3].name], [58, "Maria Lopez", "Exported", "Today's schedule (PDF)"],
      [75, "Ana Ruiz", "Viewed", "Owner view"], [96, prov.name, "Changed role", "Devon Shaw to Medical assistant"], [130, "Maria Lopez", "Signed in", "Two-step code"],
    ];
    d.audit = ev.map(([min, who, action, target], i): AuditEvent => ({ id: `au${i}`, at: iso(Date.now() - min * 60000), who, action, target, device: i % 3 ? "Mac · Safari" : "iPhone · Arrow app" }));
  }
  addCampaignData(d);
  // Finance: the payroll provider and card program behind the sample payroll bills and card spend.
  addFinanceConnections(d);
  addProcedures(d);
  addDxHolds(d);
  addEligibility(d);
  addFrontDesk(d);
  return d;
}

/** Add a line to the activity log. Every change made through the app's screens calls this. */
export function logAudit(d: PracticeData, action: string, target: string, who?: string) {
  d.audit = d.audit ?? [];
  d.audit.unshift({ id: `au${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, at: new Date().toISOString(), who: who ?? d.providers[0].name, action, target, device: "This browser" });
  if (d.audit.length > 400) d.audit.length = 400;
}

/** Minutes of care time this calendar month for a patient, and what can be billed for it. */
export function ccmMonth(d: PracticeData, patientId: string) {
  const m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
  const minutes = (d.careTime ?? []).filter((t) => t.patientId === patientId && new Date(t.at) >= m0).reduce((s, t) => s + t.minutes, 0);
  const program = d.ccm?.find((e) => e.patientId === patientId)?.program ?? "CCM";
  // Clinical-staff CCM: 99490 for the first 20 minutes, 99439 for each additional 20. PCM: 99426 for 30 minutes, 99427 for each additional 30.
  const codes: string[] = [];
  if (program === "CCM") { if (minutes >= 20) codes.push("99490"); for (let x = 40; x <= minutes && x <= 60; x += 20) codes.push("99439"); }
  else { if (minutes >= 30) codes.push("99426"); if (minutes >= 60) codes.push("99427"); }
  const next = program === "CCM" ? (minutes < 20 ? 20 : minutes < 40 ? 40 : 60) : (minutes < 30 ? 30 : 60);
  return { minutes, codes, next, program };
}

export const CCM_FEE: Record<string, number> = { "99490": 62, "99439": 47, "99426": 85, "99427": 60 };
