// Diagnosis specificity scrub. Payers deny claims whose ICD-10 codes are unspecified (no laterality, no type,
// no episode) or not billable (a category code missing its last character), usually as CO-16 with remark M76.
// Before a claim goes out, Arrow checks each diagnosis, finds the most specific code the note supports, and
// holds the claim until the code is fixed or the clinician answers a query.
import type { Claim, PracticeData } from "./types";

export interface DxIssue {
  /** The code as it stands on the claim. */
  code: string;
  label: string;
  /** What the code is missing, in plain words. */
  needs: string;
  /** False when the code is a category that can't be billed at all. */
  billable: boolean;
  /** The most specific code the note supports, when the note says enough. */
  suggest?: { code: string; label: string };
  /** The words in the note that support the suggestion. */
  evidence?: string;
  /** Set once the fix is applied (the code now on the claim) or a query went to the clinician. */
  fixed?: string;
  queried?: string;
}

type Opt = { code: string; label: string; re: RegExp; say: string };
interface Rule { code: string; label: string; billable: boolean; needs: string; options: Opt[] }

const BOTH = (part: string) => new RegExp(`\\bboth ${part}|bilateral|\\bOU\\b`, "i");
const SIDE = (side: "right" | "left", part: string) => new RegExp(`\\b${side} ${part}|\\b${side === "right" ? "OD" : "OS"}\\b`, "i");
const EYE = "(eye|upper (eye)?lid)";

const RULES: Rule[] = [
  { code: "H25.9", label: "Unspecified age-related cataract", billable: true, needs: "Cataract type and which eye", options: [
    { code: "H25.13", label: "Age-related nuclear cataract, bilateral", re: BOTH("eyes"), say: "nuclear sclerosis, both eyes" },
    { code: "H25.11", label: "Age-related nuclear cataract, right eye", re: SIDE("right", EYE), say: "2+ nuclear sclerosis, right eye" },
    { code: "H25.12", label: "Age-related nuclear cataract, left eye", re: SIDE("left", EYE), say: "2+ nuclear sclerosis, left eye" },
  ] },
  { code: "H26.40", label: "Unspecified secondary cataract", billable: true, needs: "Which eye", options: [
    { code: "H26.493", label: "Other secondary cataract, bilateral", re: BOTH("eyes"), say: "posterior capsule haze, both eyes" },
    { code: "H26.491", label: "Other secondary cataract, right eye", re: SIDE("right", EYE), say: "posterior capsule opacification, right eye" },
    { code: "H26.492", label: "Other secondary cataract, left eye", re: SIDE("left", EYE), say: "posterior capsule opacification, left eye" },
  ] },
  { code: "H40.10X0", label: "Unspecified open-angle glaucoma, stage unspecified", billable: true, needs: "Type, which eye and stage", options: [
    { code: "H40.1131", label: "Primary open-angle glaucoma, bilateral, mild stage", re: /both eyes|bilateral|\bOU\b/i, say: "POAG both eyes, mild, no field loss" },
    { code: "H40.1111", label: "Primary open-angle glaucoma, right eye, mild stage", re: SIDE("right", EYE), say: "POAG right eye, mild" },
    { code: "H40.1121", label: "Primary open-angle glaucoma, left eye, mild stage", re: SIDE("left", EYE), say: "POAG left eye, mild" },
  ] },
  { code: "H11.009", label: "Unspecified pterygium of unspecified eye", billable: true, needs: "Which eye", options: [
    { code: "H11.003", label: "Unspecified pterygium of eye, bilateral", re: BOTH("eyes"), say: "pterygium, both eyes" },
    { code: "H11.001", label: "Unspecified pterygium of right eye", re: SIDE("right", EYE), say: "nasal pterygium, right eye, 3 mm onto the cornea" },
    { code: "H11.002", label: "Unspecified pterygium of left eye", re: SIDE("left", EYE), say: "nasal pterygium, left eye" },
  ] },
  { code: "H02.839", label: "Dermatochalasis of unspecified eye, unspecified eyelid", billable: true, needs: "Which eye and which lid", options: [
    { code: "H02.831", label: "Dermatochalasis of right upper eyelid", re: /right upper (eye)?lid/i, say: "dermatochalasis, right upper lid, resting on the lashes" },
    { code: "H02.834", label: "Dermatochalasis of left upper eyelid", re: /left upper (eye)?lid/i, say: "dermatochalasis, left upper lid, resting on the lashes" },
  ] },
  { code: "M17.9", label: "Osteoarthritis of knee, unspecified", billable: true, needs: "Which knee, primary or secondary", options: [
    { code: "M17.0", label: "Bilateral primary osteoarthritis of knee", re: BOTH("knees"), say: "primary osteoarthritis, both knees" },
    { code: "M17.11", label: "Unilateral primary osteoarthritis, right knee", re: SIDE("right", "knee"), say: "medial joint space narrowing, right knee" },
    { code: "M17.12", label: "Unilateral primary osteoarthritis, left knee", re: SIDE("left", "knee"), say: "medial joint space narrowing, left knee" },
  ] },
  { code: "M48.06", label: "Spinal stenosis, lumbar region", billable: false, needs: "A 6th character: with or without neurogenic claudication", options: [
    { code: "M48.062", label: "Spinal stenosis, lumbar region, with neurogenic claudication", re: /claudication|legs? (give out|get heavy)|walk(ing)? (only )?\d+ (minutes|blocks)/i, say: "legs get heavy after walking 5 minutes, better sitting (neurogenic claudication)" },
    { code: "M48.061", label: "Spinal stenosis, lumbar region, without neurogenic claudication", re: /without (neurogenic )?claudication|no claudication/i, say: "no claudication" },
  ] },
  { code: "M54.50", label: "Low back pain, unspecified", billable: true, needs: "The kind of back pain", options: [
    { code: "M54.16", label: "Radiculopathy, lumbar region", re: /radiat|down (the|his|her|my) (left |right )?leg|sciatica/i, say: "pain radiates down the left leg below the knee" },
    { code: "M54.51", label: "Vertebrogenic low back pain", re: /vertebrogenic|endplate|modic/i, say: "Modic type 1 endplate changes at L4-L5" },
  ] },
  { code: "M75.120", label: "Complete rotator cuff tear of unspecified shoulder", billable: true, needs: "Which shoulder", options: [
    { code: "M75.121", label: "Complete rotator cuff tear, right shoulder", re: SIDE("right", "shoulder"), say: "full-thickness supraspinatus tear, right shoulder" },
    { code: "M75.122", label: "Complete rotator cuff tear, left shoulder", re: SIDE("left", "shoulder"), say: "full-thickness supraspinatus tear, left shoulder" },
  ] },
  { code: "S83.249A", label: "Other tear of medial meniscus, unspecified knee, initial encounter", billable: true, needs: "Which knee", options: [
    { code: "S83.241A", label: "Other tear of medial meniscus, right knee, initial encounter", re: SIDE("right", "knee"), say: "medial meniscus tear on MRI, right knee" },
    { code: "S83.242A", label: "Other tear of medial meniscus, left knee, initial encounter", re: SIDE("left", "knee"), say: "medial meniscus tear on MRI, left knee" },
  ] },
  { code: "M20.10", label: "Hallux valgus (acquired), unspecified foot", billable: true, needs: "Which foot", options: [
    { code: "M20.11", label: "Hallux valgus (acquired), right foot", re: SIDE("right", "(foot|great toe)"), say: "bunion, right foot, 32 degree HVA" },
    { code: "M20.12", label: "Hallux valgus (acquired), left foot", re: SIDE("left", "(foot|great toe)"), say: "bunion, left foot" },
  ] },
  { code: "G57.60", label: "Lesion of plantar nerve, unspecified lower limb", billable: true, needs: "Which foot", options: [
    { code: "G57.61", label: "Lesion of plantar nerve, right lower limb", re: SIDE("right", "foot"), say: "Mulder's click, third interspace, right foot" },
    { code: "G57.62", label: "Lesion of plantar nerve, left lower limb", re: SIDE("left", "foot"), say: "Mulder's click, third interspace, left foot" },
  ] },
  { code: "F41.9", label: "Anxiety disorder, unspecified", billable: true, needs: "The kind of anxiety disorder", options: [
    { code: "F41.1", label: "Generalized anxiety disorder", re: /generalized anxiety|GAD-7|worr(y|ies|ying) (most|nearly every) day/i, say: "GAD-7 of 14, worries most days for over 6 months" },
    { code: "F41.0", label: "Panic disorder", re: /panic attack|panic disorder/i, say: "recurrent panic attacks" },
  ] },
  { code: "C44.90", label: "Unspecified malignant neoplasm of skin, unspecified", billable: true, needs: "Tumor type and site", options: [
    { code: "C44.311", label: "Basal cell carcinoma of skin of nose", re: /(basal cell|BCC).{0,40}(nose|nasal)|(nose|nasal).{0,40}(basal cell|BCC)/i, say: "biopsy-proven nodular basal cell carcinoma, left nasal ala" },
  ] },
  { code: "D22.9", label: "Melanocytic nevi, unspecified", billable: true, needs: "Site", options: [
    { code: "D22.5", label: "Melanocytic nevi of trunk", re: /\b(back|trunk|chest|abdomen)\b/i, say: "atypical-appearing nevus, upper back" },
  ] },
];

const BY_CODE = new Map(RULES.map((r) => [r.code, r]));
/** Specific code -> the vague code a chart often carries instead (used to build the sample holds). */
const VAGUE_OF = new Map(RULES.flatMap((r) => r.options.map((o) => [o.code, { rule: r, opt: o }] as const)));

export const isUnspecified = (code: string) => BY_CODE.has(code);
/** The specific codes that can replace a vague one, for a clinician to pick when the note doesn't settle it. */
export const optionsFor = (code: string) => (BY_CODE.get(code)?.options ?? []).map(({ code: c, label }) => ({ code: c, label }));

function quote(text: string, re: RegExp) {
  const sentence = text.split(/(?<=[.!?])\s+|\n+/).find((s) => re.test(s));
  if (!sentence) return undefined;
  const t = sentence.trim();
  return t.length > 140 ? `${t.slice(0, 137)}…` : t;
}

/** Checks each diagnosis and, where the note says enough, suggests the most specific code it supports. */
export function scrubDx(icd: string[], noteText: string): DxIssue[] {
  return icd.flatMap((code) => {
    const rule = BY_CODE.get(code);
    if (!rule) return [];
    const hit = rule.options.find((o) => o.re.test(noteText));
    return [{
      code, label: rule.label, needs: rule.needs, billable: rule.billable,
      ...(hit ? { suggest: { code: hit.code, label: hit.label }, evidence: quote(noteText, hit.re) } : {}),
    }];
  });
}

export const openDx = (c: Claim) => (c.dxCheck?.issues ?? []).filter((i) => !i.fixed && !i.queried);
export const queriedDx = (c: Claim) => (c.dxCheck?.issues ?? []).filter((i) => !i.fixed && i.queried);
/** A claim with an unspecified or unbillable diagnosis still on it doesn't go out. */
export const dxHeld = (c: Claim) => (c.dxCheck?.issues ?? []).some((i) => !i.fixed);

/** Swap each fixable code for the specific one. Returns how many codes changed. */
export function applyDxFixes(c: Claim, at = new Date().toISOString()): number {
  let n = 0;
  (c.dxCheck?.issues ?? []).forEach((i) => {
    if (i.fixed || !i.suggest) return;
    c.icd = c.icd.map((x) => (x === i.code ? i.suggest!.code : x));
    i.fixed = i.suggest.code;
    n++;
    c.history.push({ at, text: `Diagnosis ${i.code} recoded to ${i.suggest.code} (${i.suggest.label}) from the note` });
  });
  return n;
}

/** Text the scrub reads: the patient's latest signed note, plus the visit type (which often names the side). */
export function noteTextFor(d: PracticeData, c: Claim) {
  const p = d.patients.find((x) => x.id === c.patientId);
  const appt = d.appointments.find((a) => a.patientId === c.patientId && a.start === c.dos);
  const note = p?.notes.find((n) => n.date === c.dos) ?? p?.notes[0];
  return [appt?.type ?? "", ...(note?.sections.map((s) => `${s.title}: ${s.body}`) ?? [])].join("\n");
}

/**
 * Sample data: a few open claims carry the vague code a chart often has (H25.9 instead of H25.11), so the hold
 * and the fix are there to see, plus one claim a payer already denied for it. Runs once per practice.
 */
export function addDxHolds(d: PracticeData) {
  if (d.dxScrubbed || d.kind !== "insurance") return;
  d.dxScrubbed = true;
  const now = Date.now();
  const at = new Date(now).toISOString();
  const swap = (c: Claim) => {
    const i = c.icd.findIndex((x) => VAGUE_OF.has(x));
    if (i < 0) return null;
    const { rule, opt } = VAGUE_OF.get(c.icd[i])!;
    c.icd[i] = rule.code;
    const issue: DxIssue = { code: rule.code, label: rule.label, needs: rule.needs, billable: rule.billable, suggest: { code: opt.code, label: opt.label }, evidence: `${d.asc ? "Surgeon's H&P" : "Visit note"}: “${opt.say}”` };
    return issue;
  };
  const open = d.claims.filter((c) => c.status === "ready" || c.status === "eligibility").sort((a, b) => b.dos.localeCompare(a.dos));
  let held = 0;
  for (const c of open) {
    if (held >= 3) break;
    const issue = swap(c);
    if (!issue) continue;
    // One of them the note doesn't settle: the code needs the surgeon to say which side.
    if (held === 2) { delete issue.suggest; issue.evidence = undefined; }
    c.dxCheck = { at, issues: [issue] };
    c.aiNote = issue.suggest
      ? `Held: ${issue.code} is ${issue.billable ? "unspecified" : "not billable"}. The note supports ${issue.suggest.code}. Apply the code and it's ready to send.`
      : `Held: ${issue.code} is unspecified and the note doesn't say which side. A query went to the clinician.`;
    c.history.push({ at, text: `Scrubber: ${issue.code} is ${issue.billable ? "unspecified" : "not billable"} (${issue.needs.toLowerCase()}). Claim held before submission` });
    held++;
  }
  // One that went out before the scrub existed and came back denied. Taken from the claims waiting on a payer when
  // there are enough of them; otherwise one of the practice's sample denials is this one.
  const sent = d.claims.filter((c) => c.status === "submitted").sort((a, b) => a.dos.localeCompare(b.dos));
  const pool = sent.length >= 3 ? sent : d.claims.filter((c) => c.status === "denied").sort((a, b) => b.dos.localeCompare(a.dos));
  for (const c of pool) {
    const issue = swap(c);
    if (!issue) continue;
    c.dxCheck = { at, issues: [issue] };
    c.status = "denied";
    c.denialReason = "CO-16 (M76): Diagnosis not coded to the highest specificity";
    c.aiNote = `Fix: recode ${issue.code} to ${issue.suggest!.code} (${issue.suggest!.label}), which the note supports. Ready to resubmit.`;
    c.history.push({ at: new Date(now - 2 * 3600000).toISOString(), text: `Denied: ${c.denialReason}` });
    break;
  }
}
