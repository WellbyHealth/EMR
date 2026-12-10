/**
 * Third-party brand icons, from Brandfetch (brand/marks/brandfetch/<slug>/). Each is the brand's own square icon as
 * Brandfetch publishes it, resized only (never recolored or redrawn), served from /brands/. Names that match nothing
 * here (fictional hospitals, landlords, "In-house pharmacy") stay as plain text.
 *
 * Wordmark-only icons (Costco, Covetrus and the like) carry a zoom that trims white padding, never the mark.
 * Order matters: the first match wins, so put the more specific names first.
 */
const B: [RegExp, string, string, number?][] = [
  // Pharmacies
  [/amazon pharmacy|amazon business|\bamazon\b/i, "amazon.jpg", "Amazon"],
  [/\bcostco\b/i, "costco.jpg", "Costco", 1.3],
  [/\bwalgreens\b/i, "walgreens.png", "Walgreens"],
  [/\bcvs\b/i, "cvs.png", "CVS Pharmacy"],
  [/\bchewy\b/i, "chewy.jpg", "Chewy"],
  [/\bvetsource\b/i, "vetsource.jpg", "Vetsource", 1.15],
  [/\bempower pharmacy\b/i, "empower.png", "Empower Pharmacy"],
  [/\bolympia (pharmacy|pharmaceuticals)\b/i, "olympia.jpg", "Olympia Pharmacy"],
  // Labs and diagnostics
  [/\bquest( diagnostics)?\b/i, "quest.png", "Quest Diagnostics"],
  [/\blabcorp\b/i, "labcorp.jpg", "Labcorp"],
  [/\bidexx\b|^cornerstone$/i, "idexx.jpg", "IDEXX"],
  // Animal health
  [/\bcovetrus\b|^avimark$/i, "covetrus.jpg", "Covetrus", 1.25],
  [/\bzoetis\b/i, "zoetis.jpg", "Zoetis"],
  [/\bmedvet\b/i, "medvet.jpg", "MedVet"],
  // Medical supply and pharma
  [/\bhenry schein\b/i, "henryschein.jpg", "Henry Schein"],
  [/\bmckesson\b/i, "mckesson.jpg", "McKesson"],
  [/\bmedline\b/i, "medline.png", "Medline"],
  [/\bcardinal health\b/i, "cardinal.jpg", "Cardinal Health"],
  [/\balcon\b/i, "alcon.jpg", "Alcon", 1.15],
  [/\bjohnson & johnson\b|\bj&j\b/i, "jnj.png", "Johnson & Johnson Vision"],
  [/\bgalderma\b/i, "galderma.jpg", "Galderma"],
  [/\bhydrafacial\b/i, "hydrafacial.jpg", "Hydrafacial"],
  [/\bsteris\b/i, "steris.jpg", "STERIS"],
  [/\bstericycle\b/i, "stericycle.jpg", "Stericycle"],
  [/\bairgas\b/i, "airgas.jpg", "Airgas", 1.15],
  // Card spend merchants
  [/\bgoogle\b/i, "google.jpg", "Google"],
  [/\bmeta( ads)?\b/i, "meta.png", "Meta"],
  [/\bzoom\b/i, "zoom.jpg", "Zoom"],
  [/\bstaples\b/i, "staples.png", "Staples"],
  [/\buber\b/i, "uber.jpg", "Uber"],
  [/\bshell\b/i, "shell.jpg", "Shell"],
  [/\bcanva\b/i, "canva.jpg", "Canva"],
  [/\bdelta air\b/i, "delta.jpg", "Delta Air Lines"],
  [/\bdoximity\b/i, "doximity.jpg", "Doximity"],
  [/\bchase\b/i, "chase.jpg", "Chase"],
  // Systems a practice switches from (onboarding)
  [/\bathenahealth\b/i, "athena.jpg", "athenahealth", 1.5],
  [/\btebra\b|\bkareo\b/i, "tebra.jpg", "Tebra"],
  [/\beclinicalworks\b/i, "eclinicalworks.jpg", "eClinicalWorks"],
  [/\bdrchrono\b/i, "drchrono.png", "DrChrono"],
  [/\belation\b/i, "elation.jpg", "Elation Health"],
  [/\bmodmed\b/i, "modmed.jpg", "ModMed"],
  [/^boulevard$/i, "boulevard.jpg", "Boulevard"],
  [/\bzenoti\b/i, "zenoti.jpg", "Zenoti"],
  [/\bmindbody\b/i, "mindbody.jpg", "Mindbody"],
  [/^jane$/i, "jane.jpg", "Jane"],
  [/\bpractice better\b/i, "practicebetter.jpg", "Practice Better"],
  [/\bvagaro\b/i, "vagaro.png", "Vagaro"],
  [/\bezyvet\b/i, "ezyvet.png", "ezyVet"],
  [/^shepherd$/i, "shepherd.jpg", "Shepherd"],
  [/\bdigitail\b/i, "digitail.jpg", "Digitail"],
  [/\bvetspire\b/i, "vetspire.jpg", "Vetspire"],
];

/** zoom: brands whose Brandfetch icon is a wordmark on a wide white field are shown a little larger inside the square, trimming only white padding. */
export type BrandIconInfo = { src: string; alt: string; zoom: number };

export function brandIcon(name: string | undefined | null): BrandIconInfo | null {
  if (!name) return null;
  const n = name.trim();
  const hit = B.find(([re]) => re.test(n));
  return hit ? { src: `/brands/${hit[1]}`, alt: hit[2], zoom: hit[3] ?? 1 } : null;
}
