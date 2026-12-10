// The chart Overview: one screen that reads the whole record back as a picture.
// A short summary with the next steps, vitals as large values with units and a trend, coded diagnoses,
// and what Arrow found in recent visits, prescriptions and results that isn't on the chart yet.
// Plain rules over the sample record, not a model. Nothing is filed until a clinician confirms it.
import { chartFor, recAge } from "./chart";
import { date } from "./format";
import { SPECIALTIES } from "./specialties";
import type { Patient, PracticeData, SpecialtyId } from "./types";

const DAY = 86400000;

/* ---------- Vitals ---------- */

export interface VitalTile {
  key: string;
  label: string;
  /** The number as shown, without the unit. */
  value: string;
  unit: string;
  /** Six readings, oldest first, the last one being today's value. Empty when there's nothing to trend. */
  trend: number[];
  flag?: "high" | "low" | "elevated";
  /** A short plain-words reading, e.g. "Above 140/90". */
  note?: string;
}

const VITAL: Record<string, { label: string; unit: string }> = {
  BP: { label: "Blood pressure", unit: "mmHg" },
  HR: { label: "Heart rate", unit: "bpm" },
  BMI: { label: "BMI", unit: "kg/m²" },
  Temp: { label: "Temperature", unit: "°F" },
  SpO2: { label: "Oxygen", unit: "%" },
  RR: { label: "Breathing", unit: "/min" },
  Weight: { label: "Weight", unit: "lb" },
  Height: { label: "Height", unit: "" },
};

function seeded(id: string) {
  let a = 7;
  for (const ch of id) a = (Math.imul(a, 31) + ch.charCodeAt(0)) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Earlier readings for the sample record, drifting toward today's value. */
function history(seed: string, now: number, spread: number, decimals = 0): number[] {
  const r = seeded(seed);
  const start = now + (r() - 0.35) * spread * 2;
  const out: number[] = [];
  for (let i = 0; i < 5; i++) {
    const base = start + ((now - start) * i) / 5;
    const v = base + (r() - 0.5) * spread * 0.6;
    out.push(Number(v.toFixed(decimals)));
  }
  return [...out, now];
}

/** The latest vitals: today's rooming when there is one, otherwise the chart's last set. */
export function vitalTiles(p: Patient, data: PracticeData): { tiles: VitalTile[]; at?: string; by?: string } {
  const roomed = data.appointments
    .filter((a) => a.patientId === p.id && a.rooming?.vitals.length)
    .sort((a, b) => b.rooming!.at.localeCompare(a.rooming!.at))[0];
  const src = roomed?.rooming?.vitals?.length ? roomed.rooming.vitals : p.vitals;
  const at = roomed?.rooming?.at ?? p.lastVisit;
  const by = roomed?.rooming?.by;
  const tiles: VitalTile[] = [];
  for (const v of src) {
    if (!v.value) continue;
    const meta = VITAL[v.label] ?? { label: v.label, unit: "" };
    const num = v.value.replace(/\s*(mmHg|bpm|°\s?F|%|lb|kg\/m²|\/min)\s*$/i, "").trim();
    const t: VitalTile = { key: v.label, label: meta.label, value: num, unit: meta.unit, trend: [] };
    if (v.label === "BP") {
      const [s, d] = num.split("/").map(Number);
      if (s && d) {
        t.trend = history(p.id + "bp", s, 8);
        if (s >= 140 || d >= 90) { t.flag = "high"; t.note = "Above 140/90"; }
        else if (s >= 130 || d >= 80) { t.flag = "elevated"; t.note = "Above 130/80"; }
        else t.note = "In range";
      }
    } else if (v.label !== "Height") {
      const n = parseFloat(num);
      if (!Number.isNaN(n)) {
        const dec = /\./.test(num) ? 1 : 0;
        const spread = v.label === "Weight" ? 4 : v.label === "BMI" ? 0.8 : v.label === "Temp" ? 0.6 : v.label === "HR" ? 6 : 2;
        t.trend = history(p.id + v.label, n, spread, dec);
        if (v.label === "HR" && !p.pet) { if (n > 100) { t.flag = "high"; t.note = "Fast"; } else if (n < 50) { t.flag = "low"; t.note = "Slow"; } else t.note = "In range"; }
        if (v.label === "BMI" && !p.pet) { if (n >= 30) { t.flag = "high"; t.note = "Obesity"; } else if (n >= 25) { t.flag = "elevated"; t.note = "Overweight"; } else t.note = "Healthy"; }
        if (v.label === "SpO2") { if (n < 94) { t.flag = "low"; t.note = "Low"; } else t.note = "Normal"; }
        if (v.label === "RR" && !p.pet) { if (n > 20) { t.flag = "high"; t.note = "Fast"; } else if (n < 12) { t.flag = "low"; t.note = "Slow"; } else t.note = "Normal"; }
        if (v.label === "Weight" && t.trend.length) { const d = Math.round(n - t.trend[0]); t.note = d === 0 ? "Steady" : `${d > 0 ? "Up" : "Down"} ${Math.abs(d)} lb`; }
        if (v.label === "Temp") { const fever = p.pet ? n >= 102.5 : n >= 100.4; if (fever) { t.flag = "high"; t.note = "Fever"; } else t.note = "Normal"; }
      }
    }
    tiles.push(t);
  }
  const ORDER = ["BP", "HR", "SpO2", "Temp", "RR", "Weight", "Height", "BMI"];
  const rank = (k: string) => (ORDER.indexOf(k) + 1 || 99);
  tiles.sort((a, b) => rank(a.key) - rank(b.key));
  return { tiles, at, by };
}

/* ---------- Diagnoses ---------- */

/** SNOMED CT concepts for the sample practices' ICD-10 codes, so each diagnosis carries both. */
export const SNOMED: Record<string, string> = {
  "E11.9": "44054006", I10: "59621000", "E78.5": "55822004", "J06.9": "54150009", "R53.83": "84229001",
  "F41.1": "21897009", "E03.9": "40930008", "M54.50": "279039007", "L70.0": "88616000", "L40.0": "9014002",
  "L20.9": "24079001", "L57.0": "201101007", "L71.9": "398909004", "K58.9": "10743008", "D50.9": "87522002",
  "E28.2": "69878008", "E06.3": "21983002", "E55.9": "34713006", "H40.1131": "77075001",
};
export const isIcd = (code: string) => /^[A-Z]\d{2}(\.\w+)?$/.test(code);

/* ---------- Suggestions ---------- */

export type SuggestKind = "diagnosis" | "medication" | "observation" | "allergy" | "recommendation";
export interface Suggestion {
  key: string;
  kind: SuggestKind;
  /** What would be filed, in the chart's words. */
  title: string;
  /** Codes or a value, shown as a small code chip. */
  code?: string;
  /** Where Arrow found it. */
  source: string;
  /** For a diagnosis: the problem to add. For a medication: the line. For an allergy: the substance. */
  payload?: { code?: string; label?: string; med?: string; substance?: string };
}

export const SUGGEST_META: Record<SuggestKind, { label: string; plural: string; tone: "cond" | "med" | "lab" | "alert" | "note"; icon: string }> = {
  diagnosis: { label: "diagnosis", plural: "diagnoses", tone: "cond", icon: "pulse" },
  medication: { label: "medication", plural: "medications", tone: "med", icon: "pill" },
  observation: { label: "observation", plural: "observations", tone: "lab", icon: "lab" },
  allergy: { label: "allergy", plural: "allergies", tone: "alert", icon: "alert" },
  recommendation: { label: "recommendation", plural: "recommendations", tone: "note", icon: "spark" },
};

/** A medication that implies a diagnosis the problem list may be missing. */
const MED_DX: [RegExp, string, string][] = [
  [/atorvastatin|rosuvastatin|simvastatin|pravastatin/i, "E78.5", "Hyperlipidemia"],
  [/metformin|glipizide|semaglutide.*(?:diab)/i, "E11.9", "Type 2 diabetes without complications"],
  [/lisinopril|amlodipine|losartan|hydrochlorothiazide/i, "I10", "Essential hypertension"],
  [/levothyroxine/i, "E03.9", "Hypothyroidism"],
  [/sertraline|escitalopram|buspirone/i, "F41.1", "Generalized anxiety disorder"],
];

const first = (s: string) => s.split(/\s/)[0].toLowerCase();

export function suggestionsFor(p: Patient, data: PracticeData, specialty: SpecialtyId): Suggestion[] {
  const chart = chartFor(p, specialty);
  const cfg = SPECIALTIES[specialty];
  const out: Suggestion[] = [];
  const onList = new Set(chart.medRec.items.filter((m) => m.status !== "not-taking").map((m) => first(m.med)));
  const rxs = data.prescriptions.filter((x) => x.patientId === p.id && x.status !== "draft").sort((a, b) => b.at.localeCompare(a.at));
  const prov = (id: string) => data.providers.find((x) => x.id === id)?.name ?? "";
  const when = (iso: string) => date(iso, { month: "short", day: "numeric" });
  const problemCodes = new Set(p.problems.map((x) => x.code));

  // Medications prescribed here that never made it onto the medication list.
  for (const r of rxs) {
    if (onList.has(first(r.drug))) continue;
    onList.add(first(r.drug));
    out.push({ key: `med:${first(r.drug)}`, kind: "medication", title: `${r.drug}, ${r.sig}`, source: `Prescribed ${when(r.at)}, sent to ${r.pharmacy}`, payload: { med: `${r.drug} ${r.sig.replace(/^1 tab(let)? /i, "")}`.trim() } });
  }
  // Diagnoses implied by what they take.
  if (!p.pet) {
    const meds = [...chart.medRec.items.map((m) => m.med), ...rxs.map((r) => r.drug)];
    for (const [re, code, label] of MED_DX) {
      if (problemCodes.has(code)) continue;
      const m = meds.find((x) => re.test(x));
      if (!m) continue;
      problemCodes.add(code);
      out.push({ key: `dx:${code}`, kind: "diagnosis", title: label, code, source: `Takes ${m.split(" ")[0]}, with no matching problem on the list`, payload: { code, label } });
    }
    // Codes billed on a visit note that aren't on the problem list.
    for (const n of p.notes) for (const c of n.codes) {
      if (!isIcd(c) || problemCodes.has(c)) continue;
      const label = cfg.diagnoses.find((d) => d.code === c)?.label;
      if (!label) continue;
      problemCodes.add(c);
      out.push({ key: `dx:${c}`, kind: "diagnosis", title: label, code: c, source: `Coded on the ${n.visitType.toLowerCase()} note, ${when(n.date)}`, payload: { code: c, label } });
    }
  }
  // Out-of-range results, to file as structured observations.
  for (const l of (data.labs ?? []).filter((x) => x.patientId === p.id && x.status !== "ordered")) {
    for (const line of l.lines ?? []) {
      if (!line.flag) continue;
      out.push({ key: `obs:${l.id}:${line.name}`, kind: "observation", title: `${line.name} ${line.value}`, code: line.flag === "H" ? "High" : "Low", source: `${l.test}, ${l.resultAt ? when(l.resultAt) : "resulted"} · range ${line.range}` });
    }
  }
  // Allergies mentioned in messages that aren't on the chart.
  const known = new Set(p.allergies.map((a) => a.toLowerCase()));
  for (const t of data.threads.filter((x) => x.patientId === p.id)) for (const m of t.messages) {
    if (m.dir !== "in") continue;
    const hit = m.body.match(/allergic to ([A-Za-z]+)/i);
    if (hit && !known.has(hit[1].toLowerCase())) {
      known.add(hit[1].toLowerCase());
      const s = hit[1][0].toUpperCase() + hit[1].slice(1).toLowerCase();
      out.push({ key: `alg:${s}`, kind: "allergy", title: s, source: `Mentioned in a message, ${when(m.at)}`, payload: { substance: s } });
    }
  }
  // Work-ups the record points to.
  const text = [...chart.medRec.items.map((m) => m.med), ...rxs.map((r) => r.drug)].join(" ").toLowerCase();
  const labs = (data.labs ?? []).filter((x) => x.patientId === p.id);
  const a1c = labs.flatMap((l) => l.lines ?? []).find((x) => x.name === "A1c");
  const hasLab = (re: RegExp) => labs.some((l) => re.test(l.test));
  if (/statin/.test(text) && !hasLab(/hepatic|lipid/i)) out.push({ key: "rec:statin", kind: "recommendation", title: "Lipid panel and liver enzymes in 6 to 12 weeks", source: "Started on a statin" });
  if (/statin/.test(text) && hasLab(/lipid/i) && rxs.some((r) => /statin/i.test(r.drug))) out.push({ key: "rec:lipid", kind: "recommendation", title: "Repeat lipid panel in 3 months", source: "New statin after a high LDL" });
  if (/metformin/.test(text) && !hasLab(/b12/i)) out.push({ key: "rec:b12", kind: "recommendation", title: "Vitamin B12 level", source: "Long-term metformin" });
  if (a1c && parseFloat(a1c.value) >= 7) out.push({ key: "rec:a1c", kind: "recommendation", title: "Urine albumin-creatinine ratio", source: `A1c ${a1c.value} is above the 7% goal` });
  if (/spironolactone|lisinopril|losartan/.test(text) && !hasLab(/metabolic/i)) out.push({ key: "rec:bmp", kind: "recommendation", title: "Basic metabolic panel", source: "On a drug that can raise potassium" });

  const decided = chart.suggestions ?? {};
  return out.filter((s) => !decided[s.key]);
}

/* ---------- Summary and next steps ---------- */

export interface Overview { summary: string; next: { text: string; tone: "alert" | "warn" | "note" | "ok"; href?: string }[] }

const list = (xs: string[]) => xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

export function overviewFor(p: Patient, data: PracticeData, specialty: SpecialtyId): Overview {
  const chart = chartFor(p, specialty);
  const prov = (id: string) => data.providers.find((x) => x.id === id)?.name ?? "";
  const live = chart.problems.filter((x) => x.status !== "resolved").map((x) => p.problems.find((y) => y.code === x.code)?.label.toLowerCase()).filter(Boolean) as string[];
  const meds = chart.medRec.items.filter((x) => x.status !== "not-taking").map((x) => x.med.replace(/\s+\d[\d,.]*\s*(mg|mcg|g|IU|units?|%|ml|mL)\b.*$/i, "").replace(/\s+(daily|BID|PRN|weekly|monthly)\b.*$/i, ""));
  const lastNote = [...p.notes].sort((a, b) => b.date.localeCompare(a.date))[0];
  const labs = (data.labs ?? []).filter((x) => x.patientId === p.id);
  const abnormal = labs.flatMap((l) => (l.lines ?? []).filter((x) => x.flag).map((x) => ({ l, x })));
  const { tiles } = vitalTiles(p, data);
  const bp = tiles.find((t) => t.key === "BP");
  const s: string[] = [];

  if (p.pet) {
    s.push(`${p.name} is a ${p.age}-year-old ${p.pet.breed.toLowerCase()} ${p.pet.species.toLowerCase()}, ${p.pet.weightLb} lb, owned by ${p.pet.owner}.`);
    if (live.length) s.push(`Followed for ${list(live)}.`);
  } else {
    const who = `${p.age}-year-old ${p.sex === "F" ? "woman" : "man"}`;
    s.push(live.length ? `${p.firstName} is a ${who} followed for ${list(live)}.` : `${p.firstName} is a ${who} with no active problems on the list.`);
  }
  if (lastNote) s.push(`Last seen ${date(lastNote.date, { month: "short", day: "numeric" })} for ${lastNote.visitType.toLowerCase()} with ${prov(lastNote.providerId)}${lastNote.signed ? "" : ", note not signed yet"}.`);
  if (bp) s.push(`Blood pressure today is ${bp.value}${bp.flag === "high" ? ", above goal" : bp.flag === "elevated" ? ", a little above goal" : ", at goal"}.`);
  if (abnormal.length) s.push(`Out of range: ${list(abnormal.slice(0, 3).map(({ x }) => `${x.name} ${x.value}`))}${abnormal.length > 3 ? ` and ${abnormal.length - 3} more` : ""}.`);
  s.push(`${p.pet ? "Gets" : "Takes"} ${meds.length ? list(meds) : "no regular medications"}${chart.allergies.length ? `, and is allergic to ${list(chart.allergies.map((a) => `${a.substance.toLowerCase()} (${a.reaction.toLowerCase()})`))}` : p.pet ? "" : ", with no known allergies"}.`);

  const next: Overview["next"] = [];
  const today = data.appointments.filter((a) => a.patientId === p.id && (a.status === "scheduled" || a.status === "checked-in" || a.status === "in-room") && new Date(a.start).toDateString() === new Date().toDateString()).sort((a, b) => a.start.localeCompare(b.start))[0];
  if (today) next.push({ text: `In today for ${today.type.toLowerCase()} with ${prov(today.providerId)}.`, tone: "note", href: `/visit/${today.id}` });
  const unsigned = p.notes.find((n) => !n.signed && n.apptId);
  if (unsigned) next.push({ text: `Sign the ${unsigned.visitType.toLowerCase()} note from ${date(unsigned.date, { month: "short", day: "numeric" })}.`, tone: "alert", href: `/visit/${unsigned.apptId}` });
  for (const l of labs.filter((x) => x.status === "resulted")) next.push({ text: `Review the ${l.test.toLowerCase()} result${l.abnormal ? ", it has values out of range" : ""}.`, tone: l.abnormal ? "alert" : "warn", href: `/results?l=${l.id}` });
  if (bp?.flag === "high") next.push({ text: `Recheck blood pressure. Today's ${bp.value} is above 140/90.`, tone: "warn" });
  for (const x of chart.preventive.filter((y) => y.status === "overdue").slice(0, 2)) next.push({ text: `${x.item} is overdue since ${date(x.due, { month: "short", year: "numeric" })}.`, tone: "warn" });
  if (!p.pet && p.problems.some((x) => x.code.startsWith("E11")) && !labs.some((l) => /a1c/i.test(l.test))) next.push({ text: "No A1c on file in the last 6 months. Order one at this visit.", tone: "warn" });
  const age = recAge(chart.medRec);
  if (age === null || age > 90) next.push({ text: age === null ? "Reconcile the medication list. It has never been reviewed." : `Reconcile the medication list. Last reviewed ${age} days ago.`, tone: "note" });
  const upcoming = data.appointments.some((a) => a.patientId === p.id && a.status === "scheduled" && new Date(a.start).getTime() > Date.now() - DAY);
  if (!upcoming && live.length) next.push({ text: "No follow-up is booked for the conditions on the list.", tone: "note", href: `/schedule?book=${p.id}` });
  if (p.balance > 0) next.push({ text: `Balance of $${p.balance.toFixed(2)} is open.`, tone: "note" });
  if (!next.length) next.push({ text: "Nothing is open on the chart.", tone: "ok" });
  return { summary: s.join(" "), next: next.slice(0, 5) };
}
