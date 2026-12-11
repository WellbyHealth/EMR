// Procedure charting: injection and treatment points placed on an anatomy map (or the patient's own photo), the
// product and dose at each point, before and after photos, and completion that takes the product out of inventory.
// Used for neurotoxin and filler in aesthetics, intralesional steroid in dermatology, joint, bursa, facet and trigger
// point injections in spine, ortho and primary care, and IM injections in functional medicine.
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
const GLUT = P("glut", "Glutathione 200 mg/mL", "Glutathione 200 mg/mL", "Injectables", "mL", 0.5, 1, 1, "mL", 5, 20, "Empower Pharmacy", "#2F8F6B");

export const PROC_PRODUCTS: Partial<Record<SpecialtyId, ProcProduct[]>> = {
  "med-spa": [BOTOX, DYSPORT, JUVEDERM, LYFT],
  dermatology: [BOTOX, KEN10, LIDO_EPI],
  "spine-ortho": [KEN40, LIDO, BUPI, HA],
  "primary-care": [KEN40, LIDO],
  "functional-medicine": [B12, GLUT],
};

export const procProducts = (s: SpecialtyId) => PROC_PRODUCTS[s] ?? [];
export const hasProcedures = (s: SpecialtyId) => procProducts(s).length > 0;

// ---------- maps and anatomic regions

export const MAP_LABEL: Record<ProcMapKind, string> = { face: "Face, front", "body-front": "Body, front", "body-back": "Body, back", photo: "Patient photo" };
/** Diagram size in its own units. Points are stored as a fraction of width and height, so they survive any render size. */
export const MAP_SIZE: Record<ProcMapKind, [number, number]> = { face: [320, 400], "body-front": [240, 520], "body-back": [240, 520], photo: [300, 400] };

type Region = [name: string, x: number, y: number, bilateral?: boolean];
// Region centers in diagram units. Bilateral regions get "Right" or "Left" from the side of the patient they are on
// (on a front view the patient's right is on the viewer's left; on a back view it's on the viewer's right).
const FACE: Region[] = [
  ["Frontalis, upper row, midline", 160, 84], ["Frontalis, lower row, midline", 160, 112], ["Frontalis, upper row, lateral", 104, 92, true], ["Frontalis, lower row, lateral", 100, 120, true],
  ["Frontalis, upper row, medial", 132, 84, true], ["Frontalis, lower row, medial", 130, 112, true],
  ["Procerus", 160, 158], ["Corrugator, medial", 146, 140, true], ["Corrugator, lateral", 124, 134, true],
  ["Temple", 76, 134, true], ["Orbicularis oculi, lateral (crow's feet)", 86, 176, true], ["Lower eyelid, tear trough", 122, 192, true],
  ["Nasalis (bunny lines)", 148, 186, true], ["Nasal tip", 160, 226], ["Cheek, zygomatic arch", 88, 204, true], ["Midface, malar", 108, 220, true],
  ["Nasolabial fold", 132, 248, true], ["Upper lip, vermilion", 148, 264, true], ["Upper lip, philtrum", 160, 252], ["Lower lip, vermilion", 148, 278, true],
  ["Oral commissure", 124, 272, true], ["Marionette line", 124, 292, true], ["Depressor anguli oris", 118, 304, true], ["Mentalis", 160, 314], ["Chin, pogonion", 160, 334],
  ["Masseter", 82, 268, true], ["Jawline, prejowl", 104, 316, true], ["Jawline, angle", 78, 300, true], ["Platysmal band", 126, 362, true],
];
const BODY_FRONT: Region[] = [
  ["Forehead", 120, 30], ["Face", 120, 50], ["Anterior neck", 120, 76], ["Shoulder, glenohumeral (anterior)", 78, 104, true], ["Shoulder, subacromial", 70, 94, true],
  ["Deltoid", 64, 124, true], ["Pectoral", 96, 128, true], ["Sternum", 120, 128], ["Biceps", 58, 160, true], ["Elbow, medial epicondyle", 60, 196, true],
  ["Forearm, volar", 52, 228, true], ["Wrist, carpal tunnel", 44, 262, true], ["Thumb, CMC joint", 34, 282, true], ["Hand", 42, 292, true],
  ["Abdomen, upper", 120, 176], ["Abdomen, periumbilical", 120, 212], ["Abdomen, lateral", 90, 214, true], ["Hip, anterior", 84, 270, true], ["Groin", 104, 292, true],
  ["Thigh, anterior", 94, 344, true], ["Thigh, lateral (vastus lateralis)", 78, 340, true], ["Knee, suprapatellar", 92, 384, true], ["Knee, anterolateral", 82, 402, true], ["Knee, anteromedial", 102, 402, true],
  ["Shin", 90, 450, true], ["Ankle, anterior", 90, 490, true], ["Foot, dorsum", 88, 506, true],
];
const BODY_BACK: Region[] = [
  ["Occiput", 120, 40], ["Cervical spine, C5-C6 facet", 112, 76, true], ["Trapezius, upper", 92, 92, true], ["Shoulder, posterior", 72, 104, true], ["Levator scapulae", 104, 98, true],
  ["Rhomboid", 104, 132, true], ["Infraspinatus", 84, 136, true], ["Thoracic spine", 120, 150], ["Triceps", 60, 160, true], ["Elbow, lateral epicondyle", 58, 196, true],
  ["Latissimus", 86, 180, true], ["Lumbar facet, L3-L4", 112, 214, true], ["Lumbar facet, L4-L5", 112, 230, true], ["Lumbar facet, L5-S1", 112, 246, true], ["Quadratus lumborum", 94, 228, true],
  ["Sacroiliac joint", 108, 266, true], ["Gluteus medius", 86, 270, true], ["Greater trochanter bursa", 72, 290, true], ["Gluteus maximus", 96, 290, true],
  ["Hamstring", 94, 350, true], ["Knee, popliteal", 92, 398, true], ["Calf, gastrocnemius", 90, 440, true], ["Achilles tendon", 90, 486, true], ["Heel, plantar fascia origin", 88, 508, true],
];
const REGIONS: Record<ProcMapKind, Region[]> = { face: FACE, "body-front": BODY_FRONT, "body-back": BODY_BACK, photo: [] };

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
};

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
        ...sym("m1", "face", "botox", [[100, 120, 4], [130, 112, 4], [104, 92, 4], [132, 84, 4]]),
        pt("m1", "face", "botox", 4, 160, 158, 20),
        ...sym("m1", "face", "botox", [[146, 140, 4], [124, 134, 4]]).map((x) => ({ ...x, id: x.id.replace("m1-", "m1-g"), pair: x.pair?.replace("m1-", "m1-g") })),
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
          ...sym("m1", "face", "juvederm", [[148, 264, 0.15], [148, 278, 0.2]]),
          pt("m1", "face", "juvederm", 0.1, 160, 252, 10),
          ...sym("m1", "face", "lyft", [[108, 220, 0.4], [88, 204, 0.3]]).map((x) => ({ ...x, id: x.id.replace("m1-", "m1-c"), pair: x.pair?.replace("m1-", "m1-c") })),
        ],
        photos: [], notes: "Plan: 1 syringe Juvederm Ultra XC for lips, 1 syringe Restylane Lyft for midface volume. Reviewed vascular occlusion risk and hyaluronidase on hand.",
      });
      const mass: Procedure = {
        id: "PR-1003", patientId: who2.id, providerId: d.providers[1]?.id ?? prov.id, title: "Masseter reduction", status: "completed",
        createdAt: daysAgo(40, 9), startedAt: daysAgo(40, 14), completedAt: daysAgo(40, 15), completedBy: d.providers[1]?.name ?? prov.name,
        maps: [{ id: "m1", kind: "face" }], points: sym("m1", "face", "dysport", [[82, 262, 25], [78, 280, 25], [92, 286, 25]]), photos: [], notes: "Three points per side in the lower masseter, 75 U Dysport per side. Patient clenched to confirm the muscle border.",
      };
      done(mass, ["dysport"]);
      add(mass);
    } else {
      const who2 = adults[2] ?? who;
      const kel: Procedure = {
        id: "PR-1004", patientId: who2.id, providerId: prov.id, title: "Intralesional steroid injection, keloids", code: "11900", status: "completed",
        createdAt: daysAgo(9, 9), startedAt: daysAgo(9, 13), completedAt: daysAgo(9, 13), completedBy: prov.name,
        maps: [{ id: "m1", kind: "body-front" }], points: [pt("m1", "body-front", "ken10", 0.3, 120, 128, 0), pt("m1", "body-front", "ken10", 0.2, 96, 128, 1)], photos: [],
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
      points: [{ ...pt("m1", "body-front", "ken40", 1, 158, 402, 0) }, { ...pt("m1", "body-front", "lido", 4, 158, 402, 1), x: +(161 / 240).toFixed(3), y: +(407 / 520).toFixed(3) }],
      photos: [], notes: "Right knee, anterolateral approach, sterile prep with chlorhexidine. Aspirated 8 mL clear yellow fluid, then injected 40 mg triamcinolone with 4 mL 1% lidocaine. Tolerated well. Ice, limit activity 48 hours.",
    };
    done(knee, ["ken40", "lido"]);
    add(knee);
    if (d.specialty === "spine-ortho") {
      add({
        id: "PR-2002", patientId: b.id, providerId: prov.id, title: "Lumbar facet injections", code: "64493", status: "planned", createdAt: daysAgo(0, 8),
        maps: [{ id: "m1", kind: "body-back" }],
        points: [...sym("m1", "body-back", "ken40", [[113, 228, 0.5], [113, 246, 0.5]]), ...sym("m1", "body-back", "bupi", [[102, 234, 1], [102, 252, 1]]).map((x) => ({ ...x, id: x.id.replace("m1-", "m1-b"), pair: x.pair?.replace("m1-", "m1-b") }))],
        photos: [], notes: "Bilateral L4-L5 and L5-S1 facet joints under fluoroscopy. Plan 20 mg triamcinolone and 1 mL 0.25% bupivacaine per level per side.",
      });
      const shoulder: Procedure = {
        id: "PR-2003", patientId: c.id, providerId: d.providers[1]?.id ?? prov.id, title: "Shoulder injection, subacromial", code: "20610", status: "completed",
        createdAt: daysAgo(48, 9), startedAt: daysAgo(48, 15), completedAt: daysAgo(48, 15), completedBy: d.providers[1]?.name ?? prov.name,
        maps: [{ id: "m1", kind: "body-front" }], points: [pt("m1", "body-front", "ken40", 1, 70, 94, 0), { ...pt("m1", "body-front", "lido", 3, 70, 94, 1), x: +(74 / 240).toFixed(3), y: +(99 / 520).toFixed(3) }],
        photos: [], notes: "Right shoulder, posterior approach to the subacromial space. 40 mg triamcinolone with 3 mL 1% lidocaine. Impingement signs improved after injection.",
      };
      done(shoulder, ["ken40", "lido"]);
      add(shoulder);
    } else {
      add({
        id: "PR-2004", patientId: b.id, providerId: prov.id, title: "Trigger point injections", code: "20552", status: "planned", createdAt: daysAgo(0, 8),
        maps: [{ id: "m1", kind: "body-back" }], points: sym("m1", "body-back", "lido", [[92, 92, 1], [104, 98, 1]]), photos: [],
        notes: "Upper trapezius and levator scapulae trigger points, both sides. 1 mL 1% lidocaine each.",
      });
    }
  }

  if (d.specialty === "functional-medicine") {
    const a = adults[0];
    const b12: Procedure = {
      id: "PR-3001", patientId: a.id, providerId: prov.id, title: "IM injection, B12", code: "96372", status: "completed",
      createdAt: daysAgo(7, 9), startedAt: daysAgo(7, 10), completedAt: daysAgo(7, 10), completedBy: prov.name,
      maps: [{ id: "m1", kind: "body-front" }], points: [pt("m1", "body-front", "b12", 1, 176, 124, 0)], photos: [], notes: "Left deltoid, 1000 mcg cyanocobalamin IM. Next dose in 1 week.",
    };
    done(b12, ["b12"]);
    add(b12);
  }
  return d;
}
