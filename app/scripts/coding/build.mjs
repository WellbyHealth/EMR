// Builds Arrow's orthopedic coding reference from the public CMS files.
//
//   node scripts/coding/build.mjs <folder with the unzipped CMS files>
//
// Inputs (all from www.cms.gov, see README "Coding data"):
//   Code Descriptions/icd10cm_order_2027.txt            ICD-10-CM FY2027, public domain
//   HCPC2027_JAN_ANWEB.txt                              HCPCS Level II, January 2027
//   MCR_MUE_PractitionerServices_Eff_01-01-2027_R1.csv  NCCI medically unlikely edits, practitioner
//   MCR_MUE_OutpatientHospitalServices_Eff_01-01-2027_R1.csv  NCCI MUEs, facility (used for ASC claims)
//   PPRRVU2027_Jan.csv                                  Physician fee schedule relative value file, January 2027
//   ccipra-v330r0-f1..f4.txt                            NCCI practitioner procedure-to-procedure edits, Q1 2027 (AMA license click-through)
//   508-Version-Oct-2026-ASC-AA.csv                     ASC covered procedures and payment rates, October 2026 (AMA license click-through)
//
// Output: src/data/coding/ortho.json.gz (gzipped JSON, read on the server by src/lib/coding-data.ts). CPT descriptions are AMA copyright, so the output keeps CPT code
// numbers and CMS's own payment fields only; plain-language CPT labels live in src/lib/coding.ts.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const dir = process.argv[2];
if (!dir) { console.error("usage: node scripts/coding/build.mjs <cms folder>"); process.exit(1); }
const read = (f) => fs.readFileSync(path.join(dir, f), "latin1");
const out = path.join(path.dirname(new URL(import.meta.url).pathname), "../../src/data/coding/ortho.json.gz");

// ---- Which codes an orthopedic and spine ASC needs ----
const ICD_KEEP = [/^M/, /^S(1[2-9]|[2-9]\d)/, /^T84/, /^T81[34]/, /^Z47/, /^Z96[67]/, /^Z981/, /^Z4[67]/, /^G5[67]/, /^G89/, /^Q6[5-8]/, /^Q7[2-9]/];
const cptKeep = (c) => {
  if (!/^\d{5}$/.test(c)) return false;
  const n = Number(c);
  const R = [[10060, 10180], [11010, 11047], [12001, 13160], [15000, 15100], [20000, 29999], [61000, 64999], [72000, 73725], [76881, 76882], [76942, 76942], [77012, 77012], [20999, 20999],
    [77001, 77003], [95885, 95913], [97110, 97164], [97530, 97530], [97760, 97763], [99202, 99215], [99221, 99239], [99024, 99024], [36415, 36415]];
  return R.some(([lo, hi]) => n >= lo && n <= hi);
};
const HCPCS_KEEP = (code, desc) =>
  /^L[0-4]/.test(code) // orthotics
  || /^Q40(0\d|[1-4]\d|5[01])$/.test(code) // casts and splints
  || /^C1(713|76[2-4]|776|781|889)$/.test(code) // implants billed by an ASC: anchors, connective tissue, joint devices
  || /^E0(1[0-5]\d|21[78]|93[56])$/.test(code) // walking aids, cold therapy, CPM
  || (/^J/.test(code) && /triamcinolone|methylprednisolone|dexamethasone|betamethasone|hyaluron|hylan|lidocaine|bupivacaine|ropivacaine|ketorolac|cefazolin|vancomycin|tranexamic|ondansetron|clindamycin|collagenase|zoledronic|denosumab|teriparatide|abaloparatide|romosozumab|enoxaparin|heparin|fentanyl|morphine|hydromorphone|midazolam|propofol|ketamine|acetaminophen|dexmedetomidine/i.test(desc));

// ---- ICD-10-CM ----
const icd = {};
for (const line of read("Code Descriptions/icd10cm_order_2027.txt").split(/\r?\n/)) {
  if (line.length < 16) continue;
  const raw = line.slice(6, 13).trim();
  if (!ICD_KEEP.some((r) => r.test(raw))) continue;
  const billable = line[14] === "1";
  const long = line.slice(77).trim();
  const code = raw.length > 3 ? `${raw.slice(0, 3)}.${raw.slice(3)}` : raw;
  icd[code] = billable ? long : [long]; // a one-element array marks a header (not billable)
}

// ---- HCPCS Level II ----
const hcpcs = {};
for (const line of read("HCPC2027_JAN_ANWEB.txt").split(/\r?\n/)) {
  if (line.length < 120) continue;
  const code = line.slice(0, 5).trim();
  const rid = line[10];
  if (!/^[A-V]\d{4}$/.test(code) || (rid !== "3" && rid !== "4")) continue;
  if (line.slice(284, 292).trim()) continue; // terminated
  const long = line.slice(11, 91).trimEnd();
  if (rid === "3") hcpcs[code] = long.trim();
  else if (hcpcs[code] !== undefined) hcpcs[code] = `${hcpcs[code]} ${long.trim()}`.replace(/\s+/g, " ");
}
for (const c of Object.keys(hcpcs)) if (!HCPCS_KEEP(c, hcpcs[c])) delete hcpcs[c];

// ---- CSV helper ----
function csv(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
const keep = (c) => cptKeep(c) || hcpcs[c] !== undefined;

// ---- MUEs ----
const mue = {};
const MAI = { "1": 1, "2": 2, "3": 3 };
for (const [file, key] of [["MCR_MUE_PractitionerServices_Eff_01-01-2027_R1.csv", "p"], ["MCR_MUE_OutpatientHospitalServices_Eff_01-01-2027_R1.csv", "f"]]) {
  for (const r of csv(read(file))) {
    const c = (r[0] || "").trim();
    if (!/^[0-9A-Z]{4}[0-9A-Z]$/.test(c) || !keep(c)) continue;
    const v = Number(r[1]); if (!Number.isFinite(v)) continue;
    mue[c] ??= {};
    mue[c][key] = [v, MAI[(r[2] || "").trim()[0]] ?? 0, (r[3] || "").trim()];
  }
}

// ---- Physician fee schedule ----
const pfs = {};
let cf = 0;
for (const r of csv(read("PPRRVU2027_Jan.csv"))) {
  const c = (r[0] || "").trim(), mod = (r[1] || "").trim();
  if (!keep(c) || mod) continue; // global (no modifier) rows only
  const n = (i) => Number(r[i]) || 0;
  cf ||= n(27);
  pfs[c] = {
    s: r[3].trim(), // status: A active, B bundled, C carrier priced, I not valid for Medicare, T, X ...
    w: n(5), nf: n(11), f: n(12), g: r[14].trim(), pre: n(15), intra: n(16), post: n(17),
    m: Number(r[18]), b: Number(r[19]), a: Number(r[20]), co: Number(r[21]), t: Number(r[22]),
  };
}

// ---- NCCI procedure-to-procedure edits (active on Jan 1, 2027) ----
const ptp = {};
let pairs = 0;
for (const f of fs.readdirSync(dir).filter((f) => /^ccipra-.*-f\d\.txt$/i.test(f))) {
  for (const line of read(f).split(/\r?\n/)) {
    const [c1, c2, , eff, del, mi] = line.split("\t");
    if (!c1 || !/^\d{8}$/.test(eff || "") || !keep(c1) || !keep(c2)) continue;
    if (Number(eff) > 20270101 || (del !== "*" && Number(del) < 20270101)) continue;
    (ptp[c1] ??= {})[c2] = Number(mi);
    pairs++;
  }
}

// ---- ASC payment rates (Addendum AA) ----
const asc = {};
const ascFile = fs.readdirSync(dir).find((f) => /ASC-AA\.csv$/i.test(f));
if (ascFile) {
  for (const r of csv(read(ascFile))) {
    const c = (r[0] || "").replace(/^\uFEFF/, "").trim();
    if (!keep(c)) continue;
    const rate = Number((r[6] || "").replace(/[$,\s]/g, ""));
    asc[c] = [Number.isFinite(rate) ? rate : 0, (r[4] || "").trim(), (r[3] || "").trim() === "Y" ? 1 : 0];
  }
}

const data = {
  sources: {
    icd10cm: "ICD-10-CM FY2027 (CMS, effective Oct 1, 2026)",
    hcpcs: "HCPCS Level II, January 2027 (CMS)",
    mue: "NCCI Medically Unlikely Edits, effective Jan 1, 2027 (CMS)",
    pfs: "Medicare Physician Fee Schedule RVU27A, January 2027 (CMS), national, unadjusted for locality",
    ptp: "NCCI procedure-to-procedure edits, practitioner, Q1 2027 (CMS)",
    asc: `ASC payment rates, ${ascFile ? ascFile.match(/(\w+-\d{4})-ASC/)?.[1]?.replace("-", " ") ?? "" : ""} (CMS Addendum AA), national, unadjusted for wage index`,
  },
  cf, icd, hcpcs, mue, pfs, ptp, asc,
};
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, zlib.gzipSync(JSON.stringify(data), { level: 9 }));
console.log(`ptp ${pairs} pairs; asc ${Object.keys(asc).length}; cf ${cf}; icd ${Object.keys(icd).length}; hcpcs ${Object.keys(hcpcs).length}; mue ${Object.keys(mue).length}; pfs ${Object.keys(pfs).length}; ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
