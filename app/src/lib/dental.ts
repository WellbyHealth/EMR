/* Dental charting (Harbor Dental sample practice): the tooth chart and the phased treatment plan priced against the
   patient's dental plan. Universal numbering, 1 to 32, as US offices chart. Sample data only. */
import type { Patient, PracticeData } from "./types";

export type Surface = "M" | "O" | "D" | "B" | "L";
export type ToothMark = "filling" | "decay" | "crown" | "missing" | "rct" | "implant" | "sealant";
export interface ToothState { surfaces: Partial<Record<Surface, "filling" | "decay">>; whole?: ("crown" | "missing" | "rct" | "implant" | "sealant")[]; note?: string; perio?: number[] }
export interface PlanItem { id: string; tooth?: number; surfaces?: string; code: string; label: string; fee: number; cat: "preventive" | "basic" | "major"; phase: number; status: "proposed" | "accepted" | "scheduled" | "done" }
export interface DentalChart { teeth: Record<number, ToothState>; plan: PlanItem[]; plan_name: string; annualMax: number; used: number; deductibleLeft: number; sentAt?: string }

export const UPPER = Array.from({ length: 16 }, (_, i) => i + 1);
export const LOWER = Array.from({ length: 16 }, (_, i) => 32 - i);
const ANTERIOR = new Set([6, 7, 8, 9, 10, 11, 22, 23, 24, 25, 26, 27]);
export const isAnterior = (t: number) => ANTERIOR.has(t);

const NAMES = ["third molar", "second molar", "first molar", "second premolar", "first premolar", "canine", "lateral incisor", "central incisor"];
export function toothName(t: number) {
  const upper = t <= 16;
  const right = upper ? t <= 8 : t >= 25;
  const k = upper ? (t <= 8 ? t - 1 : 16 - t) : (t >= 25 ? 32 - t : t - 17);
  return `${upper ? "Upper" : "Lower"} ${right ? "right" : "left"} ${NAMES[k]}`;
}
export const surfaceName = (s: Surface, t: number) => ({ M: "Mesial", D: "Distal", B: isAnterior(t) ? "Facial" : "Buccal", L: t <= 16 ? (isAnterior(t) ? "Lingual" : "Palatal") : "Lingual", O: isAnterior(t) ? "Incisal" : "Occlusal" })[s];
export const surfaceLetter = (s: Surface, t: number) => (s === "O" && isAnterior(t) ? "I" : s === "B" && isAnterior(t) ? "F" : s);

/** The restoration a dentist would plan for decay on these surfaces (CDT): composites by surface count, anterior or posterior. */
export function fillingCode(t: number, n: number): { code: string; label: string; fee: number } {
  const k = Math.min(Math.max(n, 1), 4) - 1;
  if (isAnterior(t)) return [{ code: "D2330", fee: 185 }, { code: "D2331", fee: 225 }, { code: "D2332", fee: 265 }, { code: "D2335", fee: 320 }].map((x, i) => ({ ...x, label: `Composite, ${i + 1}${i === 3 ? "+" : ""} surface${i ? "s" : ""}, anterior` }))[k];
  return [{ code: "D2391", fee: 215 }, { code: "D2392", fee: 265 }, { code: "D2393", fee: 315 }, { code: "D2394", fee: 365 }].map((x, i) => ({ ...x, label: `Composite, ${i + 1}${i === 3 ? "+" : ""} surface${i ? "s" : ""}, posterior` }))[k];
}

export const COVER: Record<PlanItem["cat"], number> = { preventive: 1, basic: 0.8, major: 0.5 };
export const PHASES = ["Phase 1 · What you can feel", "Phase 2 · Restore", "Phase 3 · Keep it healthy"];

/** Insurance estimate for each item, in order: deductible first, then coinsurance, capped at what's left of the annual max. */
export function estimate(c: DentalChart, items: PlanItem[]) {
  let ded = c.deductibleLeft, left = Math.max(0, c.annualMax - c.used);
  const self = /self-pay/i.test(c.plan_name);
  return items.map((it) => {
    if (self) return { ...it, ins: 0, pt: it.fee };
    let base = it.fee;
    let d = 0;
    if (it.cat !== "preventive" && ded > 0) { d = Math.min(ded, base); ded -= d; base -= d; }
    const ins = Math.min(Math.round(base * COVER[it.cat]), left);
    left -= ins;
    return { ...it, ins, pt: it.fee - ins };
  });
}

function hash(s: string) { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }

/** The chart a sample patient starts with: wisdom teeth out, old restorations, and the findings from today's exam. */
export function seedChart(p: Patient): DentalChart {
  const h = hash(p.id);
  const v = h % 3;
  const teeth: Record<number, ToothState> = {};
  const set = (t: number, s: Partial<ToothState>) => { teeth[t] = { surfaces: { ...(teeth[t]?.surfaces ?? {}), ...(s.surfaces ?? {}) }, whole: [...(teeth[t]?.whole ?? []), ...(s.whole ?? [])], ...(s.note ? { note: s.note } : {}), ...(s.perio ? { perio: s.perio } : {}) }; };
  for (const t of [1, 16, 17, 32]) set(t, { whole: ["missing"] });
  set(3, { whole: ["crown"] });
  set(14, { surfaces: { O: "filling" } });
  set(15, { surfaces: { O: "filling", B: "filling" } });
  set(8, { surfaces: { M: "filling" } });
  set(18, { whole: ["rct", "crown"] });
  set(19, { surfaces: { M: "filling", O: "filling", D: "filling" }, note: "Large MOD filling, cracked distal marginal ridge" });
  set(2, { whole: ["sealant"] }); set(31, { whole: ["sealant"] });
  set(30, { surfaces: { M: "decay", O: "decay" }, note: "Decay into dentin on the bitewing; cold sensitive", perio: [3, 2, 4, 3, 2, 3] });
  if (v === 1) { set(13, { surfaces: { D: "decay" } }); set(29, { whole: ["implant", "crown"] }); }
  if (v === 2) { set(12, { surfaces: { O: "filling" } }); set(20, { surfaces: { D: "decay" } }); }
  const plan: PlanItem[] = [
    { id: "pl1", tooth: 30, surfaces: "MO", ...fillingCode(30, 2), cat: "basic", phase: 0, status: "accepted" },
    { id: "pl2", tooth: 19, code: "D2950", label: "Core buildup", fee: 295, cat: "major", phase: 1, status: "proposed" },
    { id: "pl3", tooth: 19, code: "D2740", label: "Crown, porcelain/ceramic", fee: 1350, cat: "major", phase: 1, status: "proposed" },
    { id: "pl4", code: "D4342", label: "Scaling and root planing, 1 to 3 teeth, lower right", fee: 210, cat: "basic", phase: 2, status: "proposed" },
    { id: "pl5", code: "D1110", label: "Cleaning, in 6 months", fee: 125, cat: "preventive", phase: 2, status: "proposed" },
  ];
  if (v === 1) plan.splice(1, 0, { id: "pl6", tooth: 13, surfaces: "D", ...fillingCode(13, 1), cat: "basic", phase: 0, status: "proposed" });
  if (v === 2) plan.splice(1, 0, { id: "pl6", tooth: 20, surfaces: "D", ...fillingCode(20, 1), cat: "basic", phase: 0, status: "proposed" });
  const self = /self-pay/i.test(p.payer);
  return { teeth, plan, plan_name: p.payer, annualMax: self ? 0 : 1500, used: self ? 0 : [380, 620, 140][v], deductibleLeft: self ? 0 : [50, 0, 50][v] };
}

export function chartFor(d: PracticeData, p: Patient): DentalChart {
  return d.dental?.[p.id] ?? seedChart(p);
}
