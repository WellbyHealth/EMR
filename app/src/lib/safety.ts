// Prescribing checks run before any prescription leaves the practice: allergy,
// drug-drug interaction, and duplicate therapy. A small demo rule set, not a
// clinical knowledge base.
import type { Patient } from "./types";

export interface RxCheck {
  /** An allergy conflict. Blocks sending. */
  allergy: string | null;
  /** Interactions with current meds. Each needs the prescriber to acknowledge it. */
  interactions: string[];
  /** The patient already takes a drug in this class; the new Rx replaces it. */
  duplicate: string | null;
}

const ALLERGY: { allergy: RegExp; drug: RegExp; why: string }[] = [
  { allergy: /penicillin/i, drug: /amox|clavamox|augmentin|penicillin|ampicillin/i, why: "penicillin-class antibiotic" },
  { allergy: /penicillin/i, drug: /cephalexin|cefpodoxime|cefazolin/i, why: "cephalosporin, possible cross-reaction with penicillin" },
  { allergy: /sulfa/i, drug: /sulfameth|bactrim|trimethoprim|sulfadiazine/i, why: "sulfonamide antibiotic" },
  { allergy: /codeine/i, drug: /codeine|hydrocodone|tramadol|oxycodone/i, why: "opioid related to codeine" },
  { allergy: /lidocaine/i, drug: /lidocaine|xylocaine/i, why: "amide local anesthetic" },
];

const INTERACT: { a: RegExp; b: RegExp; text: string }[] = [
  { a: /lisinopril|losartan/i, b: /spironolactone/i, text: "Raises potassium. Check a BMP within 1 to 2 weeks." },
  { a: /isotretinoin/i, b: /doxycycline|minocycline|tetracycline/i, text: "Risk of raised intracranial pressure. Stop the tetracycline first." },
  { a: /doxycycline|minocycline/i, b: /iron/i, text: "Iron blocks absorption. Take 2 hours apart." },
  { a: /levothyroxine|armour thyroid/i, b: /iron/i, text: "Iron reduces thyroid absorption. Take 4 hours apart." },
  { a: /carprofen|meloxicam/i, b: /prednis|dexameth/i, text: "NSAID with a steroid raises GI ulcer risk. Avoid together." },
  { a: /sertraline|fluoxetine/i, b: /tramadol|sumatriptan/i, text: "Serotonin syndrome risk." },
  { a: /semaglutide|tirzepatide/i, b: /insulin|glipizide/i, text: "Higher hypoglycemia risk. Consider lowering the other dose." },
  { a: /low dose naltrexone|naltrexone/i, b: /codeine|hydrocodone|tramadol|oxycodone/i, text: "Naltrexone blocks opioids and can trigger withdrawal." },
  { a: /metformin/i, b: /contrast/i, text: "Hold metformin around iodinated contrast." },
];

const CLASS: { re: RegExp; cls: string }[] = [
  { re: /metformin/i, cls: "metformin" },
  { re: /lisinopril|losartan/i, cls: "ACE inhibitor or ARB" },
  { re: /atorvastatin|rosuvastatin/i, cls: "statin" },
  { re: /levothyroxine|armour thyroid/i, cls: "thyroid hormone" },
  { re: /tretinoin/i, cls: "topical retinoid" },
  { re: /doxycycline|minocycline/i, cls: "tetracycline" },
  { re: /apoquel/i, cls: "oclacitinib" },
  { re: /carprofen|meloxicam/i, cls: "NSAID" },
  { re: /semaglutide|tirzepatide/i, cls: "GLP-1 agonist" },
  { re: /clobetasol|triamcinolone/i, cls: "topical steroid" },
];

export function checkRx(drug: string, p: Pick<Patient, "allergies" | "meds">): RxCheck {
  const al = ALLERGY.find((x) => x.drug.test(drug) && p.allergies.some((a) => x.allergy.test(a)));
  const meds = p.meds.filter((m) => m !== "None");
  const interactions = INTERACT.flatMap((x) => {
    const hit = (x.a.test(drug) && meds.find((m) => x.b.test(m))) || (x.b.test(drug) && meds.find((m) => x.a.test(m)));
    return hit ? [`With ${hit}: ${x.text}`] : [];
  });
  const cls = CLASS.find((c) => c.re.test(drug));
  const dupe = cls ? meds.find((m) => cls.re.test(m)) : undefined;
  return {
    allergy: al ? `${drug} is a ${al.why}. Allergy on file: ${p.allergies.join(", ")}.` : null,
    interactions,
    duplicate: dupe ? `Already taking ${dupe} (${cls!.cls}). This prescription replaces it.` : null,
  };
}
