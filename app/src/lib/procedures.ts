// Procedure charting: injection and treatment points placed on an anatomy map (or the patient's own photo), the
// product and dose at each point, before and after photos, and completion that takes the product out of inventory.
// Used for neurotoxin and filler in aesthetics, intralesional steroid in dermatology, joint, bursa, facet and trigger
// point injections in spine, ortho and primary care, foot and ankle injections and nail procedures in podiatry, IM
// injections in functional medicine, vaccine and injection sites on a dog or cat in veterinary, and intravitreal and
// eyelid injections in eye care.
import type { PracticeData, Procedure, ProcMapKind, ProcPoint, SpecialtyId, StockLot } from "./types";

// ---------- products

export interface ProcProduct {
  id: string;
  name: string;
  /** The inventory item this product is taken from (StockLot.item). */
  stockItem: string;
  category: string;
  /** What a dose at one point is measured in. */
  unit: "U" | "mL";
  step: number;
  defaultDose: number;
  /** Dose units in one stock unit (1 for units and mL; 1 mL syringe; 6 mL for a single-injection HA syringe). */
  perStock: number;
  stockUnit: string;
  costPerUnit: number;
  reorderAt: number;
  vendor: string;
  /** Dot color on the map. Every product also has its own name and a legend, so color is never the only cue. */
  color: string;
}

const P = (id: string, name: string, stockItem: string, category: string, unit: "U" | "mL", step: number, defaultDose: number, perStock: number, stockUnit: string, costPerUnit: number, reorderAt: number, vendor: string, color: string): ProcProduct =>
  ({ id, name, stockItem, category, unit, step, defaultDose, perStock, stockUnit, costPerUnit, reorderAt, vendor, color });

const BOTOX = P("botox", "Botox (onabotulinumtoxinA)", "Botox 100 units", "Neurotoxins", "U", 1, 4, 1, "units", 6.1, 300, "Allergan", "#3E5BD8");
const DYSPORT = P("dysport", "Dysport (abobotulinumtoxinA)", "Dysport 300 units", "Neurotoxins", "U", 5, 10, 1, "units", 1.9, 600, "Galderma", "#7B5CE0");
const JUVEDERM = P("juvederm", "Juvederm Ultra XC", "Juvederm Ultra XC", "Fillers", "mL", 0.05, 0.1, 1, "syringe", 285, 6, "Allergan", "#D0558F");
const LYFT = P("lyft", "Restylane Lyft", "Restylane Lyft", "Fillers", "mL", 0.05, 0.2, 1, "syringe", 270, 6, "Galderma", "#E07A3E");
const KEN10 = P("ken10", "Kenalog-10 (triamcinolone 10 mg/mL)", "Kenalog-10", "Injectables", "mL", 0.1, 0.2, 1, "mL", 7, 15, "Henry Schein", "#2F8F6B");
const LIDO_EPI = P("lido-epi", "Lidocaine 1% with epinephrine", "Lidocaine 1% with epinephrine", "Injectables", "mL", 0.5, 1, 1, "mL", 0.6, 100, "Henry Schein", "#8A6D3B");
const KEN40 = P("ken40", "Kenalog-40 (triamcinolone 40 mg/mL)", "Kenalog-40 (triamcinolone)", "Injectables", "mL", 0.25, 1, 1, "mL", 9, 10, "Henry Schein", "#2F8F6B");
const LIDO = P("lido", "Lidocaine 1% (plain)", "Lidocaine 1%", "Injectables", "mL", 0.5, 2, 1, "mL", 0.4, 100, "McKesson", "#8A6D3B");
const BUPI = P("bupi", "Bupivacaine 0.25%", "Bupivacaine 0.25%", "Injectables", "mL", 0.5, 2, 1, "mL", 0.9, 60, "McKesson", "#B0569A");
const HA = P("ha", "Synvisc-One (hylan G-F 20) 6 mL", "Synvisc-One 6 mL", "Viscosupplements", "mL", 6, 6, 6, "syringe", 640, 4, "Sanofi", "#3E5BD8");
const B12 = P("b12", "Vitamin B12 1000 mcg/mL", "Vitamin B12 (cyanocobalamin) 1000 mcg/mL", "Injectables", "mL", 0.5, 1, 1, "mL", 1.8, 30, "Empower Pharmacy", "#D0558F");
const DEX = P("dex", "Dexamethasone sodium phosphate 4 mg/mL", "Dexamethasone sodium phosphate 4 mg/mL", "Injectables", "mL", 0.25, 0.5, 1, "mL", 1.2, 30, "Henry Schein", "#3E5BD8");
const MARC = P("marc", "Bupivacaine 0.5% (Marcaine, plain)", "Bupivacaine 0.5% plain", "Injectables", "mL", 0.5, 2, 1, "mL", 1.1, 60, "McKesson", "#B0569A");
const PHENOL = P("phenol", "Phenol 89% (matrixectomy)", "Phenol 89% solution", "Nail care", "mL", 0.1, 0.2, 1, "mL", 3.5, 10, "Gordon Labs", "#E07A3E");
const RABIES = P("rabies", "Rabies vaccine (1 year)", "Rabies vaccine (1 year)", "Vaccines", "mL", 1, 1, 1, "dose", 3.2, 30, "Covetrus", "#3E5BD8");
const DHPP = P("dhpp", "DHPP vaccine", "DHPP vaccine", "Vaccines", "mL", 1, 1, 1, "dose", 4.1, 30, "Covetrus", "#2F8F6B");
const FVRCP = P("fvrcp", "FVRCP vaccine", "FVRCP vaccine", "Vaccines", "mL", 1, 1, 1, "dose", 3.6, 30, "Covetrus", "#2F8F6B");
const FELV = P("felv", "FeLV vaccine", "FeLV vaccine", "Vaccines", "mL", 1, 1, 1, "dose", 5.4, 20, "Covetrus", "#D0558F");
const CONVENIA = P("convenia", "Convenia (cefovecin 80 mg/mL)", "Convenia", "Injectables", "mL", 0.1, 1, 1, "mL", 22, 10, "Zoetis", "#E07A3E");
const CERENIA = P("cerenia", "Cerenia (maropitant 10 mg/mL)", "Cerenia 10 mg/mL", "Injectables", "mL", 0.1, 1, 1, "mL", 7.5, 20, "Zoetis", "#7B5CE0");
const AVASTIN = P("avastin", "Bevacizumab (Avastin) 1.25 mg/0.05 mL", "Bevacizumab 1.25 mg/0.05 mL syringe", "Intravitreal", "mL", 0.05, 0.05, 0.05, "syringe", 65, 20, "Leiters", "#3E5BD8");
const EYLEA = P("eylea", "Eylea (aflibercept) 2 mg/0.05 mL", "Eylea 2 mg vial", "Intravitreal", "mL", 0.05, 0.05, 0.05, "syringe", 1850, 6, "Regeneron", "#7B5CE0");
const LIDO2 = P("lido2", "Lidocaine 2% with epinephrine", "Lidocaine 2% with epinephrine", "Injectables", "mL", 0.5, 1, 1, "mL", 0.7, 60, "McKesson", "#8A6D3B");
const GLUT = P("glut", "Glutathione 200 mg/mL", "Glutathione 200 mg/mL", "Injectables", "mL", 0.5, 1, 1, "mL", 5, 20, "Empower Pharmacy", "#2F8F6B");

export const PROC_PRODUCTS: Partial<Record<SpecialtyId, ProcProduct[]>> = {
  "med-spa": [BOTOX, DYSPORT, JUVEDERM, LYFT],
  dermatology: [BOTOX, KEN10, LIDO_EPI],
  "spine-ortho": [KEN40, LIDO, BUPI, HA],
  "primary-care": [KEN40, LIDO],
  "functional-medicine": [B12, GLUT],
  podiatry: [DEX, KEN40, LIDO, MARC, PHENOL],
  veterinary: [RABIES, DHPP, FVRCP, FELV, CONVENIA, CERENIA],
  "surgery-center": [AVASTIN, EYLEA, KEN40, BOTOX, LIDO2],
};

export const procProducts = (s: SpecialtyId) => PROC_PRODUCTS[s] ?? [];
export const hasProcedures = (s: SpecialtyId) => procProducts(s).length > 0;

// ---------- maps and anatomic regions

export const MAP_LABEL: Record<ProcMapKind, string> = {
  face: "Face, front", "body-front": "Body, front", "body-back": "Body, back", "feet-dorsal": "Feet, top", "feet-plantar": "Feet, soles", eyes: "Eyes and lids",
  "dog-left": "Dog, left side", "dog-right": "Dog, right side", "cat-left": "Cat, left side", "cat-right": "Cat, right side", photo: "Patient photo",
};
/** The maps a specialty offers when adding one. A pet gets the maps for its own species. */
export function mapsFor(s: SpecialtyId, species?: string): ProcMapKind[] {
  if (s === "podiatry") return ["feet-dorsal", "feet-plantar", "body-front"];
  if (s === "surgery-center") return ["eyes", "face"];
  if (s === "veterinary") return /cat/i.test(species ?? "") ? ["cat-right", "cat-left"] : /dog/i.test(species ?? "") ? ["dog-right", "dog-left"] : ["dog-right", "dog-left", "cat-right", "cat-left"];
  return ["face", "body-front", "body-back"];
}
/** Side views of an animal show one side only: no mirrored pairs, and every region is on that side. */
const LATERAL: Partial<Record<ProcMapKind, "Left" | "Right">> = { "dog-left": "Left", "dog-right": "Right", "cat-left": "Left", "cat-right": "Right" };
export const mirrors = (k: ProcMapKind) => k !== "photo" && !LATERAL[k];
/** Diagram size in its own units. Points are stored as a fraction of width and height, so they survive any render size. */
export const MAP_SIZE: Record<ProcMapKind, [number, number]> = {
  face: [320, 400], "body-front": [270, 480], "body-back": [270, 480], "feet-dorsal": [320, 400], "feet-plantar": [320, 400], eyes: [400, 300],
  "dog-left": [400, 300], "dog-right": [400, 300], "cat-left": [400, 300], "cat-right": [400, 300], photo: [300, 400],
};

type Region = [name: string, x: number, y: number, bilateral?: boolean];
// Region centers in diagram units. Bilateral regions get "Right" or "Left" from the side of the patient they are on
// (on a front view the patient's right is on the viewer's left; on a back view it's on the viewer's right).
const FACE: Region[] = [
  ["Frontalis, upper row, midline", 160, 80], ["Frontalis, lower row, midline", 160, 112], ["Frontalis, upper row, lateral", 110, 88, true], ["Frontalis, lower row, lateral", 105, 118, true],
  ["Frontalis, upper row, medial", 138, 82, true], ["Frontalis, lower row, medial", 135, 115, true],
  ["Procerus", 160, 150], ["Corrugator, medial", 145, 143, true], ["Corrugator, lateral", 125, 140, true],
  ["Temple", 78, 138, true], ["Orbicularis oculi, lateral (crow's feet)", 95, 172, true], ["Lower eyelid, tear trough", 125, 190, true],
  ["Nasalis (bunny lines)", 148, 195, true], ["Nasal tip", 160, 222], ["Cheek, zygomatic arch", 88, 195, true], ["Midface, malar", 110, 207, true],
  ["Nasolabial fold", 132, 235, true], ["Upper lip, vermilion", 145, 253, true], ["Upper lip, philtrum", 160, 240], ["Lower lip, vermilion", 145, 266, true],
  ["Oral commissure", 128, 258, true], ["Marionette line", 125, 275, true], ["Depressor anguli oris", 120, 288, true], ["Mentalis", 160, 290], ["Chin, pogonion", 160, 305],
  ["Masseter", 95, 245, true], ["Jawline, prejowl", 118, 300, true], ["Jawline, angle", 95, 280, true], ["Platysmal band", 125, 335, true],
];
const BODY_FRONT: Region[] = [
  ["Forehead", 135, 40], ["Face", 135, 65], ["Anterior neck", 135, 92], ["Shoulder, glenohumeral (anterior)", 92, 122, true], ["Shoulder, subacromial", 86, 110, true],
  ["Deltoid", 80, 135, true], ["Pectoral", 112, 140, true], ["Sternum", 135, 135], ["Biceps", 78, 165, true], ["Elbow, medial epicondyle", 84, 190, true],
  ["Forearm, volar", 68, 215, true], ["Wrist, carpal tunnel", 60, 240, true], ["Thumb, CMC joint", 48, 250, true], ["Hand", 55, 265, true],
  ["Abdomen, upper", 135, 170], ["Abdomen, periumbilical", 135, 203], ["Abdomen, lateral", 110, 205, true], ["Hip, anterior", 102, 225, true], ["Groin", 118, 245, true],
  ["Thigh, anterior", 113, 280, true], ["Thigh, lateral (vastus lateralis)", 99, 282, true], ["Knee, suprapatellar", 113, 316, true], ["Knee, anterolateral", 104, 335, true], ["Knee, anteromedial", 122, 336, true],
  ["Shin", 112, 380, true], ["Ankle, anterior", 115, 430, true], ["Foot, dorsum", 110, 446, true],
];
const BODY_BACK: Region[] = [
  ["Occiput", 135, 45], ["Cervical spine, C5-C6 facet", 128, 85, true], ["Trapezius, upper", 108, 102, true], ["Shoulder, posterior", 85, 118, true], ["Levator scapulae", 122, 94, true],
  ["Rhomboid", 120, 135, true], ["Infraspinatus", 104, 142, true], ["Thoracic spine", 135, 155], ["Triceps", 78, 160, true], ["Elbow, lateral epicondyle", 70, 192, true],
  ["Latissimus", 104, 176, true], ["Lumbar facet, L3-L4", 128, 195, true], ["Lumbar facet, L4-L5", 128, 207, true], ["Lumbar facet, L5-S1", 128, 219, true], ["Quadratus lumborum", 110, 200, true],
  ["Sacroiliac joint", 124, 232, true], ["Gluteus medius", 104, 224, true], ["Greater trochanter bursa", 94, 246, true], ["Gluteus maximus", 116, 246, true],
  ["Hamstring", 113, 290, true], ["Knee, popliteal", 113, 335, true], ["Calf, gastrocnemius", 113, 372, true], ["Achilles tendon", 115, 420, true], ["Heel, plantar fascia origin", 115, 446, true],
];
// Both feet, drawn as the clinician faces them: the patient's right foot on the viewer's left in both views.
const FEET_DORSAL: Region[] = [
  ["Hallux nail, medial border", 133, 58, true], ["Hallux nail, lateral border", 112, 58, true], ["Hallux, interphalangeal joint", 124, 88, true], ["Hallux, base", 124, 113, true],
  ["2nd toe", 90, 62, true], ["3rd toe", 69, 74, true], ["4th toe", 52, 92, true], ["5th toe", 36, 110, true],
  ["1st MTP joint (bunion)", 142, 140, true], ["2nd MTP joint", 98, 128, true], ["5th metatarsal head (tailor's bunion)", 33, 145, true],
  ["Dorsal midfoot", 98, 200, true], ["5th metatarsal base", 36, 215, true], ["Sinus tarsi", 62, 270, true],
  ["Ankle, anterior", 108, 292, true], ["Medial malleolus", 134, 312, true], ["Lateral malleolus", 50, 300, true],
];
const FEET_PLANTAR: Region[] = [
  ["Hallux, plantar", 128, 75, true], ["2nd toe, plantar", 95, 68, true], ["3rd toe, plantar", 75, 82, true], ["4th toe, plantar", 60, 98, true], ["5th toe, plantar", 45, 120, true],
  ["1st metatarsal head, sesamoids", 128, 150, true], ["2nd metatarsal head", 102, 140, true], ["3rd interspace (Morton's neuroma)", 76, 134, true], ["5th metatarsal head", 50, 160, true],
  ["Medial arch", 125, 225, true], ["Lateral midfoot", 52, 230, true], ["Plantar fascia, central band", 95, 245, true],
  ["Plantar fascia origin, medial heel", 115, 292, true], ["Heel, plantar", 96, 322, true],
];
// Both eyes from the front, the patient's right eye on the viewer's left.
const EYES: Region[] = [
  ["Brow, medial", 145, 98, true], ["Brow, lateral", 70, 108, true], ["Upper eyelid", 110, 125, true], ["Upper lid margin", 110, 137, true],
  ["Lower lid margin", 110, 168, true], ["Lower eyelid", 110, 182, true], ["Medial canthus", 150, 163, true], ["Lateral canthus", 64, 152, true],
  ["Lateral orbital rim (crow's feet)", 42, 155, true], ["Globe, inferotemporal pars plana", 95, 162, true], ["Globe, superotemporal pars plana", 88, 141, true],
  ["Cornea", 112, 150, true], ["Lacrimal sac", 160, 180, true], ["Glabella", 200, 120], ["Nasal bridge", 200, 165],
];
// Side views drawn facing the viewer's left (the animal's left side). The right side view is the same art flipped.
const DOG: Region[] = [
  ["Head", 68, 48], ["Ear", 108, 48], ["Muzzle", 42, 82], ["Neck, dorsal (scruff)", 130, 92], ["Neck, lateral", 118, 112], ["Shoulder", 142, 130],
  ["Thorax, lateral", 190, 145], ["Flank", 255, 150], ["Lumbar, epaxial", 250, 105], ["Hip", 292, 120], ["Thigh", 300, 150], ["Tail base", 312, 112],
  ["Forelimb, elbow", 135, 178], ["Forelimb, distal", 140, 222], ["Forepaw", 140, 258], ["Abdomen, ventral", 225, 180],
  ["Hindlimb, stifle", 306, 196], ["Hindlimb, distal", 320, 216], ["Hock", 330, 235], ["Hind paw", 322, 260],
];
const CAT: Region[] = [
  ["Head", 75, 85], ["Ear", 68, 60], ["Muzzle", 35, 100], ["Neck, dorsal (scruff)", 120, 108], ["Shoulder", 128, 150], ["Thorax, lateral", 180, 160],
  ["Flank", 245, 175], ["Lumbar, epaxial", 240, 118], ["Hip", 275, 135], ["Thigh", 270, 170], ["Tail base", 290, 122], ["Tail, distal", 350, 127],
  ["Forelimb, elbow", 110, 190], ["Forelimb, distal", 108, 225], ["Forepaw", 108, 255], ["Abdomen, ventral", 205, 190],
  ["Hindlimb, stifle", 265, 200], ["Hindlimb, distal", 280, 220], ["Hind paw", 290, 255],
];
const flip = (list: Region[], w: number): Region[] => list.map(([n, x, y]) => [n, w - x, y]);
const REGIONS: Record<ProcMapKind, Region[]> = {
  face: FACE, "body-front": BODY_FRONT, "body-back": BODY_BACK, "feet-dorsal": FEET_DORSAL, "feet-plantar": FEET_PLANTAR, eyes: EYES,
  "dog-left": DOG, "dog-right": flip(DOG, 400), "cat-left": CAT, "cat-right": flip(CAT, 400), photo: [],
};

/** The named region nearest a point (x and y as fractions), with the patient's side. */
export function regionAt(kind: ProcMapKind, x: number, y: number): string {
  const [w, h] = MAP_SIZE[kind];
  const px = x * w, py = y * h;
  const list = REGIONS[kind];
  if (!list.length) return "Point on photo";
  const mid = w / 2;
  let best: Region | null = null, bestD = Infinity;
  for (const r of list) {
    // Bilateral regions are listed on the viewer's left. Mirror the point across the midline to compare with them.
    const qx = r[3] && px > mid ? w - px : px;
    const d = (qx - r[1]) ** 2 + (py - r[2]) ** 2;
    if (d < bestD) { bestD = d; best = r; }
  }
  if (!best) return "Point";
  const side = LATERAL[kind];
  if (side) return `${side} ${best[0].charAt(0).toLowerCase()}${best[0].slice(1)}`;
  if (!best[3]) return best[0];
  const viewerLeft = px < mid;
  const patientRight = kind === "body-back" ? !viewerLeft : viewerLeft;
  return `${patientRight ? "Right" : "Left"} ${best[0].charAt(0).toLowerCase()}${best[0].slice(1)}`;
}

/** Every named region on a map, both sides, as fractions: the keyboard and VoiceOver way to place a point. */
export function regionList(kind: ProcMapKind): { name: string; x: number; y: number }[] {
  const [w, h] = MAP_SIZE[kind];
  const out: { name: string; x: number; y: number }[] = [];
  for (const r of REGIONS[kind]) {
    const sides = r[3] ? [r[1], w - r[1]] : [r[1]];
    for (const x of sides) out.push({ name: regionAt(kind, x / w, r[2] / h), x: +(x / w).toFixed(3), y: +(r[2] / h).toFixed(3) });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** Mirror a point across the vertical midline. */
export const mirrorX = (x: number) => Math.round((1 - x) * 1000) / 1000;
/** Points this close to the midline are not mirrored (they sit on it). */
export const onMidline = (x: number) => Math.abs(x - 0.5) < 0.02;

// ---------- totals and inventory

export const fmtDose = (n: number, unit: "U" | "mL") => (unit === "U" ? `${Math.round(n)} U` : `${+n.toFixed(2)} mL`);

export function totals(proc: Procedure, products: ProcProduct[]) {
  const by = new Map<string, number>();
  for (const pt of proc.points) by.set(pt.productId, (by.get(pt.productId) ?? 0) + pt.dose);
  return [...by.entries()].map(([id, dose]) => {
    const product = products.find((p) => p.id === id)!;
    return { product, dose, count: proc.points.filter((p) => p.productId === id).length, stockQty: stockNeeded(product, dose) };
  }).filter((t) => t.product);
}

/** Stock units to take out: whole syringes for fillers and viscosupplement, the exact amount for units and mL. */
export function stockNeeded(p: ProcProduct, dose: number) {
  const q = dose / p.perStock;
  return p.stockUnit === "syringe" ? Math.ceil(q - 1e-9) : Math.round(q * 100) / 100;
}

export const onHand = (d: PracticeData, p: ProcProduct) => (d.stock ?? []).filter((l) => l.item === p.stockItem).reduce((s, l) => s + l.qty, 0);
export const nextLot = (d: PracticeData, p: ProcProduct) => (d.stock ?? []).filter((l) => l.item === p.stockItem && l.qty > 0).sort((a, b) => a.expires.localeCompare(b.expires))[0];

/** Take what the procedure used out of inventory, lot that expires first, and record each lot on the procedure and in
 *  the usage log. Returns any shortfall so the sheet can say so. Mutates the draft. */
export function deductStock(d: PracticeData, proc: Procedure, products: ProcProduct[], by: string): { short: string[] } {
  const short: string[] = [];
  proc.lots = [];
  d.stockUse = d.stockUse ?? [];
  for (const t of totals(proc, products)) {
    let left = t.stockQty;
    const lots = (d.stock ?? []).filter((l) => l.item === t.product.stockItem && l.qty > 0).sort((a, b) => a.expires.localeCompare(b.expires));
    for (const l of lots) {
      if (left <= 0) break;
      const n = Math.round(Math.min(left, l.qty) * 100) / 100;
      l.qty = Math.round((l.qty - n) * 100) / 100;
      left = Math.round((left - n) * 100) / 100;
      proc.lots.push({ productId: t.product.id, item: l.item, lot: l.lot, expires: l.expires, qty: n, unit: l.unit });
      d.stockUse.unshift({ id: `SU-${proc.id}-${l.id}`, at: new Date().toISOString(), item: l.item, lot: l.lot, qty: n, unit: l.unit, patientId: proc.patientId, by, note: `Procedure: ${proc.title}` });
    }
    if (left > 0) short.push(`${t.product.name}: ${left} ${t.product.stockUnit} not in stock`);
  }
  return { short };
}

/** Practices that chart procedures get the products as inventory items if they don't stock them yet. */
function ensureStock(d: PracticeData) {
  d.stock = d.stock ?? [];
  procProducts(d.specialty).forEach((p, i) => {
    if (d.stock!.some((l) => l.item === p.stockItem)) return;
    d.stock!.push({
      id: `lotp-${p.id}`, item: p.stockItem, category: p.category, unit: p.stockUnit, costPerUnit: p.costPerUnit, reorderAt: p.reorderAt, vendor: p.vendor,
      lot: `${p.id.slice(0, 2).toUpperCase()}${4100 + i * 37}A`, expires: new Date(Date.now() + (120 + i * 40) * 86400000).toISOString(),
      qty: p.stockUnit === "syringe" ? p.reorderAt * 3 : p.reorderAt * 3, location: "Med room",
    } satisfies StockLot);
  });
}

// ---------- templates for a new procedure

export interface ProcTemplate { title: string; map: ProcMapKind; productId: string; code?: string }
export const TEMPLATES: Partial<Record<SpecialtyId, ProcTemplate[]>> = {
  "med-spa": [
    { title: "Neurotoxin, forehead and glabellar lines", map: "face", productId: "botox", code: "64612" },
    { title: "Neurotoxin, crow's feet", map: "face", productId: "botox" },
    { title: "Dermal filler, lips", map: "face", productId: "juvederm" },
    { title: "Dermal filler, cheeks and midface", map: "face", productId: "lyft" },
    { title: "Masseter reduction", map: "face", productId: "dysport" },
  ],
  dermatology: [
    { title: "Neurotoxin, glabellar lines", map: "face", productId: "botox", code: "64612" },
    { title: "Intralesional steroid injection", map: "body-front", productId: "ken10", code: "11900" },
    { title: "Local anesthesia for excision", map: "body-back", productId: "lido-epi" },
  ],
  "spine-ortho": [
    { title: "Knee injection, intra-articular", map: "body-front", productId: "ken40", code: "20610" },
    { title: "Shoulder injection, subacromial", map: "body-front", productId: "ken40", code: "20610" },
    { title: "Lumbar facet injections", map: "body-back", productId: "ken40", code: "64493" },
    { title: "Greater trochanter bursa injection", map: "body-back", productId: "ken40", code: "20610" },
    { title: "Viscosupplement, knee", map: "body-front", productId: "ha", code: "20610" },
  ],
  "primary-care": [
    { title: "Trigger point injections", map: "body-back", productId: "lido", code: "20552" },
    { title: "Joint injection, knee or shoulder", map: "body-front", productId: "ken40", code: "20610" },
  ],
  "functional-medicine": [
    { title: "IM injection, B12", map: "body-front", productId: "b12", code: "96372" },
    { title: "IM injection, glutathione", map: "body-front", productId: "glut", code: "96372" },
  ],
  podiatry: [
    { title: "Plantar fascia injection", map: "feet-plantar", productId: "dex", code: "20550" },
    { title: "Morton's neuroma injection", map: "feet-plantar", productId: "dex", code: "64455" },
    { title: "Partial nail avulsion, ingrown nail", map: "feet-dorsal", productId: "lido", code: "11730" },
    { title: "Chemical matrixectomy (phenol)", map: "feet-dorsal", productId: "phenol", code: "11750" },
    { title: "1st MTP joint injection", map: "feet-dorsal", productId: "ken40", code: "20600" },
    { title: "Digital block", map: "feet-dorsal", productId: "marc", code: "64450" },
  ],
  veterinary: [
    { title: "Vaccines, dog (rabies and DHPP)", map: "dog-right", productId: "rabies" },
    { title: "Vaccines, cat (rabies, FVRCP and FeLV)", map: "cat-right", productId: "rabies" },
    { title: "Antibiotic injection (Convenia)", map: "dog-left", productId: "convenia" },
    { title: "Anti-nausea injection (Cerenia)", map: "dog-left", productId: "cerenia" },
    { title: "Antibiotic injection, cat (Convenia)", map: "cat-left", productId: "convenia" },
  ],
  "surgery-center": [
    { title: "Intravitreal injection, bevacizumab", map: "eyes", productId: "avastin", code: "67028" },
    { title: "Intravitreal injection, aflibercept", map: "eyes", productId: "eylea", code: "67028" },
    { title: "Chalazion, intralesional steroid", map: "eyes", productId: "ken40", code: "11900" },
    { title: "Botox for blepharospasm", map: "eyes", productId: "botox", code: "64612" },
  ],
};
/** Templates that fit this patient: a pet gets the ones for its own species. */
export const templatesFor = (s: SpecialtyId, species?: string) => (TEMPLATES[s] ?? []).filter((t) => !t.map.startsWith("dog") && !t.map.startsWith("cat") || !species || t.map.startsWith(species.toLowerCase().slice(0, 3)));

// ---------- sample procedures

const pt = (map: string, kind: ProcMapKind, productId: string, dose: number, x: number, y: number, i: number, pair?: string): ProcPoint =>
  ({ id: `${map}-${i}`, mapId: map, productId, dose, x: +(x / MAP_SIZE[kind][0]).toFixed(3), y: +(y / MAP_SIZE[kind][1]).toFixed(3), region: regionAt(kind, x / MAP_SIZE[kind][0], y / MAP_SIZE[kind][1]), pair });

/** Bilateral sample points: one on each side, paired, plus any on the midline. */
function sym(map: string, kind: ProcMapKind, productId: string, spec: [x: number, y: number, dose: number][]): ProcPoint[] {
  const W = MAP_SIZE[kind][0];
  const out: ProcPoint[] = [];
  let i = 0;
  for (const [x, y, dose] of spec) {
    if (Math.abs(x - W / 2) < 2) { out.push(pt(map, kind, productId, dose, x, y, i++)); continue; }
    const a = i++, b = i++;
    out.push(pt(map, kind, productId, dose, x, y, a, `${map}-${b}`), pt(map, kind, productId, dose, W - x, y, b, `${map}-${a}`));
  }
  return out;
}

const daysAgo = (n: number, h = 10) => { const t = new Date(); t.setHours(h, 0, 0, 0); return new Date(t.getTime() - n * 86400000).toISOString(); };

export function addProcedures(d: PracticeData): PracticeData {
  if (d.procedures) return d;
  d.procedures = [];
  if (!hasProcedures(d.specialty)) return d;
  ensureStock(d);
  const adults = d.patients.filter((p) => !p.pet && p.age >= 25);
  const f = adults.filter((p) => p.sex === "F");
  const prov = d.providers[0];
  const lotOf = (item: string) => (d.stock ?? []).find((l) => l.item === item);
  const done = (p: Procedure, productIds: string[]) => {
    p.lots = productIds.map((id) => {
      const prod = procProducts(d.specialty).find((x) => x.id === id)!;
      const l = lotOf(prod.stockItem);
      const dose = p.points.filter((x) => x.productId === id).reduce((s, x) => s + x.dose, 0);
      return { productId: id, item: prod.stockItem, lot: l?.lot ?? "LOT", expires: l?.expires ?? daysAgo(-200), qty: stockNeeded(prod, dose), unit: prod.stockUnit };
    });
  };
  const add = (p: Procedure) => d.procedures!.push(p);

  if (d.specialty === "med-spa" || d.specialty === "dermatology") {
    const who = f[0] ?? adults[0];
    const forehead: Procedure = {
      id: "PR-1001", patientId: who.id, providerId: prov.id, title: "Neurotoxin, forehead and glabellar lines", code: "64612", status: "completed",
      createdAt: daysAgo(16, 9), startedAt: daysAgo(16, 10), completedAt: daysAgo(16, 11), completedBy: prov.name,
      maps: [{ id: "m1", kind: "face" }],
      points: [
        ...sym("m1", "face", "botox", [[105, 118, 4], [135, 115, 4], [110, 88, 4], [138, 82, 4]]),
        pt("m1", "face", "botox", 4, 160, 150, 20),
        ...sym("m1", "face", "botox", [[145, 143, 4], [125, 140, 4]]).map((x) => ({ ...x, id: x.id.replace("m1-", "m1-g"), pair: x.pair?.replace("m1-", "m1-g") })),
      ],
      photos: [
        { id: "ph1", kind: "before", src: "sample:forehead-before", caption: "Brows raised, day 0", at: daysAgo(16, 10) },
        { id: "ph2", kind: "after", src: "sample:forehead-after", caption: "Brows raised, day 14", at: daysAgo(2, 15) },
      ],
      notes: "Reconstituted 100 U in 2.5 mL preservative-free saline (4 U per 0.1 mL). Consent signed, pre-treatment photos taken. Tolerated well, no adverse events. Post-procedure instructions given, follow-up in 2 weeks.",
    };
    done(forehead, ["botox"]);
    add(forehead);
    if (d.specialty === "med-spa") {
      const who2 = f[1] ?? adults[1] ?? who;
      add({
        id: "PR-1002", patientId: who.id, providerId: prov.id, title: "Dermal filler, lips and midface", status: "planned",
        createdAt: daysAgo(0, 8), maps: [{ id: "m1", kind: "face" }],
        points: [
          ...sym("m1", "face", "juvederm", [[145, 253, 0.15], [145, 266, 0.2]]),
          pt("m1", "face", "juvederm", 0.1, 160, 240, 10),
          ...sym("m1", "face", "lyft", [[110, 207, 0.4], [88, 195, 0.3]]).map((x) => ({ ...x, id: x.id.replace("m1-", "m1-c"), pair: x.pair?.replace("m1-", "m1-c") })),
        ],
        photos: [], notes: "Plan: 1 syringe Juvederm Ultra XC for lips, 1 syringe Restylane Lyft for midface volume. Reviewed vascular occlusion risk and hyaluronidase on hand.",
      });
      const mass: Procedure = {
        id: "PR-1003", patientId: who2.id, providerId: d.providers[1]?.id ?? prov.id, title: "Masseter reduction", status: "completed",
        createdAt: daysAgo(40, 9), startedAt: daysAgo(40, 14), completedAt: daysAgo(40, 15), completedBy: d.providers[1]?.name ?? prov.name,
        maps: [{ id: "m1", kind: "face" }], points: sym("m1", "face", "dysport", [[95, 240, 25], [90, 255, 25], [102, 262, 25]]), photos: [], notes: "Three points per side in the lower masseter, 75 U Dysport per side. Patient clenched to confirm the muscle border.",
      };
      done(mass, ["dysport"]);
      add(mass);
    } else {
      const who2 = adults[2] ?? who;
      const kel: Procedure = {
        id: "PR-1004", patientId: who2.id, providerId: prov.id, title: "Intralesional steroid injection, keloids", code: "11900", status: "completed",
        createdAt: daysAgo(9, 9), startedAt: daysAgo(9, 13), completedAt: daysAgo(9, 13), completedBy: prov.name,
        maps: [{ id: "m1", kind: "body-front" }], points: [pt("m1", "body-front", "ken10", 0.3, 135, 132, 0), pt("m1", "body-front", "ken10", 0.2, 112, 140, 1)], photos: [],
        notes: "Two keloids on the chest, 6 mm and 4 mm. Kenalog 10 mg/mL injected until blanching. Repeat in 4 to 6 weeks.",
      };
      done(kel, ["ken10"]);
      add(kel);
    }
  }

  if (d.specialty === "spine-ortho" || d.specialty === "primary-care") {
    const a = adults[0], b = adults[1] ?? adults[0], c = adults[3] ?? adults[0];
    const knee: Procedure = {
      id: "PR-2001", patientId: a.id, providerId: prov.id, title: "Knee injection, intra-articular", code: "20610", status: "completed",
      createdAt: daysAgo(21, 9), startedAt: daysAgo(21, 11), completedAt: daysAgo(21, 11), completedBy: prov.name,
      maps: [{ id: "m1", kind: "body-front" }],
      points: [{ ...pt("m1", "body-front", "ken40", 1, 104, 335, 0) }, { ...pt("m1", "body-front", "lido", 4, 104, 335, 1), x: +(107 / 270).toFixed(3), y: +(341 / 480).toFixed(3) }],
      photos: [], notes: "Right knee, anterolateral approach, sterile prep with chlorhexidine. Aspirated 8 mL clear yellow fluid, then injected 40 mg triamcinolone with 4 mL 1% lidocaine. Tolerated well. Ice, limit activity 48 hours.",
    };
    done(knee, ["ken40", "lido"]);
    add(knee);
    if (d.specialty === "spine-ortho") {
      add({
        id: "PR-2002", patientId: b.id, providerId: prov.id, title: "Lumbar facet injections", code: "64493", status: "planned", createdAt: daysAgo(0, 8),
        maps: [{ id: "m1", kind: "body-back" }],
        points: [...sym("m1", "body-back", "ken40", [[128, 207, 0.5], [128, 219, 0.5]]), ...sym("m1", "body-back", "bupi", [[119, 207, 1], [119, 219, 1]]).map((x) => ({ ...x, id: x.id.replace("m1-", "m1-b"), pair: x.pair?.replace("m1-", "m1-b") }))],
        photos: [], notes: "Bilateral L4-L5 and L5-S1 facet joints under fluoroscopy. Plan 20 mg triamcinolone and 1 mL 0.25% bupivacaine per level per side.",
      });
      const shoulder: Procedure = {
        id: "PR-2003", patientId: c.id, providerId: d.providers[1]?.id ?? prov.id, title: "Shoulder injection, subacromial", code: "20610", status: "completed",
        createdAt: daysAgo(48, 9), startedAt: daysAgo(48, 15), completedAt: daysAgo(48, 15), completedBy: d.providers[1]?.name ?? prov.name,
        maps: [{ id: "m1", kind: "body-front" }], points: [pt("m1", "body-front", "ken40", 1, 86, 110, 0), { ...pt("m1", "body-front", "lido", 3, 86, 110, 1), x: +(90 / 270).toFixed(3), y: +(115 / 480).toFixed(3) }],
        photos: [], notes: "Right shoulder, posterior approach to the subacromial space. 40 mg triamcinolone with 3 mL 1% lidocaine. Impingement signs improved after injection.",
      };
      done(shoulder, ["ken40", "lido"]);
      add(shoulder);
    } else {
      add({
        id: "PR-2004", patientId: b.id, providerId: prov.id, title: "Trigger point injections", code: "20552", status: "planned", createdAt: daysAgo(0, 8),
        maps: [{ id: "m1", kind: "body-back" }], points: sym("m1", "body-back", "lido", [[108, 102, 1], [122, 94, 1]]), photos: [],
        notes: "Upper trapezius and levator scapulae trigger points, both sides. 1 mL 1% lidocaine each.",
      });
    }
  }

  if (d.specialty === "podiatry") {
    const a = adults[0], b = adults[1] ?? adults[0], c = adults[2] ?? adults[0];
    const pl = "feet-plantar", dor = "feet-dorsal";
    const heel: Procedure = {
      id: "PR-4001", patientId: a.id, providerId: prov.id, title: "Plantar fascia injection", code: "20550", status: "completed",
      createdAt: daysAgo(18, 9), startedAt: daysAgo(18, 10), completedAt: daysAgo(18, 10), completedBy: prov.name,
      maps: [{ id: "m1", kind: pl }],
      points: [pt("m1", pl, "dex", 0.5, 115, 292, 0), { ...pt("m1", pl, "lido", 1, 115, 292, 1), x: +(119 / 320).toFixed(3), y: +(298 / 400).toFixed(3) }],
      photos: [], notes: "Right heel, medial approach at the plantar fascia origin. 2 mg dexamethasone with 1 mL 1% lidocaine. Point tender before, improved after. Night splint and stretching reviewed. Recheck in 3 weeks.",
    };
    done(heel, ["dex", "lido"]);
    add(heel);
    add({
      id: "PR-4002", patientId: b.id, providerId: prov.id, title: "Partial nail avulsion with phenol matrixectomy", code: "11750", status: "planned", createdAt: daysAgo(0, 8),
      maps: [{ id: "m1", kind: dor }],
      points: [pt("m1", dor, "marc", 1.5, 182, 115, 0), pt("m1", dor, "marc", 1.5, 210, 115, 1), pt("m1", dor, "phenol", 0.2, 187, 58, 2)],
      photos: [], notes: "Left hallux, medial border, recurrent ingrown nail with granulation. Digital block with 3 mL 0.5% bupivacaine plain, then partial avulsion and three 30-second applications of phenol.",
    });
    const neuroma: Procedure = {
      id: "PR-4003", patientId: c.id, providerId: d.providers[1]?.id ?? prov.id, title: "Morton's neuroma injection", code: "64455", status: "completed",
      createdAt: daysAgo(35, 9), startedAt: daysAgo(35, 14), completedAt: daysAgo(35, 14), completedBy: d.providers[1]?.name ?? prov.name,
      maps: [{ id: "m1", kind: dor }, { id: "m2", kind: pl }],
      points: [pt("m2", pl, "dex", 0.5, 244, 134, 0), { ...pt("m2", pl, "marc", 1, 244, 134, 1), x: +(240 / 320).toFixed(3), y: +(139 / 400).toFixed(3) }],
      photos: [], notes: "Left 3rd interspace, positive Mulder's click. Dorsal approach, 2 mg dexamethasone with 1 mL 0.5% bupivacaine. Wider toe box shoes and a metatarsal pad. Second injection if still symptomatic in 4 weeks.",
    };
    done(neuroma, ["dex", "marc"]);
    add(neuroma);
  }

  if (d.specialty === "veterinary") {
    const dogs = d.patients.filter((p) => p.pet?.species === "Dog"), cats = d.patients.filter((p) => p.pet?.species === "Cat");
    const vp = d.providers[0], rvt = d.providers.find((x) => x.role.includes("RVT")) ?? vp;
    if (dogs[0]) {
      const dv: Procedure = {
        id: "PR-5001", patientId: dogs[0].id, providerId: vp.id, title: "Vaccines, dog (rabies and DHPP)", status: "completed",
        createdAt: daysAgo(9, 9), startedAt: daysAgo(9, 10), completedAt: daysAgo(9, 10), completedBy: rvt.name,
        maps: [{ id: "m1", kind: "dog-right" }],
        points: [pt("m1", "dog-right", "rabies", 1, 80, 216, 0), pt("m1", "dog-right", "dhpp", 1, 260, 222, 1)],
        photos: [], notes: `Rabies (1 year) SQ, right hindlimb distal. DHPP SQ, right forelimb distal. No reaction during a 15 minute wait. Rabies certificate and tag sent to ${dogs[0].pet!.owner}. Next DHPP and rabies due in 1 year.`,
      };
      done(dv, ["rabies", "dhpp"]);
      add(dv);
    }
    if (cats[0]) {
      add({
        id: "PR-5002", patientId: cats[0].id, providerId: vp.id, title: "Vaccines, cat (rabies, FVRCP and FeLV)", status: "planned", createdAt: daysAgo(0, 8),
        maps: [{ id: "m1", kind: "cat-right" }, { id: "m2", kind: "cat-left" }],
        points: [pt("m1", "cat-right", "rabies", 1, 120, 220, 0), pt("m1", "cat-right", "fvrcp", 1, 292, 225, 1), pt("m2", "cat-left", "felv", 1, 280, 220, 2)],
        photos: [], notes: "AAFP sites, as distal on the limb as possible: rabies right hind, FVRCP right fore, FeLV left hind. Record each site so any lump can be traced to its vaccine.",
      });
    }
    if (dogs[1]) {
      const cv: Procedure = {
        id: "PR-5003", patientId: dogs[1].id, providerId: d.providers[1]?.id ?? vp.id, title: "Antibiotic injection (Convenia)", status: "completed",
        createdAt: daysAgo(23, 9), startedAt: daysAgo(23, 14), completedAt: daysAgo(23, 14), completedBy: d.providers[1]?.name ?? vp.name,
        maps: [{ id: "m1", kind: "dog-left" }], points: [pt("m1", "dog-left", "convenia", 1.5, 130, 92, 0)],
        photos: [], notes: "Superficial pyoderma, ventral abdomen. Convenia 8 mg/kg SQ between the shoulder blades, covers 14 days. Recheck skin in 2 weeks.",
      };
      done(cv, ["convenia"]);
      add(cv);
    }
  }

  if (d.specialty === "surgery-center") {
    const a = adults[0], b = adults[1] ?? adults[0], c = adults[2] ?? adults[0];
    const retina = d.providers[0], plastics = d.providers.find((x) => /oculoplastic/i.test(x.role)) ?? d.providers[0];
    const ivt: Procedure = {
      id: "PR-6001", patientId: a.id, providerId: retina.id, title: "Intravitreal injection, aflibercept", code: "67028", status: "completed",
      createdAt: daysAgo(28, 9), startedAt: daysAgo(28, 10), completedAt: daysAgo(28, 10), completedBy: retina.name,
      maps: [{ id: "m1", kind: "eyes" }], points: [pt("m1", "eyes", "eylea", 0.05, 95, 162, 0)],
      photos: [], notes: "Right eye, wet AMD, injection 3 of the loading series. Topical anesthesia and povidone-iodine 5%, lid speculum. 30 gauge, inferotemporal, 4 mm from the limbus. Counting fingers and optic nerve perfused after. Next injection in 4 weeks.",
    };
    done(ivt, ["eylea"]);
    add(ivt);
    add({
      id: "PR-6002", patientId: b.id, providerId: retina.id, title: "Intravitreal injection, bevacizumab", code: "67028", status: "planned", createdAt: daysAgo(0, 8),
      maps: [{ id: "m1", kind: "eyes" }], points: sym("m1", "eyes", "avastin", [[95, 162, 0.05]]),
      photos: [], notes: "Both eyes, diabetic macular edema. Bevacizumab 1.25 mg in each eye, inferotemporal pars plana, separate prep and instruments for each eye.",
    });
    const chal: Procedure = {
      id: "PR-6003", patientId: c.id, providerId: plastics.id, title: "Chalazion, intralesional steroid", code: "11900", status: "completed",
      createdAt: daysAgo(40, 9), startedAt: daysAgo(40, 13), completedAt: daysAgo(40, 13), completedBy: plastics.name,
      maps: [{ id: "m1", kind: "eyes" }], points: [pt("m1", "eyes", "ken40", 0.1, 290, 128, 0)],
      photos: [], notes: "Left upper lid chalazion, 6 mm, present 2 months. Triamcinolone 4 mg (0.1 mL of 40 mg/mL) through the conjunctiva. Warm compresses. Recheck in 3 weeks; incision and curettage if it persists.",
    };
    done(chal, ["ken40"]);
    add(chal);
  }

  if (d.specialty === "functional-medicine") {
    const a = adults[0];
    const b12: Procedure = {
      id: "PR-3001", patientId: a.id, providerId: prov.id, title: "IM injection, B12", code: "96372", status: "completed",
      createdAt: daysAgo(7, 9), startedAt: daysAgo(7, 10), completedAt: daysAgo(7, 10), completedBy: prov.name,
      maps: [{ id: "m1", kind: "body-front" }], points: [pt("m1", "body-front", "b12", 1, 190, 135, 0)], photos: [], notes: "Left deltoid, 1000 mcg cyanocobalamin IM. Next dose in 1 week.",
    };
    done(b12, ["b12"]);
    add(b12);
  }
  return d;
}
