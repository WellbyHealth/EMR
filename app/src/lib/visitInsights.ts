// After the scribe finishes, turn the note and transcript into small items the provider confirms one by one:
// observations to file as structured data, a flagged risk with a suggested work-up, charges with the words
// that triggered them, the follow-up to book, and consent. Plain rules over the sample visits, not a model.
import type { ScribeResult } from "./ai-types";
import type { PracticeKind, SpecialtyId } from "./types";

export interface Obs { key: string; label: string; value: string; unit?: string }
export interface Risk { key: string; text: string; suggest: string[] }
export interface Charge { key: string; code: string; label: string; trigger: string }

const OBS: { re: RegExp; label: string; unit?: string; fmt?: (m: RegExpMatchArray) => string }[] = [
  { re: /\bBP\s*(\d{2,3}\/\d{2,3})|(\d{2,3}) over (\d{2,3})/i, label: "Blood pressure", unit: "mmHg", fmt: (m) => m[1] ?? `${m[2]}/${m[3]}` },
  { re: /\bA1c(?: came back at| is|:)?\s*(\d+(?:\.\d)?)\s*%?/i, label: "A1c", unit: "%" },
  { re: /\bferritin(?: is|:)?\s*(\d+)/i, label: "Ferritin", unit: "ng/mL" },
  { re: /\bvitamin D(?: is|:)?\s*(\d+)/i, label: "Vitamin D", unit: "ng/mL" },
  { re: /\bTSH(?: is|:)?\s*(\d+(?:\.\d+)?)/i, label: "TSH", unit: "mIU/L" },
  { re: /\bweight\s*(\d+(?:\.\d)?)\s*lb/i, label: "Weight", unit: "lb" },
  { re: /\b(\d+(?:\.\d)?)\s*lb\b/i, label: "Weight", unit: "lb" },
  { re: /\btemp(?:erature)?\s*(\d{2,3}(?:\.\d)?)/i, label: "Temperature", unit: "°F" },
  { re: /\bHR\s*(\d{2,3})|heart rate (?:is |of )?(\d{2,3})/i, label: "Heart rate", unit: "bpm", fmt: (m) => m[1] ?? m[2] },
  { re: /\btotal (\d{1,3}) units\b/i, label: "Neurotoxin dose", unit: "units" },
  { re: /(?<![\d,])([1-9]\d?) units\b/i, label: "Neurotoxin dose", unit: "units" },
];

export function observations(note: ScribeResult, transcript: string[]): Obs[] {
  const text = [...note.sections.map((s) => s.body), ...transcript].join(" \n ");
  const seen = new Set<string>();
  return OBS.flatMap((o) => {
    const m = text.match(o.re);
    if (!m || seen.has(o.label)) return [];
    seen.add(o.label);
    return [{ key: o.label, label: o.label, value: o.fmt ? o.fmt(m) : m[1], unit: o.unit }];
  });
}

export function risks(specialty: SpecialtyId, note: ScribeResult, transcript: string[], meds: string[]): Risk[] {
  const t = [...note.sections.map((s) => s.body), ...transcript].join(" ").toLowerCase();
  const out: Risk[] = [];
  const a1c = t.match(/a1c(?: came back at| is)?\s*(\d+(?:\.\d)?)/);
  if (a1c && Number(a1c[1]) >= 7) out.push({ key: "a1c", text: `A1c ${a1c[1]}% is above the usual 7% goal. Diabetes care gaps may be open.`, suggest: ["Urine microalbumin", "Lipid panel", "Diabetic eye exam referral"] });
  if (/metformin/.test(t) && /tired|fatigue/.test(t)) out.push({ key: "b12", text: "Long-term metformin with new fatigue. B12 deficiency is worth ruling out.", suggest: ["Vitamin B12"] });
  if (/ferritin is 1\d|ferritin 1\d/.test(t)) out.push({ key: "iron", text: "Ferritin under 30 with fatigue points to iron deficiency. Check for a cause.", suggest: ["CBC with differential", "Celiac panel (tTG-IgA)"] });
  if (/darker|changing|bleed/.test(t) && specialty === "dermatology") out.push({ key: "lesion", text: "A lesion the patient says is changing should be biopsied.", suggest: ["Shave biopsy"] });
  if (/spironolactone/.test(t) || meds.some((m) => /spironolactone/i.test(m))) out.push({ key: "k", text: "On spironolactone: potassium should be checked periodically.", suggest: ["Basic metabolic panel"] });
  if (specialty === "veterinary" && /ear|otitis|otomax/.test(t) && /again|recur|third|second/.test(t)) out.push({ key: "otitis", text: "Recurrent ear infections often have an allergic cause.", suggest: ["Ear culture and sensitivity", "Food trial plan"] });
  if (specialty === "med-spa" && /fish oil|aspirin|ibuprofen|bruis/.test(t)) out.push({ key: "bruise", text: "Bruising risk: blood thinners or supplements were mentioned.", suggest: ["Hold fish oil 7 days before next session"] });
  return out;
}

// Procedure codes the scribe can bill, with what they mean in plain words and the words that trigger them.
const PROC_CODE: Record<string, [label: string, trigger: RegExp]> = {
  "11042": ["Debridement, subcutaneous tissue, first 20 sq cm", /clean out|debride/i],
  "11721": ["Nail debridement, 6 or more nails (Q8: class findings in the note)", /toenails|trim/i],
  "29881": ["Knee arthroscopy with meniscectomy", /trim the torn/i],
  "29888": ["ACL reconstruction", /\bacl\b|ligament/i],
  "29827": ["Arthroscopic rotator cuff repair", /rotator|cuff/i],
  "27447": ["Total knee replacement", /replac/i],
  "27130": ["Total hip replacement", /replac/i],
  "64721": ["Carpal tunnel release", /carpal|numb/i],
  "26055": ["Trigger finger release", /trigger/i],
  "66984": ["Cataract surgery with lens implant", /cataract/i],
  "66982": ["Complex cataract surgery with lens implant", /cataract/i],
  "66821": ["YAG laser capsulotomy", /laser/i],
  "65855": ["Laser trabeculoplasty", /laser|pressure/i],
  "15823": ["Upper eyelid blepharoplasty", /lid/i],
  "65426": ["Pterygium excision with graft", /pterygium/i],
  "92004": ["Comprehensive eye exam, new patient", /cataract|vision/i],
  "92012": ["Eye exam, established patient", /pressure|drops/i],
  "92083": ["Visual field test", /field/i],
  "92136": ["Eye measurements for lens choice", /measure|lens/i],
  "D0150": ["Comprehensive exam, new patient", /sensitivity|probing/i],
  "D0120": ["Periodic exam", /sensitivity|probing/i],
  "D0210": ["Full mouth X-rays", /bitewings/i],
  "D0274": ["Bitewing X-rays, 4 films", /bitewings/i],
  "D1110": ["Adult cleaning", /cleaning/i],
  "11055": ["Paring of a corn or callus, single lesion", /callus|corn/i],
};

export function charges(kind: PracticeKind, note: ScribeResult, transcript: string[], fallbackCodes: string[]): Charge[] {
  const lines = transcript.map((l) => l.replace(/^[^:]+:\s*/, ""));
  // The sentence that set the charge off, not the whole turn it was said in.
  const find = (re: RegExp) => { const l = lines.find((x) => re.test(x)) ?? ""; return l.match(/[^.?!]+(?:\.(?=\d)[^.?!]*)*[.?!]*/g)?.map((x) => x.trim()).find((x) => re.test(x)) ?? l; };
  const codes = note.codes.length ? note.codes : fallbackCodes;
  const out: Charge[] = [];
  for (const c of codes) {
    if (/^[A-Z]\d\d(\.|$)/.test(c) || (kind === "insurance" && /^[A-Z]\d/.test(c) && !/^D\d{4}$/.test(c))) continue; // diagnoses aren't charges
    let label = c, trig = "";
    if (/^99\d{3}/.test(c)) { label = /^9920[1-5]/.test(c) ? "Office visit, new patient" : /^993(8|9)\d/.test(c) ? "Preventive visit" : "Office visit, established patient"; trig = find(/how have you|what brings|since we|follow up/i) || lines[0] || ""; }
    else if (/vaccine/i.test(c)) { label = c; trig = find(/vaccine|booster/i); }
    else if (/cytology/i.test(c)) { label = c; trig = find(/cytology|swab|look under/i); }
    else if (/units/i.test(c)) { label = c; trig = find(/units/i); }
    else if (/exam/i.test(c)) { label = c; trig = lines[0] ?? ""; }
    else if (PROC_CODE[c.slice(0, 5)]) { [label] = PROC_CODE[c.slice(0, 5)]; trig = find(PROC_CODE[c.slice(0, 5)][1]); }
    else trig = find(new RegExp(c.split(" ")[0], "i"));
    out.push({ key: c, code: c, label, trigger: trig });
  }
  const given = note.orders.filter((o) => /vaccine|injection|cytology/i.test(o));
  // Cultures and imaging are ordered, not drawn: they aren't a blood draw charge.
  const drawn = note.orders.filter((o) => !/vaccine|injection|cytology|culture|x-ray|mri|ultrasound|doppler/i.test(o) && !/\d+\s*(mg|mcg|g)\b/i.test(o)
    && /panel|cbc|cmp|bmp|tsh|a1c|lipid|ferritin|vitamin|b12|iron|level|tpo|t3|t4|metabolic|blood|serum|psa|hcg|inr|ttg|lab/i.test(o));  // products and referrals aren't drawn
  for (const o of given) if (!out.some((x) => x.code === o)) out.push({ key: `o-${o}`, code: o, label: "Given today", trigger: find(new RegExp(o.split(" ")[0], "i")) });
  // Labs are billed by the lab; the practice bills one draw.
  if (drawn.length) out.push({ key: "draw", code: kind === "insurance" ? "36415" : "Lab draw", label: `Blood draw for ${drawn.join(", ")}`, trigger: find(/draw|check a|labs?\b|blood/i) });
  return out;
}
