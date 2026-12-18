// Orthopedic claim checks against CMS's public coding files (see scripts/coding/build.mjs).
// Pure functions: the server loads the data (src/lib/coding-data.ts) and passes it in.
//
// Checks a line set the way a payer's claim editor would, before the claim goes out:
//   ICD-10-CM validity, billability (header codes, missing 7th character) and laterality
//   Medicare status (not payable, bundled), medically unlikely edits (unit limits)
//   modifiers: RT/LT on extremity procedures, 50 bilateral rules, 25/57 on a same-day E/M, 80/82 assistant rules
//   global periods: an E/M inside a surgery's global period, add-on codes without a primary
//   side mismatch between the procedure modifier and the diagnosis
// and prices the lines on the Medicare physician fee schedule (national, with multiple-procedure and bilateral rules).

export interface CodingData {
  sources: Record<string, string>;
  /** Medicare conversion factor, dollars per RVU. */
  cf: number;
  /** ICD-10-CM code -> description. A one-element array marks a header code that can't be billed. */
  icd: Record<string, string | [string]>;
  /** HCPCS Level II code -> description (public domain). */
  hcpcs: Record<string, string>;
  /** Code -> MUE [units, adjudication indicator 1 line / 2 policy / 3 clinical, rationale] for practitioner (p) and facility (f) claims. */
  mue: Record<string, { p?: [number, number, string]; f?: [number, number, string] }>;
  /** Physician fee schedule fields per code (no AMA descriptions). */
  pfs: Record<string, { s: string; w: number; nf: number; f: number; g: string; pre: number; intra: number; post: number; m: number; b: number; a: number; co: number; t: number }>;
  /** NCCI procedure-to-procedure pairs: column 1 code -> { column 2 code: modifier indicator 0 never / 1 allowed with modifier }. */
  ptp?: Record<string, Record<string, number>>;
  /** ASC facility payment per code (national, unadjusted): [rate, payment indicator, 1 when subject to multiple-procedure discounting]. */
  asc?: Record<string, [number, string, number]>;
}

export interface Line { raw: string; code: string; mods: string[]; units: number; kind: "dx" | "cpt" | "hcpcs" | "other" }

export interface CodeIssue {
  code: string;
  level: "error" | "warn" | "info";
  /** One plain sentence: what is wrong. */
  text: string;
  /** What to change, when there is a concrete fix. */
  fix?: string;
  /** Replacement codes to offer. */
  options?: { code: string; label: string }[];
  /** Which CMS file the rule comes from. */
  source: string;
}

export interface PricedLine { code: string; label: string; rvu: number; pct: number; amount: number; note?: string }

export interface CodeCheck {
  issues: CodeIssue[];
  lines: PricedLine[];
  /** Medicare physician fee for the claim, national, after multiple-procedure and bilateral rules. */
  physician: number;
  /** ASC facility payment, when the ASC rate file is loaded and the visit is in the ASC. */
  facility?: number;
  sources: string[];
}

export interface CheckContext {
  /** Office visit or a case in the surgery center. Decides facility versus non-facility RVUs and MUE table. */
  setting: "office" | "asc";
  /** Date of service, YYYY-MM-DD. */
  dos?: string;
  /** The patient's most recent surgery, to test global periods. */
  priorSurgery?: { code: string; date: string };
}

/** Plain-language labels for common orthopedic and spine codes. Our wording, not CPT's. */
export const CPT_LABEL: Record<string, string> = {
  "99202": "New patient visit, straightforward", "99203": "New patient visit, low complexity", "99204": "New patient visit, moderate complexity", "99205": "New patient visit, high complexity",
  "99212": "Return visit, straightforward", "99213": "Return visit, low complexity", "99214": "Return visit, moderate complexity", "99215": "Return visit, high complexity",
  "99024": "Post-op visit inside the global period (no charge)",
  "20610": "Large joint injection or aspiration", "20611": "Large joint injection or aspiration, ultrasound guided", "20605": "Medium joint injection or aspiration", "20606": "Medium joint injection, ultrasound guided",
  "20600": "Small joint injection or aspiration", "20604": "Small joint injection, ultrasound guided", "20550": "Tendon sheath or ligament injection", "20551": "Tendon origin or insertion injection", "20552": "Trigger point injection, 1-2 muscles",
  "27447": "Total knee replacement", "27446": "Partial knee replacement", "27130": "Total hip replacement", "27125": "Partial hip replacement", "23472": "Total shoulder replacement", "27702": "Total ankle replacement",
  "29881": "Knee arthroscopy, meniscectomy, one compartment", "29880": "Knee arthroscopy, meniscectomy, medial and lateral", "29888": "Arthroscopic ACL reconstruction", "29882": "Knee arthroscopy, meniscus repair",
  "29877": "Knee arthroscopy, chondroplasty", "29870": "Diagnostic knee arthroscopy", "29827": "Arthroscopic rotator cuff repair", "29826": "Arthroscopic subacromial decompression (add-on)",
  "29824": "Arthroscopic distal clavicle excision", "29828": "Arthroscopic biceps tenodesis", "29806": "Arthroscopic shoulder stabilization", "29823": "Shoulder arthroscopy, extensive debridement", "29822": "Shoulder arthroscopy, limited debridement",
  "23412": "Open rotator cuff repair, chronic", "23430": "Open biceps tenodesis", "64721": "Carpal tunnel release", "29848": "Endoscopic carpal tunnel release", "26055": "Trigger finger release", "25607": "Distal radius fracture fixation",
  "25609": "Distal radius fracture fixation, intra-articular", "27236": "Hip fracture fixation, femoral neck", "27245": "Intertrochanteric fracture fixation, intramedullary", "27814": "Bimalleolar ankle fracture fixation",
  "28296": "Bunion correction with metatarsal osteotomy", "27427": "Knee ligament reconstruction, extra-articular", "27570": "Knee manipulation under anesthesia",
  "22551": "Anterior cervical discectomy and fusion, first level", "22552": "Anterior cervical fusion, each additional level (add-on)", "22633": "Posterior lumbar interbody fusion, first level",
  "22634": "Posterior lumbar interbody fusion, each additional level (add-on)", "22612": "Posterolateral lumbar fusion, first level", "22614": "Posterolateral fusion, each additional level (add-on)",
  "22840": "Posterior segmental instrumentation, 2-3 segments (add-on)", "22842": "Posterior segmental instrumentation, 3-6 segments (add-on)", "22845": "Anterior instrumentation, 2-3 segments (add-on)",
  "22853": "Interbody device, each interspace (add-on)", "20930": "Allograft for spine surgery (add-on)", "20936": "Local autograft for spine surgery (add-on)", "63030": "Lumbar laminotomy and discectomy, one interspace",
  "63035": "Laminotomy, each additional interspace (add-on)", "63047": "Lumbar laminectomy for stenosis, one segment", "63048": "Laminectomy, each additional segment (add-on)", "63650": "Spinal cord stimulator lead placement, percutaneous",
  "64415": "Interscalene nerve block", "64447": "Femoral nerve block", "64445": "Sciatic nerve block", "64448": "Femoral nerve block, continuous catheter", "76942": "Ultrasound needle guidance", "77012": "CT needle guidance",
  "62321": "Cervical or thoracic epidural injection with imaging", "62323": "Lumbar or sacral epidural injection with imaging", "64483": "Lumbar or sacral transforaminal epidural, one level", "64484": "Transforaminal epidural, each additional level (add-on)",
  "64479": "Cervical or thoracic transforaminal epidural, one level", "64490": "Cervical facet injection, one level", "64493": "Lumbar facet injection, one level", "64494": "Lumbar facet injection, second level (add-on)",
  "64635": "Lumbar facet radiofrequency ablation, one level", "64636": "Facet radiofrequency ablation, each additional level (add-on)", "27096": "Sacroiliac joint injection with imaging",
  "72148": "MRI lumbar spine without contrast", "72141": "MRI cervical spine without contrast", "72100": "Lumbar spine X-ray, 2-3 views", "72040": "Cervical spine X-ray, 2-3 views",
  "73721": "MRI knee or other lower extremity joint without contrast", "73221": "MRI shoulder or other upper extremity joint without contrast", "73562": "Knee X-ray, 3 views", "73564": "Knee X-ray, 4 or more views",
  "73030": "Shoulder X-ray, 2 or more views", "73502": "Hip X-ray with pelvis, 2-3 views", "73610": "Ankle X-ray, 3 or more views", "73110": "Wrist X-ray, 3 or more views", "76882": "Limited ultrasound of an extremity",
  "77002": "Fluoroscopic needle guidance", "77003": "Fluoroscopic guidance for spine injection", "95886": "Needle EMG, each extremity (add-on)", "95910": "Nerve conduction studies, 7-8 studies",
  "97161": "PT evaluation, low complexity", "97162": "PT evaluation, moderate complexity", "97110": "Therapeutic exercise, each 15 minutes", "97140": "Manual therapy, each 15 minutes", "29105": "Long arm splint", "29125": "Short arm splint",
  "29505": "Long leg splint", "29515": "Short leg splint", "29405": "Short leg cast", "29075": "Short arm cast",
};

const GLOBAL_DAYS: Record<string, number> = { "000": 0, "010": 10, "090": 90 };
const SIDE_MODS = ["RT", "LT", "50", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "FA", "TA", "T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "E1", "E2", "E3", "E4"];
const isEM = (c: string) => /^99(20[2-5]|21[1-5]|22[1-3]|23[1-9])$/.test(c);
/** Extremity procedures, where payers expect RT, LT or 50. Spine, grafts and imaging of the spine don't take a side. */
const isExtremityProc = (c: string) => {
  const n = Number(c);
  if (!/^\d{5}$/.test(c)) return false;
  if (n >= 22000 && n <= 22899) return false; // spine
  if (n >= 20930 && n <= 20939) return false; // spine grafts
  if (n >= 20550 && n <= 20553) return false; // tendon, trigger points
  if (n >= 62000 && n <= 64999) return false; // spine and nerve (64721 handled below)
  return (n >= 20526 && n <= 29999) || n === 64721 || (n >= 73000 && n <= 73725);
};

export function parseCode(raw: string): Line {
  const s = raw.trim().toUpperCase();
  const um = s.match(/\s*(?:X|×)\s*(\d+)\s*$/);
  const units = um ? Number(um[1]) : 1;
  const body = um ? s.slice(0, um.index).trim() : s;
  const [code, ...mods] = body.split(/[-\s]+/).filter(Boolean);
  const kind: Line["kind"] = /^[A-TV-Z]\d[0-9A-Z](\.[0-9A-Z]{1,4})?$/.test(code) && !/^[A-V]\d{4}$/.test(code) ? "dx"
    : /^\d{4}[0-9FTU]$/.test(code) ? "cpt" : /^[A-V]\d{4}$/.test(code) ? "hcpcs" : "other";
  return { raw, code, mods, units, kind };
}

const money = (n: number) => Math.round(n * 100) / 100;
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b.slice(0, 10)) - Date.parse(a.slice(0, 10))) / 86400000);

/** ICD-10-CM description, or undefined when the code isn't in the loaded set. */
export function icdLabel(d: CodingData, code: string) {
  const v = d.icd[code];
  return v === undefined ? undefined : Array.isArray(v) ? v[0] : v;
}

/** Billable children of a header code, most useful first (right, left, bilateral, then the rest). */
function childrenOf(d: CodingData, code: string, limit = 8) {
  const out: { code: string; label: string }[] = [];
  for (const [c, v] of Object.entries(d.icd)) {
    if (c !== code && c.startsWith(code.includes(".") ? code : `${code}.`) && !Array.isArray(v)) out.push({ code: c, label: v });
  }
  const rank = (l: string) => (/unspecified/i.test(l) ? 3 : /right/i.test(l) ? 0 : /left/i.test(l) ? 1 : /bilateral/i.test(l) ? 2 : 2);
  return out.sort((a, b) => rank(a.label) - rank(b.label) || a.code.localeCompare(b.code)).slice(0, limit);
}

/** Codes under the same parent that name a side, for a code whose side is unspecified. */
const PART = "(side|knee|hip|shoulder|elbow|wrist|hand|ankle|foot|leg|arm|limb|upper limb|lower limb|lower leg|thigh|forearm|upper arm|finger|toe|ear|eye)";
/** A description that leaves the side open, e.g. "unspecified knee" or "unspecified side". */
const UNSIDED = new RegExp(`unspecified ${PART}|unspecified (right or left|laterality)`, "i");

/** Codes under the same parent that name a side, for a code whose side is unspecified. */
function sidedSiblings(d: CodingData, code: string, label: string) {
  if (!UNSIDED.test(label)) return [];
  const bare = code.replace(".", "");
  for (let n = bare.length - 1; n >= 3; n--) {
    const parent = n > 3 ? `${bare.slice(0, 3)}.${bare.slice(3, n)}` : bare.slice(0, 3);
    const kids = childrenOf(d, parent, 40).filter((k) => /right|left|bilateral/i.test(k.label) && !UNSIDED.test(k.label) && k.code.length === code.length);
    if (kids.length) return kids.slice(0, 6);
  }
  return [];
}

const sideOf = (label: string) => (/bilateral/i.test(label) ? "both" : /\bright\b/i.test(label) ? "right" : /\bleft\b/i.test(label) ? "left" : undefined);

export function checkCodes(d: CodingData, codes: string[], ctx: CheckContext): CodeCheck {
  const lines = codes.map(parseCode);
  const issues: CodeIssue[] = [];
  const S = d.sources;
  const facility = ctx.setting === "asc";
  const dx = lines.filter((l) => l.kind === "dx");
  const procs = lines.filter((l) => l.kind === "cpt" || l.kind === "hcpcs");

  // ---- Diagnoses ----
  for (const l of dx) {
    const v = d.icd[l.code];
    const inScope = /^(M|S(1[2-9]|[2-9]\d)|T84|T81[34]|Z47|Z96[67]|Z981|Z4[67]|G5[67]|G89|Q6[5-8]|Q7[2-9])/.test(l.code.replace(".", ""));
    if (v === undefined) {
      if (!inScope) continue; // outside the orthopedic set we load; leave it to the full scrubber
      const near = childrenOf(d, l.code.slice(0, Math.max(3, l.code.length - 1)), 6);
      issues.push({ code: l.code, level: "error", text: `${l.code} isn't a valid ICD-10-CM code for 2027.`, fix: near.length ? "Pick the code the note supports." : undefined, options: near.length ? near : undefined, source: S.icd10cm });
      continue;
    }
    if (Array.isArray(v)) {
      const kids = childrenOf(d, l.code);
      const seventh = /^S|^M8[04]|^T84/.test(l.code) && kids.some((k) => k.code.replace(".", "").length === 7);
      issues.push({ code: l.code, level: "error", text: `${l.code} (${v[0]}) is a category, not a billable code.`, fix: seventh ? "Injury codes need all 7 characters, ending in A (initial), D (subsequent) or S (sequela)." : "Add the characters the note supports, such as side or type.", options: kids, source: S.icd10cm });
      continue;
    }
    const sided = sidedSiblings(d, l.code, v);
    if (sided.length) issues.push({ code: l.code, level: "warn", text: `${l.code} doesn't say which side. Payers deny unspecified side codes when the note names one.`, fix: "Use the code for the side in the note.", options: sided, source: S.icd10cm });
    else if (/\bunspecified\b/i.test(v) && /^M(1[5-9]|2[2-5]|5[0-4]|75|76|77)/.test(l.code)) issues.push({ code: l.code, level: "info", text: `${l.code} is an unspecified code (${v}).`, fix: "Use a more specific code if the note gives type, site or level.", options: childrenOf(d, l.code.slice(0, 3), 6).filter((k) => !/unspecified/i.test(k.label)), source: S.icd10cm });
  }

  // ---- Procedures: status, MUE, modifiers ----
  for (const l of procs) {
    const p = d.pfs[l.code];
    if (l.kind === "hcpcs" && !d.hcpcs[l.code] && !p) continue; // not in the orthopedic set
    if (p) {
      if (p.s === "I") issues.push({ code: l.code, level: "error", text: `Medicare doesn't accept ${l.code}. It has a HCPCS code to use instead.`, source: S.pfs });
      else if (p.s === "N") issues.push({ code: l.code, level: "warn", text: `${l.code} is a non-covered service for Medicare. Get a signed waiver (ABN) before the service.`, source: S.pfs });
      else if (p.s === "B" && l.code !== "99024") issues.push({ code: l.code, level: "info", text: `${l.code} is bundled into other services and isn't paid separately by Medicare.`, source: S.pfs });
    }
    const m = d.mue[l.code]?.[facility ? "f" : "p"];
    const sameCode = procs.filter((x) => x.code === l.code);
    const units = sameCode.reduce((s, x) => s + x.units, 0); // a 50 line counts as one unit
    const splitBilateral = p?.b === 1 && sameCode.some((x) => x.mods.includes("RT")) && sameCode.some((x) => x.mods.includes("LT"));
    if (m && units > m[0] && sameCode[0] === l && !splitBilateral) {
      const kind = m[1] === 2 ? "a policy limit that can't be appealed" : m[1] === 3 ? "a clinical limit; more units need documentation and are often paid on appeal" : "a per-line limit";
      issues.push({ code: l.code, level: m[1] === 3 ? "warn" : "error", text: `${units} units of ${l.code} is over Medicare's limit of ${m[0]} per day (${kind}).`, fix: m[1] === 1 ? "Split the units across lines with RT/LT or 59/XS if they were separate sites." : `Bill ${m[0]} unit${m[0] === 1 ? "" : "s"} or document why more were medically needed.`, source: `${S.mue}, rationale: ${m[2]}` });
    }
    if (p && l.mods.includes("50") && p.b !== 1) {
      issues.push({ code: l.code, level: "error", text: `${l.code} can't take modifier 50.`, fix: p.b === 2 ? "The code already covers both sides. Bill it once with no side modifier." : p.b === 3 ? "Bill each side on its own line with RT and LT; each is paid in full." : "Bill each side on its own line with RT and LT.", source: S.pfs });
    }
    if (isExtremityProc(l.code) && !l.mods.some((x) => SIDE_MODS.includes(x)) && !(p && p.b === 2) && !(p && p.g === "XXX" && /^7/.test(l.code))) {
      issues.push({ code: l.code, level: "warn", text: `${l.code} has no side modifier.`, fix: `Add RT or LT (or 50 if both sides were done).`, source: "CMS claims processing manual, chapter 12" });
    }
    if (p && (l.mods.includes("80") || l.mods.includes("82") || l.mods.includes("AS"))) {
      if (p.a === 1) issues.push({ code: l.code, level: "error", text: `Medicare never pays an assistant surgeon on ${l.code}.`, fix: "Remove the assistant line.", source: S.pfs });
      else if (p.a === 0) issues.push({ code: l.code, level: "warn", text: `An assistant on ${l.code} is paid only with documentation of medical necessity.`, fix: "Attach the op note that explains why an assistant was needed.", source: S.pfs });
    }
    // Side mismatch with the diagnoses
    const side = l.mods.includes("RT") ? "right" : l.mods.includes("LT") ? "left" : undefined;
    if (side && dx.length) {
      const sides = dx.map((x) => sideOf(icdLabel(d, x.code) ?? "")).filter(Boolean);
      if (sides.length && !sides.includes(side) && !sides.includes("both")) issues.push({ code: l.code, level: "error", text: `${l.code}-${l.mods.join("-")} is on the ${side} side but the diagnoses are all ${sides[0]}-sided.`, fix: "Fix the modifier or the diagnosis so they match the note.", source: S.icd10cm });
    }
  }

  // Bilateral: the same code billed RT and LT on separate lines
  for (const code of new Set(procs.map((l) => l.code))) {
    const p = d.pfs[code];
    const ls = procs.filter((l) => l.code === code);
    if (p?.b === 1 && ls.some((l) => l.mods.includes("RT")) && ls.some((l) => l.mods.includes("LT"))) issues.push({ code, level: "warn", text: `${code} is billed right and left on separate lines.`, fix: `Medicare wants one line, ${code}-50, paid at 150%. Many commercial payers want RT and LT lines; check the payer.`, source: S.pfs });
  }

  // NCCI procedure-to-procedure edits: column 2 code is bundled into column 1 when billed together
  const bundled = new Set<Line>();
  if (d.ptp) {
    const seen = new Set<string>();
    for (const a of procs) for (const b of procs) {
      if (a === b || a.code === b.code) continue;
      const mi = d.ptp[a.code]?.[b.code];
      if (mi === undefined || seen.has(`${a.code}>${b.code}`)) continue;
      seen.add(`${a.code}>${b.code}`);
      if (isEM(b.code)) continue; // same-day E/M is covered by the 25/57 check below
      const sideA = a.mods.find((m) => SIDE_MODS.includes(m) && m !== "50"), sideB = b.mods.find((m) => SIDE_MODS.includes(m) && m !== "50");
      const differentSite = !!sideA && !!sideB && sideA !== sideB;
      const bypassed = b.mods.some((m) => ["59", "XE", "XS", "XP", "XU", "91"].includes(m)) || differentSite;
      if (mi === 0 || (mi === 1 && !bypassed)) for (const x of procs) if (x.code === b.code) bundled.add(x);
      if (mi === 0) issues.push({ code: b.code, level: "error", text: `${b.code} is bundled into ${a.code} and can never be billed with it, even with a modifier.`, fix: `Drop ${b.code}.`, source: S.ptp });
      else if (mi === 1 && !bypassed) issues.push({ code: b.code, level: "error", text: `${b.code} is bundled into ${a.code} when both are billed on the same day.`, fix: `Drop ${b.code}, or add XS (separate structure) or 59 only if the note shows a different site, side or session.`, source: S.ptp });
    }
  }

  // Add-on codes need their primary
  for (const l of procs) {
    const p = d.pfs[l.code];
    if (p?.g === "ZZZ" && !procs.some((x) => x !== l && d.pfs[x.code] && d.pfs[x.code].g !== "ZZZ" && d.pfs[x.code].g !== "XXX")) {
      issues.push({ code: l.code, level: "error", text: `${l.code} is an add-on code and needs its primary procedure on the same claim.`, source: S.pfs });
    }
  }

  // E/M with a procedure on the same day, and E/M inside a global period
  const ems = procs.filter((l) => isEM(l.code));
  const surg = procs.filter((l) => GLOBAL_DAYS[d.pfs[l.code]?.g ?? ""] !== undefined);
  for (const e of ems) {
    const major = surg.find((l) => d.pfs[l.code].g === "090");
    const minor = surg.find((l) => d.pfs[l.code].g !== "090");
    if (major && !e.mods.includes("57")) issues.push({ code: e.code, level: "warn", text: `${e.code} is billed with ${major.code}, which has a 90-day global period.`, fix: `If this visit is where the decision for surgery was made, bill ${e.code}-57. Otherwise the visit is part of the surgery and isn't billed.`, source: S.pfs });
    else if (!major && minor && !e.mods.includes("25")) issues.push({ code: e.code, level: "warn", text: `${e.code} is billed with ${minor.code} on the same day without modifier 25.`, fix: `Use ${e.code}-25 if the note shows a separate evaluation beyond the decision to do ${minor.code}. Otherwise drop the visit.`, source: S.pfs });
  }
  if (ctx.priorSurgery && ctx.dos) {
    const ps = d.pfs[ctx.priorSurgery.code];
    const days = ps ? GLOBAL_DAYS[ps.g] : undefined;
    const since = daysBetween(ctx.priorSurgery.date, ctx.dos);
    if (days && since >= 0 && since <= days) {
      for (const e of ems) if (!e.mods.some((x) => ["24", "25", "57"].includes(x))) issues.push({ code: e.code, level: "error", text: `This visit is day ${since} of the ${days}-day global period for ${ctx.priorSurgery.code} (${CPT_LABEL[ctx.priorSurgery.code] ?? "surgery"}).`, fix: `Bill 99024 at no charge for routine post-op care, or ${e.code}-24 if the visit was for an unrelated problem.`, options: [{ code: "99024", label: CPT_LABEL["99024"] }], source: S.pfs });
    }
  }

  // ---- Price on the Medicare physician fee schedule ----
  const priced: PricedLine[] = [];
  const surgical = procs.filter((l) => [2, 3].includes(d.pfs[l.code]?.m ?? 0) && !bundled.has(l)).sort((a, b) => rvuOf(d, b, facility) - rvuOf(d, a, facility));
  const primary = surgical.find((l) => d.pfs[l.code].g !== "ZZZ");
  for (const l of procs) {
    const p = d.pfs[l.code];
    const label = CPT_LABEL[l.code] ?? d.hcpcs[l.code] ?? "";
    if (!p || p.s === "I" || p.s === "N" || (p.s === "B" && l.code !== "99024") || p.s === "E" || p.s === "X") {
      priced.push({ code: l.raw, label, rvu: 0, pct: 0, amount: 0, note: p?.s === "C" ? "Priced by the Medicare contractor" : l.kind === "hcpcs" ? "Drug or supply, priced separately" : undefined });
      continue;
    }
    const rvu = rvuOf(d, l, facility);
    if (bundled.has(l)) { priced.push({ code: l.raw, label, rvu, pct: 0, amount: 0, note: "Bundled (NCCI), not paid" }); continue; }
    let pct = 1;
    let note: string | undefined;
    if (l.mods.includes("50") && p.b === 1) { pct *= 1.5; note = "Bilateral, 150%"; }
    if (surgical.includes(l) && p.g !== "ZZZ" && l !== primary) { pct *= 0.5; note = [note, "Multiple procedure, 50%"].filter(Boolean).join("; "); }
    if (l.mods.includes("80") || l.mods.includes("82")) { pct *= 0.16; note = "Assistant surgeon, 16%"; }
    if (l.mods.includes("AS")) { pct *= 0.136; note = "Non-physician assistant, 13.6%"; }
    priced.push({ code: l.raw, label, rvu, pct, amount: money(rvu * d.cf * pct * l.units), note });
  }
  const physician = money(priced.reduce((s, x) => s + x.amount, 0));

  // ---- ASC facility payment, when the rate file is loaded ----
  let fac: number | undefined;
  if (facility && d.asc) {
    const asc = procs.filter((l) => !bundled.has(l)).map((l) => ({ l, r: d.asc![l.code] })).filter((x) => x.r).sort((a, b) => b.r[0] - a.r[0]);
    let i = 0;
    fac = money(asc.reduce((s, { l, r }) => s + r[0] * (r[2] ? (i++ ? 0.5 : 1) : 1) * (l.mods.includes("50") && r[2] ? 1.5 : 1) * l.units, 0));
  }

  const order = { error: 0, warn: 1, info: 2 } as const;
  issues.sort((a, b) => order[a.level] - order[b.level]);
  return { issues, lines: priced, physician, facility: fac, sources: [S.icd10cm, S.hcpcs, S.mue, S.pfs, ...(d.ptp ? [S.ptp] : []), ...(d.asc ? [S.asc] : [])].filter(Boolean) };
}

function rvuOf(d: CodingData, l: Line, facility: boolean) {
  const p = d.pfs[l.code];
  return p ? (facility ? p.f : p.nf) : 0;
}

/** A compact reference for the scribe's prompt: the facts about the codes it is likely to use. */
export function codeBrief(d: CodingData, codes: string[]) {
  const out: string[] = [];
  for (const raw of codes) {
    const l = parseCode(raw);
    if (l.kind === "dx") {
      const v = d.icd[l.code];
      if (v === undefined) continue;
      if (Array.isArray(v)) out.push(`${l.code} is a header; billable codes: ${childrenOf(d, l.code, 6).map((k) => `${k.code} ${k.label}`).join("; ")}`);
      else out.push(`${l.code} ${v}`);
      continue;
    }
    const p = d.pfs[l.code];
    if (!p) continue;
    const m = d.mue[l.code]?.p;
    const inside = Object.entries(d.ptp?.[l.code] ?? {}).filter(([c2]) => !isEM(c2) && (CPT_LABEL[c2] || d.hcpcs[c2])).map(([c2, mi]) => `${c2}${mi === 0 ? " (never)" : ""}`).slice(0, 12);
    out.push(`${l.code}${CPT_LABEL[l.code] ? ` (${CPT_LABEL[l.code]})` : ""}: global ${p.g}${p.b === 1 ? ", bilateral allowed with 50" : p.b === 2 ? ", already bilateral" : ""}${p.a === 1 ? ", no assistant" : p.a === 2 ? ", assistant allowed" : ""}${m ? `, max ${m[0]} per day` : ""}${inside.length ? `; NCCI bundles these into it: ${inside.join(", ")}` : ""}`);
  }
  return out;
}
