// Supervised documentation: a resident or student writes the note, the supervising clinician
// adds an attestation at the top and cosigns. Nothing is final or billed until the cosign.
import type { Trainee, VisitNote } from "./types";

export const traineeLine = (t: Trainee) => `${t.name.replace(/^Dr\.?\s+/, "")}, ${t.level}`;
export const isStudent = (t: Trainee | string) => /student|MS\d/i.test(typeof t === "string" ? t : t.level);

/** Attestation starters. The attending edits them; the attestation goes at the top of the note. */
export function attestations(trainee: string): { key: string; label: string; text: string }[] {
  const who = isStudent(trainee) ? "student" : "resident";
  return [
    isStudent(trainee)
      ? { key: "verify", label: "Verified student note", text: "I saw and examined the patient and personally performed the key portions of the exam and the medical decision making. I verified the student's documentation of the history, exam and plan, and agree with it as written." }
      : { key: "saw", label: "Saw the patient", text: "I saw and evaluated the patient, discussed the case with the resident, and agree with the findings and plan as documented in the resident's note." },
    { key: "changes", label: "Agree, with changes", text: `I saw and evaluated the patient with the ${who}. I agree with the findings and plan, with these changes: ` },
    { key: "present", label: "Present for the key portion", text: `I was present for the key and critical portions of the visit with the ${who}, and agree with the findings and plan as documented.` },
  ];
}

export const awaitingCosign = (n: VisitNote) => n.cosign?.status === "pending";
