"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { recordPayment } from "@/lib/ledger";
import { shortLink } from "@/lib/links";
import { SPECIALTIES } from "@/lib/specialties";
import { date, money, signatureLine, signatureName, time, uid } from "@/lib/format";
import { callAi } from "@/lib/ai-client";
import { checkRx } from "@/lib/safety";
import { charges as deriveCharges, observations, risks as deriveRisks } from "@/lib/visitInsights";
import type { ScribeResult } from "@/lib/ai-types";
import type { Claim, LabOrder, PracticeData, VisitNote } from "@/lib/types";
import { attestations, awaitingCosign, traineeLine } from "@/lib/cosign";
import { EmptyState, LiveTag, StatusPill } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { HlText, TH, TIco } from "@/components/Tone";
import { Wave } from "@/components/Wave";
import { reducedMotion, useStagger } from "@/lib/motion";
import { RoomingDrawer } from "@/components/RoomingDrawer";
import { PatientIdentity } from "@/components/PatientIdentity";
import { CodeStatusFact, MedRecDrawer } from "@/components/ChartData";
import { Sparkline, trendTo } from "@/components/charts";
import type { Obs } from "@/lib/visitInsights";
import { chartFor, ensureChart, loadedWords, neutralize, recAge } from "@/lib/chart";
import type { ProblemStatus } from "@/lib/chart";
import { ReviewDrawer } from "@/components/ReviewDrawer";
import { PayerMark } from "@/components/PayerMark";
import { optionsFor, scrubDx } from "@/lib/specificity";
import CodeCheckPanel from "@/components/CodeCheckPanel";
import { isProcedure } from "@/lib/live-anna";
import { BrandIcon, BrandName } from "@/components/BrandIcon";
import { useLiveTranscript } from "@/lib/use-live-transcript";

type Phase = "ready" | "listening" | "paused" | "drafting" | "review" | "signed";
type Tab = "summary" | "confirm" | "orders" | "results" | "billing";
type Template = "soap" | "apso" | "physical" | "phone" | "procedure" | "telehealth" | "birp" | "dap" | "sbar";
const TEMPLATES: [Template, string][] = [["soap", "SOAP visit"], ["apso", "APSO: assessment and plan first"], ["physical", "Annual physical"], ["phone", "Phone call"], ["procedure", "Procedure note"], ["telehealth", "Telehealth visit"], ["birp", "BIRP: therapy session"], ["dap", "DAP: therapy or counseling"], ["sbar", "SBAR: handoff or transfer"]];
/** The format name saved on the note and shown on the chart. */
const FORMAT: Record<Template, string> = { soap: "SOAP", apso: "APSO", physical: "Annual physical", phone: "Phone", procedure: "Procedure", telehealth: "Telehealth", birp: "BIRP", dap: "DAP", sbar: "SBAR" };
const fromFormat = (f?: string): Template => (Object.entries(FORMAT).find(([, v]) => v === f)?.[0] as Template) ?? "soap";

/** Orders given during the visit (vaccines, injections) go in the note; everything else goes out to a lab. */
/** A medicine, supplement or cream in the note's orders: the patient takes it home, so it never goes to the lab. */
const takeHome = (o: string) => !/vaccine|injection|units|administered/i.test(o) && /\b(mg|mcg|IU)\b|bisglycinate|moisturizer|\botic\b/i.test(o);
const inVisit = (o: string) => /vaccine|injection|units|administered|cytology|given today/i.test(o);
const VITAL_SHORT: Record<string, string> = { "Blood pressure": "BP", "Heart rate": "HR", Temperature: "Temp" };

/** Reshape the drafted note to the chosen template. The clinical content stays; headings and extra sections change. */
function applyTemplate(n: ScribeResult, t: Template): ScribeResult {
  const sec = (re: RegExp) => n.sections.find((s) => re.test(s.title))?.body ?? "";
  const S = sec(/subjective|history|goals/i), O = sec(/objective|exam/i), A = sec(/assess/i), P = sec(/plan|treatment/i);
  switch (t) {
    case "physical": return { ...n, sections: [...n.sections, { title: "Preventive care", body: "Age-appropriate screenings and vaccines reviewed. Due items ordered or scheduled." }] };
    case "phone": return { ...n, sections: [{ title: "Reason for call", body: S }, { title: "Discussion", body: [O, A].filter(Boolean).join(" ") }, { title: "Plan", body: P }] };
    case "procedure": return { ...n, sections: [{ title: "Indication", body: A || S }, { title: "Consent", body: "Risks, benefits and alternatives discussed. Written consent signed." }, { title: "Procedure", body: O }, { title: "Post-procedure plan", body: P }] };
    case "telehealth": return { ...n, sections: [{ title: "Telehealth", body: "Video visit. Patient at home, identity confirmed, consented to telehealth." }, ...n.sections] };
    // Assessment and plan on top, for the colleague who opens the note between patients.
    case "apso": return { ...n, sections: [{ title: "Assessment", body: A }, { title: "Plan", body: P }, { title: "Subjective", body: S }, { title: "Objective", body: O }] };
    // Behavioral health: what the patient showed, what the clinician did, how they responded, what's next.
    case "birp": return { ...n, sections: [{ title: "Behavior", body: [S, O].filter(Boolean).join(" ") }, { title: "Intervention", body: "Supportive therapy and psychoeducation. Reviewed coping skills and goals from the last session." }, { title: "Response", body: "Engaged throughout. Able to name one skill to practice before the next session." }, { title: "Plan", body: P }] };
    case "dap": return { ...n, sections: [{ title: "Data", body: [S, O].filter(Boolean).join(" ") }, { title: "Assessment", body: A }, { title: "Plan", body: P }] };
    // Handoff: what's happening, the background, what I think, what I need from you.
    case "sbar": return { ...n, sections: [{ title: "Situation", body: S }, { title: "Background", body: O }, { title: "Assessment", body: A }, { title: "Recommendation", body: P }] };
    default: return n;
  }
}

export default function Visit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, specialty, update, toast } = useStore();
  const router = useRouter();
  const cfg = SPECIALTIES[specialty];
  const appt = data.appointments.find((a) => a.id === id);
  const p = data.patients.find((x) => x.id === appt?.patientId);
  const saved = p?.notes.find((n) => n.apptId === id);
  const [phase, setPhase] = useState<Phase>(saved?.signed || (saved && awaitingCosign(saved)) ? "signed" : saved ? "review" : "ready");
  const [tab, setTab] = useState<Tab>("summary");
  const [lines, setLines] = useState<string[]>([]);
  const [custom, setCustom] = useState(false);
  // Real audio: "ambient" listens to the visit, "dictation" takes the clinician's dictated note. Null plays the sample.
  const [rec, setRec] = useState<null | "ambient" | "dictation">(null);
  const [draft, setDraft] = useState("");
  const [base, setBase] = useState<ScribeResult | null>(saved ? { sections: saved.sections, codes: saved.codes, orders: [], followUp: "", patientSummary: "" } : null);
  const [note, setNote] = useState<ScribeResult | null>(base);
  const [draftedAt, setDraftedAt] = useState<number | null>(null);
  const [tpl, setTpl] = useState<Template>(fromFormat(saved?.format));
  const [priv, setPriv] = useState(!!saved?.private);
  const [medRec, setMedRec] = useState(false);
  const [edited, setEdited] = useState(false);
  const [live, setLive] = useState<boolean | null>(null);
  const [rxPick, setRxPick] = useState<number | null>(null);
  const [labPick, setLabPick] = useState<string[]>([]);
  const [prodPick, setProdPick] = useState<string[]>([]);
  const [obsOk, setObsOk] = useState<Record<string, boolean>>({});
  const [riskOk, setRiskOk] = useState<Record<string, boolean>>({});
  const [chargeOff, setChargeOff] = useState<string[]>([]);
  const [follow, setFollow] = useState<boolean | null>(null);
  const [applied, setApplied] = useState(false);
  const [ack, setAck] = useState(false);
  const [attest, setAttest] = useState(false);
  // Supervised documentation: who is writing this note (the provider, or one of their trainees).
  const [author, setAuthor] = useState("");
  const [attestText, setAttestText] = useState("");
  const [attestKey, setAttestKey] = useState("");
  // Handoff: each problem's status, confirmed before an SBAR note can be signed.
  const [probPick, setProbPick] = useState<Record<string, ProblemStatus>>({});
  const [rooming, setRooming] = useState(false);
  const [review, setReview] = useState<LabOrder | null>(null);
  const [hq, setHq] = useState("");
  const [openHist, setOpenHist] = useState<string | null>(null);
  const [secs, setSecs] = useState(0);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (phase !== "listening") return;
    const t = window.setInterval(() => setSecs((s) => s + 1), 1000);
    let i = lines.length;
    timer.current = window.setInterval(() => {
      if (i >= cfg.transcript.length) { window.clearInterval(timer.current!); setPhase("paused"); return; }
      const line = cfg.transcript[i++].replaceAll("Biscuit", p ? p.name.split(" ")[0] : "Biscuit");
      setLines((l) => [...l, line]);
    }, 1100);
    return () => { window.clearInterval(t); if (timer.current) window.clearInterval(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Words the speech model should expect: this practice's drugs, procedures, clinicians and anatomy.
  const keyterms = useMemo(() => Array.from(new Set([
    ...cfg.meds.map((m) => m.split(" ")[0]), ...cfg.visitTypes.map((v) => v.name), ...cfg.providers.map((x) => x.name.split(" ").pop() ?? ""),
    ...(cfg.kind === "insurance" ? ["radiculopathy", "spondylolisthesis", "stenosis", "meniscus", "arthroscopy", "rotator cuff", "laminectomy", "foraminotomy", "epidural", "osteoarthritis", "Eliquis", "L4-5", "L5-S1", "C5-6", "McMurray", "Lachman", "straight leg raise"] : []),
  ].filter((k) => k && k.length <= 20))), [cfg]);
  const mic = useLiveTranscript(keyterms);
  const transcript = useMemo(() => (rec ? mic.lines : custom ? draft.split("\n").map((s) => s.trim()).filter(Boolean) : lines), [rec, mic.lines, custom, draft, lines]);
  const obs = useMemo(() => (note && base && !saved ? observations(note, transcript) : []), [note, base, saved, transcript]);
  const noteText = note ? [...note.sections.map((x) => x.body), ...transcript].join(" \n ") : "";
  const risk = useMemo(() => (note && base && !saved && p ? deriveRisks(specialty, note, transcript, p.meds) : []), [note, base, saved, transcript, specialty, p]);

  const cardsDone = useStagger(draftedAt, 4);
  if (!appt || !p) return <div className="page"><EmptyState art="calendar" title="We couldn't find that visit" hint="It may have been cancelled, or the sample data was reset." action={<Link className="btn sm" href="/">Back to Today</Link>} /></div>;
  const prov = data.providers.find((x) => x.id === appt.providerId)!;
  const vt = data.visitTypes.find((v) => v.name === appt.type) ?? data.visitTypes[0];
  const meds = p.meds.filter((m) => m !== "None");
  const labs = (data.labs ?? []).filter((l) => l.patientId === p.id);
  const reason = appt.rooming?.chiefComplaint || appt.intake?.reason || "";
  const signedNote = p.notes.find((n) => n.apptId === appt.id && n.signed);
  const locked = phase === "signed";
  const pendingCosign = !!saved && awaitingCosign(saved);
  const trainees = (cfg.trainees ?? []).filter((t) => t.supervisorId === prov.id);
  const writer = trainees.find((t) => t.id === author);
  const writerName = writer ? traineeLine(writer) : prov.name;
  const isHandoff = tpl === "sbar";
  const handoffProblems = isHandoff && cfg.kind !== "vet" ? chartFor(p, specialty).problems.filter((x) => x.status !== "resolved").map((x) => ({ ...x, label: p.problems.find((y) => y.code === x.code)?.label ?? x.code })) : [];
  const handoffLeft = handoffProblems.filter((x) => !probPick[x.code]).length;
  const isVet = cfg.kind === "vet";
  const end = new Date(new Date(appt.start).getTime() + appt.minutes * 60000).toISOString();

  // Prescribing safety for each option, shown before the provider picks.
  const allergyDetail = chartFor(p, specialty).allergies;
  const rxChecks = cfg.rx.map((r) => {
    const c = checkRx(r.drug, p);
    const a = c.allergy ? allergyDetail.find((x) => c.allergy!.includes(x.substance)) : undefined;
    return a ? { ...c, allergy: `${c.allergy} Recorded reaction: ${a.reaction.toLowerCase()}, ${a.severity}.` } : c;
  });
  const rx = rxPick !== null ? cfg.rx[rxPick] : null;
  const chk = rxPick !== null ? rxChecks[rxPick] : null;
  const isDx = (c: string) => /^[A-Z]\d/.test(c);
  const dx = note?.codes.filter(isDx) ?? [];
  // Unspecified diagnoses (no side, type or stage) are the most common avoidable denial. Catch them before signing.
  const dxIssues = data.kind === "insurance" && note ? scrubDx(dx, noteText) : [];
  const chargeList = note ? deriveCharges(data.kind, note, transcript, vt.codes) : [];
  const keptCharges = chargeList.filter((c) => !chargeOff.includes(c.key));
  // Orthopedic and spine: check the claim against CMS 2027 files (ICD-10-CM, unit limits, fee schedule) before signing.
  const orthoCheck = data.kind === "insurance" && (specialty === "spine-ortho" || specialty === "surgery-center") && !!note;
  const claimCodes = note ? (note.codes.some((c) => /^\d{5}/.test(c)) ? note.codes : [...note.codes, ...vt.codes.filter((c) => /^\d{5}/.test(c))]) : [];
  const priorSurgery = (() => {
    if (!orthoCheck) return undefined;
    const prior = data.appointments.filter((a) => a.patientId === appt.patientId && a.id !== appt.id && a.start < appt.start && isProcedure(a, data)).sort((a, b) => b.start.localeCompare(a.start))[0];
    const code = prior && data.visitTypes.find((v) => v.name === prior.type)?.codes.find((c) => /^\d{5}$/.test(c));
    return prior && code ? { code, date: prior.start.slice(0, 10) } : undefined;
  })();
  const riskOrders = risk.filter((r) => riskOk[r.key]).flatMap((r) => r.suggest);
  const allOrders = Array.from(new Set([...labPick, ...riskOrders]));
  const emptySec = note?.sections.filter((s) => !s.body.trim()).map((s) => s.title) ?? [];
  const hasPlan = !!note?.sections.some((s) => /plan|treatment|discussion|recommendation/i.test(s.title) && s.body.trim());
  const undecided = obs.filter((o) => obsOk[o.key] === undefined).length + risk.filter((r) => riskOk[r.key] === undefined).length + (note?.followUp && follow === null && !saved ? 1 : 0) + (note && !saved && !applied ? 1 : 0);
  const consentNeeded = cfg.id === "med-spa" || tpl === "procedure";
  const consentOk = !!appt.intake?.consent;
  const recDays = isVet ? 0 : recAge(chartFor(p, specialty).medRec);
  const recOk = recDays !== null && recDays <= 90;
  const loaded = note && !locked && !priv ? loadedWords(note.sections.map((x) => x.body).join("\n")) : [];

  const checks = [
    { ok: !!appt.rooming || tpl === "telehealth" || tpl === "phone", soft: true, text: appt.rooming ? "Vitals taken at rooming" : "No vitals from rooming. Fine for telehealth or a call." },
    { ok: !undecided, text: undecided ? `${undecided} scribe suggestion${undecided === 1 ? "" : "s"} to accept or dismiss` : "Scribe suggestions reviewed" },
    { ok: !emptySec.length, text: emptySec.length ? `Empty section: ${emptySec.join(", ")}` : "Every note section is filled in" },
    { ok: hasPlan, text: "Plan is written" },
    { ok: data.kind === "insurance" ? dx.length > 0 : (note?.codes.length ?? 0) > 0, text: data.kind === "insurance" ? "At least one diagnosis (ICD-10) supports the claim" : "At least one finding or service recorded" },
    ...(data.kind === "insurance" && dx.length ? [{ ok: !dxIssues.length, text: dxIssues.length ? `${dxIssues.length} diagnosis${dxIssues.length === 1 ? " is" : "es are"} unspecified and would deny` : "Diagnoses coded to the most specific level" }] : []),
    { ok: !chk?.allergy, text: chk?.allergy ? "Allergy conflict: pick another drug or no prescription" : "Prescription clears the allergy check" },
    { ok: !chk?.interactions.length || ack, text: chk?.interactions.length ? "Interaction reviewed" : "No drug interactions" },
    { ok: !consentNeeded || consentOk, soft: true, text: !consentNeeded ? "No consent form needed" : consentOk ? "Consent signed in the patient app" : "Consent not on file yet" },
    { ok: recOk || !!appt.rooming?.medsReviewed, soft: true, text: recOk ? "Medications reconciled" : appt.rooming?.medsReviewed ? "Medications reviewed at rooming" : "Medications not reconciled in 90 days" },
    { ok: !loaded.length, soft: true, text: priv ? "Private note: not shared with the patient" : loaded.length ? `${loaded.length} phrase${loaded.length === 1 ? "" : "s"} may read as judgment in the patient app` : "Reads well when the patient opens it" },
    ...(handoffProblems.length ? [{ ok: !handoffLeft, text: handoffLeft ? `Problem list: ${handoffLeft} of ${handoffProblems.length} to confirm for the handoff` : "Problem list reconciled for the handoff" }] : []),
    { ok: attest, text: "I reviewed the draft note, codes and orders" },
  ];
  const blockers = checks.filter((c) => !c.ok && !c.soft);
  const canSign = !!note && !blockers.length && !locked;

  async function generate() {
    if (!transcript.length) return;
    if (mic.listening) mic.stop();
    setPhase("drafting");
    const res = await callAi({
      mode: "scribe", specialty, kind: data.kind, visitType: appt!.type, patient: p!.pet ? `${p!.name} (${p!.pet.species}, ${p!.pet.breed}, ${p!.age}y)` : `${p!.name}, ${p!.age}${p!.sex}`,
      transcript, diagnoses: p!.problems, suggestedCodes: [...vt.codes, ...p!.problems.slice(0, 2).map((d) => d.code)], source: rec ?? (custom ? "ambient" : "sample"),
    });
    const n = res.json as ScribeResult;
    setLive(res.live);
    setBase(n);
    setNote(applyTemplate(n, tpl));
    setLabPick(n.orders);
    setRxPick(null);
    setProdPick([]);
    setPhase("review");
    setDraftedAt(performance.now());
    setTab("confirm");
  }
  function pickTemplate(t: Template) {
    setTpl(t);
    if (base && !locked) setNote({ ...applyTemplate(base, t), codes: note?.codes ?? base.codes });
  }

  function noteRecord(signed: boolean): VisitNote {
    const now = new Date().toISOString();
    const orders = [...allOrders, ...(rx ? [`${rx.drug}, ${rx.sig}, qty ${rx.qty}`] : [])];
    const sections = note!.sections.filter((s) => s.title !== "Orders").concat(orders.length ? [{ title: "Orders", body: orders.join("\n") }] : []);
    const history = [...(saved?.history ?? [{ at: draftedAt ? now : appt!.start, by: "Arrow scribe", what: `Drafted a ${FORMAT[tpl]} note from the visit conversation` }])];
    if (edited) history.push({ at: now, by: writerName, what: "Edited the draft" });
    if (signed && writer) history.push({ at: now, by: writerName, what: `Signed and sent to ${prov.name} for attestation and cosign` });
    else if (signed) history.push({ at: now, by: signatureName(prov), what: `Reviewed and signed${priv ? " as a private psychotherapy note" : ""}. The note is now locked.` });
    if (signed && handoffProblems.length) {
      const n = (st: ProblemStatus) => handoffProblems.filter((x) => probPick[x.code] === st).length;
      history.push({ at: now, by: writerName, what: `Reconciled the problem list for the handoff: ${n("active")} active, ${n("chronic")} chronic, ${n("resolved")} resolved` });
      sections.push({ title: "Problem list at handoff", body: handoffProblems.map((x) => `${x.label} (${x.code}): ${probPick[x.code]}`).join("\n") });
    }
    if (signed && writer) {
      const cpt = note!.codes.filter((c) => /^\d/.test(c) && !chargeOff.includes(c));
      return { id: saved?.id ?? uid("note"), date: appt!.start, providerId: appt!.providerId, visitType: appt!.type, apptId: appt!.id, sections, codes: note!.codes, signed: false, aiDrafted: true, format: FORMAT[tpl], ...(priv ? { private: true } : {}), history,
        cosign: { status: "pending", by: writerName, at: now, supervisorId: prov.id, billCodes: cpt } };
    }
    return { id: saved?.id ?? uid("note"), date: appt!.start, providerId: appt!.providerId, visitType: appt!.type, apptId: appt!.id, sections, codes: note!.codes, signed, aiDrafted: true, format: FORMAT[tpl], ...(priv ? { private: true } : {}), history, ...(signed ? { signedAt: now, signedBy: signatureName(prov) } : {}) };
  }

  function saveDraft() {
    if (!note) { router.push("/"); return; }
    update((d) => {
      const pt = d.patients.find((x) => x.id === p!.id)!;
      const rec = noteRecord(false);
      pt.notes = [rec, ...pt.notes.filter((n) => n.id !== rec.id)];
      d.appointments.find((x) => x.id === appt!.id)!.status = "done";
    });
    toast("Draft saved. It's on Today under Needs you until you sign it.");
    router.push("/");
  }

  function acceptAll() {
    setObsOk(Object.fromEntries(obs.map((o) => [o.key, true])));
    setRiskOk(Object.fromEntries(risk.map((r) => [r.key, true])));
    if (follow === null) setFollow(true);
    setApplied(true);
  }

  /** Opens the tab that holds the first thing still blocking the signature, and scrolls to it. */
  function goToBlocker() {
    const first = blockers[0];
    const toConfirm = !!undecided && first?.text.includes("scribe suggestion");
    setTab(toConfirm ? "confirm" : "billing");
    requestAnimationFrame(() => document.getElementById(toConfirm ? "to-confirm" : "signoff")?.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" }));
    if (!first) return;
    const attestOnly = first === checks[checks.length - 1];
    if (attestOnly) requestAnimationFrame(() => (document.querySelector(".attest input") as HTMLInputElement | null)?.focus({ preventScroll: true }));
    const what = attestOnly ? "check “I reviewed the draft note, codes and orders”" : `${first.text.charAt(0).toLowerCase()}${first.text.slice(1)}`;
    toast(blockers.length === 1 ? `Before you sign, ${what}` : `${blockers.length} items left before you can sign. First: ${what}`);
  }

  function sign() {
    if (!note) return;
    if (!canSign) { goToBlocker(); return; }
    const now = new Date().toISOString();
    const labsOut = allOrders.filter((o) => !inVisit(o) && !takeHome(o));
    update((d) => {
      const pt = d.patients.find((x) => x.id === p!.id)!;
      const rec = noteRecord(true);
      pt.notes = [rec, ...pt.notes.filter((n) => n.id !== rec.id)];
      pt.lastVisit = appt!.start;
      if (pt.status === "new") { pt.status = "active"; pt.tags = pt.tags.filter((t) => t !== "New"); }
      // Accepted observations become structured data on the chart.
      obs.filter((o) => obsOk[o.key]).forEach((o) => {
        const label = VITAL_SHORT[o.label] ?? o.label;
        const value = `${o.value}${o.unit && o.unit !== "mmHg" ? ` ${o.unit}` : ""}`;
        const v = pt.vitals.find((x) => x.label === label);
        if (v) v.value = value; else pt.vitals.push({ label, value });
      });
      d.appointments.find((x) => x.id === appt!.id)!.status = "done";
      // Handoff: the confirmed statuses become the chart's problem list.
      if (handoffProblems.length) {
        const c = ensureChart(d, pt.id);
        c.problems.forEach((x) => { const st = probPick[x.code]; if (!st) return; if (st === "resolved" && x.status !== "resolved") x.resolvedAt = now; if (st !== "resolved") delete x.resolvedAt; x.status = st; });
        c.problemsReconciled = { at: now, by: writerName };
      }
      // A trainee's note is billed only after the supervising clinician cosigns it.
      if (writer) {
        // Nothing billed yet: see cosign().
      } else if (d.kind === "insurance" && vt.codes[0] !== "Self-pay") {
        const cpt = note.codes.filter((c) => /^\d/.test(c) && !chargeOff.includes(c));
        d.claims.unshift({
          id: `CLM-${3000 + d.claims.length}`, patientId: pt.id, payer: pt.payer, dos: appt!.start, codes: cpt.length ? cpt : vt.codes,
          icd: note.codes.filter(isDx).slice(0, 4), billed: vt.price, allowed: 0, paid: 0, patientResp: appt!.copay ?? 30, status: "ready",
          aiNote: "Coded from the signed note. Each service is linked to a diagnosis at the most specific level; eligibility checked.",
          ...(dxIssues.length ? { dxCheck: { at: now, issues: dxIssues } } : {}),
          history: [{ at: now, text: `Note signed by ${prov.name}; charges captured` }, { at: now, text: "Eligibility verified (270/271): active coverage" }, ...(appt!.copay ? [{ at: appt!.start, text: `Copay ${money(appt!.copay)} collected at check-in` }] : [])],
        });
      } else {
        const amt = pt.membership ? 0 : vt.price;
        if (amt) recordPayment(d, { patientId: pt.id, amount: amt, at: now, method: pt.card ? "Card on file" : "Tap to pay", kind: appt!.type });
      }
      if (rx) d.prescriptions.unshift({ id: uid("rx"), patientId: pt.id, drug: rx.drug, sig: rx.sig, qty: rx.qty, refills: 1, pharmacy: d.kind === "vet" ? "In-house pharmacy" : "CVS #4410, Main St", status: "sent", at: now });
      labsOut.forEach((test, i) => d.labs.unshift({ id: `LAB-${4200 + d.labs.length + i}`, patientId: pt.id, providerId: appt!.providerId, test, orderedAt: now, status: "ordered" }));
      if (prodPick.length) {
        const items = prodPick.map((pid) => ({ productId: pid, qty: 1 }));
        d.orders.unshift({ id: `ORD-${3200 + d.orders.length}`, patientId: pt.id, items, total: items.reduce((s, it) => s + d.products.find((x) => x.id === it.productId)!.price, 0), status: "recommended", at: now, autoship: false });
      }
      // Visit summary goes to the secure portal; the follow-up reminder is a scheduling-only text.
      const msgs = [];
      if (note.patientSummary) msgs.push({ id: uid("m"), dir: "out" as const, channel: "portal" as const, author: prov.name, body: note.patientSummary + (prodPick.length ? "\n\nThe products we talked about are ready to order from your portal." : ""), at: now });
      if (follow && note.followUp) msgs.push({ id: uid("m"), dir: "out" as const, channel: "sms" as const, author: "Front desk", body: `Hi ${pt.pet ? pt.pet.owner.split(" ")[0] : pt.firstName}, ${prov.name} would like to see ${pt.pet ? pt.name : "you"} again in ${note.followUp}. Pick a time here: ${shortLink("book", pt.id, specialty)}`, at: now });
      if (msgs.length) d.threads.unshift({ id: uid("th"), patientId: pt.id, subject: "After your visit", unread: false, status: "done", assignee: "Front desk", priority: "normal", messages: msgs });
      d.activity.unshift({ at: now, text: writer ? `${writerName} signed ${pt.name}'s note; waiting for ${prov.name} to cosign` : `${prov.name} signed ${pt.name}'s note${d.kind === "insurance" ? "; claim ready to submit" : "; card charged"}${labsOut.length ? `; ${labsOut.length} lab orders sent` : ""}`, module: "EMR" });
    });
    setPhase("signed");
    if (writer) { toast(`Signed by ${writerName}. Sent to ${prov.name} to attest and cosign. Billing waits for the cosign.`); return; }
    toast(`Signed. ${data.kind === "insurance" ? "Claim is ready in Billing" : "Visit charged"}${rx ? ", prescription sent" : ""}.`);
  }

  /** The supervising clinician's attestation goes at the top of the note, then the cosign makes it final and starts billing. */
  function cosign() {
    if (!saved?.cosign || !attestText.trim()) return;
    const now = new Date().toISOString();
    const text = attestText.trim();
    update((d: PracticeData) => {
      const pt = d.patients.find((x) => x.id === p!.id)!;
      const n = pt.notes.find((x) => x.id === saved.id)!;
      n.sections = [{ title: "Attending attestation", body: text }, ...n.sections];
      n.signed = true; n.signedAt = now; n.signedBy = signatureName(prov);
      n.cosign = { ...n.cosign!, status: "done", attestation: text, cosignedAt: now, cosignedBy: signatureName(prov) };
      n.history = [...(n.history ?? []), { at: now, by: prov.name, what: "Added the attestation at the top, cosigned, and locked the note" }];
      if (d.kind === "insurance" && vt.codes[0] !== "Self-pay") {
        const codes = n.cosign.billCodes?.length ? n.cosign.billCodes : vt.codes;
        const claim: Claim = {
          id: `CLM-${3000 + d.claims.length}`, patientId: pt.id, payer: pt.payer, dos: appt!.start, codes,
          icd: n.codes.filter(isDx).slice(0, 4), billed: vt.price, allowed: 0, paid: 0, patientResp: appt!.copay ?? 30, status: "ready",
          ...((() => { const iss = scrubDx(n.codes.filter(isDx).slice(0, 4), n.sections.map((x) => x.body).join("\n")); return iss.length ? { dxCheck: { at: now, issues: iss } } : {}; })()),
          aiNote: `Coded from the cosigned note. Written by ${n.cosign.by}, attested and cosigned by ${prov.name}.`,
          history: [{ at: now, text: `Note cosigned by ${prov.name}; charges captured` }],
        };
        d.claims.unshift(claim);
      }
      d.activity.unshift({ at: now, text: `${prov.name} cosigned ${pt.name}'s note written by ${n.cosign.by}${d.kind === "insurance" ? "; claim ready to submit" : ""}`, module: "EMR" });
    });
    setNote((x) => x && { ...x, sections: [{ title: "Attending attestation", body: text }, ...x.sections] });
    toast(`Cosigned. ${data.kind === "insurance" ? "Claim is ready in Billing." : "The note is final."}`);
  }

  const phaseLabel = { ready: "Not started", listening: "Recording", paused: "Paused", drafting: "Writing note", review: saved && !saved.signed ? "Draft, not signed" : "In review", signed: pendingCosign ? "Awaiting cosign" : "Signed" }[phase];
  const mm = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  const setSecBody = (i: number, body: string) => { if (!note) return; setEdited(true); setNote({ ...note, sections: note.sections.map((x, j) => (j === i ? { ...x, body } : x)) }); };
  const fixWords = () => { if (!note) return; setEdited(true); setNote({ ...note, sections: note.sections.map((x) => ({ ...x, body: neutralize(x.body) })) }); setBase((b) => b && { ...b, sections: b.sections.map((x) => ({ ...x, body: neutralize(x.body) })) }); toast("Wording updated"); };
  const swapCode = (from: string, to: string) => note && setNote({ ...note, codes: note.codes.map((x) => (x === from ? to : x)) });
  /** Swap by base code, keeping nothing of the old line (a code check names "99213" even when the line is "99213-25"). */
  const swapBase = (from: string, to: string) => note && setNote({ ...note, codes: note.codes.map((x) => (x.trim().toUpperCase().split(/[-\s]/)[0] === from ? to : x)) });
  const dropCode = (c: string) => note && setNote({ ...note, codes: note.codes.filter((x) => x !== c) });
  const history = p.notes.filter((n) => n.apptId !== appt.id).filter((n) => !hq.trim() || [n.visitType, ...n.sections.map((s) => s.body), data.providers.find((x) => x.id === n.providerId)?.name ?? ""].join(" ").toLowerCase().includes(hq.toLowerCase()));
  const upcoming = data.appointments.filter((a) => a.patientId === p.id && a.id !== appt.id && new Date(a.start).getTime() > Date.now() && a.status === "scheduled").length;
  const toConfirm = undecided;

  return (
    <div className="page ws-page">
      <Link href={`/patients/${p.id}`} className="crumb"><Icon name="back" size={16} /> {p.name}&apos;s chart</Link>

      {/* Dec 21 (Yaniv: "make sure things here are in line and the same as you click down"): the visit opens on the same
          header as the chart: photo and name, then the same row of facts, with this visit's details in the last three. */}
      <header className="pt-head visit" aria-label="Visit">
        <PatientIdentity p={p} />
        <dl className="pt-facts">
          <div><dt>Allergies</dt><dd className={p.allergies.length ? "alert" : undefined}>{p.allergies.length ? p.allergies.join(", ") : "None known"}</dd></div>
          <CodeStatusFact p={p} />
          <div className="wide"><dt>{p.membership ? "Plan" : "Insurance"}</dt><dd>{p.membership ?? p.payer}</dd></div>
          <div><dt>{new Date(appt.start).toDateString() === new Date().toDateString() ? "Today's visit" : date(appt.start, { weekday: "short", month: "short", day: "numeric" })}</dt><dd>{appt.type}<span className="pt-sub">{time(appt.start)} to {time(end)}{appt.room && <> · <span className="nowrap">{appt.room}</span></>}</span></dd></div>
          <div className="wide"><dt>Clinician</dt><dd>{prov.name}<span className="pt-sub">{data.kind === "insurance" ? "Est. " : ""}{money(vt.price)}</span></dd></div>
          <div><dt>Balance</dt><dd>{money(p.balance, true)}</dd></div>
        </dl>
        <div className="pt-act">
          <span className={`pill ${pendingCosign ? "warn" : locked ? "ok" : phase === "listening" ? "bad rec-pill" : "dark"}`}>{phaseLabel}</span>
          <StatusPill s={appt.status} />
          <LiveTag live={live} />
          <Link className="btn" href={`/inbox?p=${p.id}`}><Icon name="send" /> Message</Link>
          {!locked ? <button className="btn" onClick={saveDraft}>Save and exit</button> : <Link className="btn ink" href="/">Next patient</Link>}
        </div>
      </header>

      <div className="ws">
        {/* Left: details and visit history */}
        <aside className="ws-left stack s16">
          <section className="card ws-card" aria-label="Details">
            <TH as="h2" tone="info" icon="user">Details</TH>
            <dl className="kv">
              {isVet ? <>
                <div><dt><Icon name="heart" size={13} />Species</dt><dd>{p.pet!.species}</dd></div><div><dt><Icon name="tag" size={13} />Breed</dt><dd>{p.pet!.breed}</dd></div>
                <div><dt><Icon name="user" size={13} />Age</dt><dd>{p.age} yr</dd></div><div><dt><Icon name="scale" size={13} />Weight</dt><dd>{p.pet!.weightLb} lb</dd></div>
                <div><dt><Icon name="user" size={13} />Owner</dt><dd>{p.pet!.owner}</dd></div><div><dt><Icon name="phone" size={13} />Phone</dt><dd>{p.phone}</dd></div>
              </> : <>
                <div><dt><Icon name="user" size={13} />Age, sex</dt><dd>{p.age}, {p.sex === "F" ? "female" : "male"}</dd></div><div><dt><Icon name="phone" size={13} />Phone</dt><dd>{p.phone}</dd></div>
                <div className="span2"><dt><Icon name="email" size={13} />Email</dt><dd>{p.email}</dd></div>
              </>}
              <div><dt><Icon name="shield" size={13} />{cfg.kind === "insurance" ? "Insurance" : isVet ? "Pet insurance" : "Plan"}</dt><dd>{p.membership ?? <PayerMark payer={p.payer} />}</dd></div>
              {p.memberId ? <div><dt><Icon name="tag" size={13} />Member ID</dt><dd>{p.memberId}</dd></div> : <div><dt><Icon name="card" size={13} />Card on file</dt><dd>{p.card ? `··${p.card.last4}` : "None"}</dd></div>}
              <div><dt><Icon name="user" size={13} />{isVet ? "Primary vet" : "Primary care"}</dt><dd>{data.providers[0].name}</dd></div>
              <div><dt><Icon name="store" size={13} />Pharmacy</dt><dd>{isVet ? "In-house" : <BrandName name="CVS #4410, Main St" size={16} />}</dd></div>
              <div><dt><Icon name="send" size={13} />Marketing</dt><dd>{p.consentMarketing ? "Opted in" : "Opted out"}</dd></div>
              <div><dt><Icon name="today" size={13} />Upcoming</dt><dd>{upcoming ? `${upcoming} booked` : "None booked"}</dd></div>
            </dl>
          </section>
          <section className="card ws-card" aria-label="Visit history">
            <div className="ch"><TH as="h2" tone="note" icon="clock">History</TH><span className="tiny muted">{history.length}</span></div>
            <label className="search-in"><Icon name="search" size={15} /><input className="in" placeholder="Search past notes" value={hq} onChange={(e) => setHq(e.target.value)} aria-label="Search past notes" /></label>
            <div className="hist">
              {history.length === 0 && <p className="small muted">{hq ? "No matches" : "First visit"}</p>}
              {history.map((n) => (
                <div key={n.id} className={`hist-item ${openHist === n.id ? "on" : ""}`}>
                  <button onClick={() => setOpenHist(openHist === n.id ? null : n.id)} aria-expanded={openHist === n.id}>
                    <span className="row" style={{ gap: 8 }}><TIco tone="note" icon="note" size={12} /><span className="b small">{n.visitType}</span>{!n.signed && <span className="pill warn">Not signed</span>}</span>
                    <span className="tiny muted">{date(n.date, { month: "short", day: "numeric", year: "numeric" })} · {data.providers.find((x) => x.id === n.providerId)?.name}</span>
                  </button>
                  {openHist === n.id && <div className="tiny hist-body">{n.sections.map((s) => <p key={s.title}><b>{s.title}.</b> {s.body}</p>)}</div>}
                </div>
              ))}
            </div>
          </section>
        </aside>

        {/* The tabs sit across the grid, so the cards under them all start on one line. */}
        <div className="tabs ws-tabs" role="tablist" aria-label="Visit">
          {([["summary", "Summary"], ...(note && !saved ? [["confirm", "To confirm"]] : []), ["orders", "Orders & Rx"], ["results", "Results"], ["billing", "Plan & billing"]] as [Tab, string][]).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
              {l}{k === "confirm" && toConfirm > 0 && <span className="tab-n">{toConfirm}</span>}{k === "results" && labs.some((x) => x.status === "resulted") && <span className="tab-n">{labs.filter((x) => x.status === "resulted").length}</span>}{k === "billing" && blockers.length > 0 && note && !locked && <span className="tab-n">{blockers.length}</span>}
            </button>
          ))}
        </div>

        {/* Center: the open tab */}
        <div className="ws-center stack s16">
          {tab === "summary" && <>
            <section className="card ws-card summary-card" aria-label="Patient summary">
              <div className="ch"><TH as="h2" tone="info" icon="layers">Patient summary</TH><span className="tiny muted">From the chart{p.lastVisit ? `, last visit ${date(p.lastVisit)}` : ""}</span></div>
              <div className="sum-grid">
                <div>
                  <TH tone="cond">Conditions</TH>
                  <ul className="irows">{p.problems.length ? p.problems.map((d, i) => <li key={d.code} className="irow"><span className="tico sm t-cond" aria-hidden="true"><Icon name={i % 2 ? "heart" : "pulse"} size={11} /></span><span className="grow small b">{d.label}</span><span className="side-t">{d.code}</span></li>) : <li className="muted small">None on the problem list</li>}</ul>
                </div>
                <div>
                  <TH tone="med">Medications</TH>
                  <ul className="irows">{meds.length ? meds.map((m) => <li key={m} className="irow"><span className="tico sm t-med" aria-hidden="true"><Icon name="pill" size={11} /></span><span className="grow small"><HlText text={m} /></span></li>) : <li className="muted small">None</li>}</ul>
                  {appt.rooming?.medsReviewed ? <p className="tiny muted">Reconciled at rooming today</p> : !isVet && <button className="linkish tiny" onClick={() => setMedRec(true)}>{recDays === null ? "Never reconciled. Reconcile now" : `Reconciled ${recDays} days ago. Reconcile`}</button>}
                </div>
                <div>
                  <TH tone="lab">Results and documents</TH>
                  <ul className="irows">
                    {labs.slice(0, 4).map((l) => <li key={l.id} className="irow"><span className="tico sm t-lab" aria-hidden="true"><Icon name="lab" size={11} /></span><button className="linkish grow small" onClick={() => setReview(l)}>{l.test}</button> <span className={`pill ${l.status === "resulted" ? (l.abnormal ? "bad" : "warn") : l.status === "ordered" ? "" : "ok"}`}>{l.status === "resulted" ? (l.abnormal ? "Abnormal" : "To review") : l.status === "ordered" ? "Pending" : "Reviewed"}</span></li>)}
                    {p.notes.filter((n) => n.signed && n.apptId !== appt.id).slice(0, 1).map((n) => <li key={n.id} className="irow"><span className="tico sm t-note" aria-hidden="true"><Icon name="note" size={11} /></span><span className="grow small">Last note, {date(n.date)}</span><span className="pill ok">Signed</span></li>)}
                    {!labs.length && !p.notes.some((n) => n.signed) && <li className="muted small">Nothing on file</li>}
                  </ul>
                </div>
              </div>
            </section>
            <div className="grid g2">
              <section className="card ws-card" aria-label="Today">
                <div className="ch"><TH as="h2" tone="warn" icon="today">Today</TH>{!appt.rooming && !locked && appt.status !== "done" && <button className="btn sm" onClick={() => setRooming(true)}>Room patient</button>}</div>
                <h4 className="ws-sub th"><TIco tone="cond" icon="flag" size={12} /> Reason for visit</h4>
                <p className="small">{reason || <span className="muted">Not recorded yet</span>}</p>
                <h4 className="ws-sub th"><TIco tone="lab" icon="thermo" size={12} /> Vitals</h4>
                {appt.rooming?.vitals.length ? <div className="row wrap" style={{ gap: 6 }}>{appt.rooming.vitals.map((v) => <span key={v.label} className="vchip"><span className="muted">{v.label}</span> <span className="v">{v.value}</span></span>)}</div>
                  : <p className="small warn-t">{appt.rooming ? "Roomed without vitals" : "Not roomed yet"}</p>}
              </section>
              <section className="card ws-card" aria-label="Booking notes">
                <TH as="h2" tone="bill" icon="today">Booking notes</TH>
                <h4 className="ws-sub th"><TIco tone="info" icon="chat" size={12} /> From the {isVet ? "owner" : "patient"}</h4>
                <p className="small">{appt.intake ? (appt.intake.reason || "Intake done, no note left") : <span className="muted">No intake yet</span>}</p>
                <h4 className="ws-sub th"><TIco tone="note" icon="note" size={12} /> Internal</h4>
                <p className="small">Booked via {appt.source}{appt.copay ? `. Copay ${money(appt.copay)} paid at check-in` : ""}{appt.intake?.insuranceCard ? ". Insurance card on file" : ""}.</p>
              </section>
            </div>
          </>}

          {tab === "confirm" && note && (
            <section className="card ws-card ai-edge" id="to-confirm" aria-label="To confirm">
              <div className="ch"><span className="row" style={{ gap: 10 }}><TH as="h2" tone="note" icon="mic">From the visit, to confirm</TH><span className="ai-tag">Drafted by Arrow</span></span>{toConfirm > 0 && !locked && <button className="btn sm" onClick={acceptAll}>Accept all</button>}</div>
              <p className="small muted" style={{ marginBottom: 12 }}>The scribe pulled these from what was said. Nothing is filed, ordered or sent until you accept it and sign.</p>
              <div className="confirm-grid">
                <div className={`cfm ${draftedAt ? "card-open" : ""}`} style={{ ["--d" as string]: `0ms` }} aria-busy={cardsDone < 1}>
                  <h4 className="th"><TIco tone="lab" icon="thermo" size={12} /> Observations from the note <Status left={obs.filter((o) => obsOk[o.key] === undefined).length} working={cardsDone < 1} /></h4>
                  {obs.length === 0 && <p className="tiny muted">None found</p>}
                  {obs.length > 0 && (
                    <table className="dtab obs-tab">
                      <thead><tr><th scope="col">Reading</th><th scope="col" className="num">Today</th><th scope="col">Last 8</th><th scope="col" className="num">Change</th><th scope="col"><span className="sr-only">Confirm</span></th></tr></thead>
                      <tbody>
                        {obs.map((o) => {
                          const t = obsTrend(o, noteText, p?.id ?? "");
                          const st = obsOk[o.key];
                          return (
                            <tr key={o.key} className={st === true ? "yes" : st === false ? "off" : ""}>
                              <th scope="row" className="small" style={{ fontWeight: 400, padding: "7px 8px 7px 0", color: "var(--ink)" }}>{o.label}</th>
                              <td className="num"><b className="v hv-t">{o.value}</b>{o.unit && <span className="u">{o.unit}</span>}</td>
                              <td>{t.pts.length > 1 ? <Sparkline pts={t.pts} w={76} h={24} tone={t.tone === "bad" ? "warn" : t.tone === "good" ? "ok" : "brand"} /> : <span className="tiny muted">First</span>}</td>
                              <td className="num"><span className={`dl ${t.tone}`}>{t.change}</span></td>
                              <td className="act">
                                <button type="button" aria-label={`Accept ${o.label}`} aria-pressed={st === true} disabled={locked} onClick={() => setObsOk((x) => ({ ...x, [o.key]: true }))}><Icon name="check" size={14} /></button>
                                <button type="button" aria-label={`Dismiss ${o.label}`} aria-pressed={st === false} disabled={locked} onClick={() => setObsOk((x) => ({ ...x, [o.key]: false }))}>×</button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
                <div className={`cfm ${draftedAt ? "card-open" : ""}`} style={{ ["--d" as string]: `120ms` }} aria-busy={cardsDone < 2}>
                  <h4 className="th"><TIco tone="alert" size={12} /> Flagged for you <Status left={risk.filter((r) => riskOk[r.key] === undefined).length} working={cardsDone < 2} /></h4>
                  {risk.length === 0 && <p className="tiny muted">Nothing flagged</p>}
                  {risk.map((r) => (
                    <div key={r.key} className={`risk ${riskOk[r.key] === false ? "off" : ""}`}>
                      <p className="small"><Icon name="alert" size={14} /> {r.text}</p>
                      <div className="row wrap sb"><span className="tiny muted">Suggested: {r.suggest.join(", ")}</span>
                        <span className="row"><button className={`btn sm ${riskOk[r.key] ? "ink" : ""}`} aria-pressed={riskOk[r.key] === true} disabled={locked} onClick={() => setRiskOk((x) => ({ ...x, [r.key]: true }))}>Add to orders</button><button className="btn sm ghost" aria-pressed={riskOk[r.key] === false} disabled={locked} onClick={() => setRiskOk((x) => ({ ...x, [r.key]: false }))}>Dismiss</button></span></div>
                    </div>
                  ))}
                </div>
                <div className={`cfm ${draftedAt ? "card-open" : ""}`} style={{ ["--d" as string]: `240ms` }} aria-busy={cardsDone < 3}>
                  <h4 className="th"><TIco tone="bill" size={12} /> Charges, with what triggered them <Status left={applied ? 0 : 1} working={cardsDone < 3} /></h4>
                  <table className="dtab chg-tab">
                    <colgroup><col className="c-code" /><col /><col className="c-fee" /><col className="c-act" /></colgroup>
                    <thead><tr><th scope="col">Code</th><th scope="col">What was said</th><th scope="col" className="num">Fee</th><th scope="col"><span className="sr-only">Remove</span></th></tr></thead>
                    <tbody>
                      {chargeList.map((c) => {
                        const off = chargeOff.includes(c.key);
                        return (
                          <tr key={c.key} className={off ? "off" : ""}>
                            {/^[A-Z]?\d/.test(c.code) && <td><code>{c.code.split(" ")[0]}</code></td>}
                            <td colSpan={/^[A-Z]?\d/.test(c.code) ? 1 : 2}><span className="small">{c.label}</span>{c.trigger && <span className="trig" title={c.trigger}>&ldquo;{c.trigger}&rdquo;</span>}</td>
                            <td className="num v">{feeFor(c.code, vt.price) ? money(feeFor(c.code, vt.price)!) : "—"}</td>
                            <td className="act"><button type="button" aria-label={off ? `Add ${c.code.split(" ")[0]} back` : `Remove ${c.code.split(" ")[0]}`} title={off ? "Add back" : "Remove"} disabled={locked} onClick={() => setChargeOff((x) => (x.includes(c.key) ? x.filter((y) => y !== c.key) : [...x, c.key]))}>{off ? <Icon name="plus" size={14} /> : "×"}</button></td>
                          </tr>
                        );
                      })}
                    </tbody>
                    {chargeList.length > 1 && <tfoot><tr><td colSpan={2}>Expected</td><td className="num">{money(chargeList.filter((c) => !chargeOff.includes(c.key)).reduce((s, c) => s + (feeFor(c.code, vt.price) ?? 0), 0))}</td><td /></tr></tfoot>}
                  </table>
                  <button className={`btn sm ${applied ? "" : "ink"}`} style={{ marginTop: 8 }} disabled={locked || applied} onClick={() => setApplied(true)}>{applied ? <><Icon name="check" size={14} /> {data.kind === "insurance" ? "Applied to the claim" : "Applied to the invoice"}</> : data.kind === "insurance" ? "Apply to claim" : "Apply to invoice"}</button>
                </div>
                <div className={`cfm ${draftedAt ? "card-open" : ""}`} style={{ ["--d" as string]: `360ms` }} aria-busy={cardsDone < 4}>
                  <h4 className="th"><TIco tone="ok" icon="today" size={12} /> Follow-up and paperwork <Status left={note.followUp && follow === null ? 1 : 0} working={cardsDone < 4} /></h4>
                  {note.followUp ? (
                    <div className="fu">
                      <p className="small">Book a follow-up in <b>{note.followUp}</b>. A scheduling text goes to {isVet ? p.pet!.owner.split(" ")[0] : p.firstName} when you sign.</p>
                      <div className="row"><button className={`btn sm ${follow ? "ink" : ""}`} aria-pressed={follow === true} disabled={locked} onClick={() => setFollow(true)}>Send booking text</button><button className="btn sm ghost" aria-pressed={follow === false} disabled={locked} onClick={() => setFollow(false)}>Skip</button></div>
                    </div>
                  ) : <p className="tiny muted">No follow-up mentioned</p>}
                  <ul className="checks" style={{ marginTop: 10 }}>
                    <li className={consentNeeded ? (consentOk ? "ok" : "soft") : "ok"}><span aria-hidden="true">{consentNeeded && !consentOk ? "!" : "✓"}</span> {consentNeeded ? (consentOk ? "Consent signed in the patient app" : "Consent form not signed yet") : "No consent form needed for this visit"}</li>
                    <li className="ok"><span aria-hidden="true">✓</span> Visit summary saves to the chart and portal on signing</li>
                  </ul>
                </div>
              </div>
            </section>
          )}

          {tab === "orders" && (
            <section className="card ws-card" aria-label="Orders and prescriptions">
              <TH as="h2" tone="med" icon="pill">Orders and prescriptions</TH>
              {!note && <p className="small muted" style={{ marginBottom: 10 }}>Orders are suggested from the note once the scribe finishes. You can pick them now too.</p>}
              <div className="grid g2 orders-grid">
                <fieldset className="stack" disabled={locked}>
                  <legend><TH tone="med">Prescription</TH></legend>
                  {cfg.rx.map((r, i) => {
                    const c = rxChecks[i];
                    return (
                      <label key={r.drug} className={`rx-opt ${c.allergy ? "is-blocked" : ""}`}>
                        <input type="radio" name="rx" checked={rxPick === i} disabled={!!c.allergy} onChange={() => { setRxPick(i); setAck(false); }} />
                        <span className="grow">
                          <span className="small b">{r.drug}</span> <span className="tiny muted">{r.sig}</span>
                          {c.allergy && <span className="tiny down d-block">Blocked: {c.allergy}</span>}
                          {!c.allergy && c.interactions.map((x) => <span key={x} className="tiny warn-t d-block">Interaction. {x}</span>)}
                          {!c.allergy && c.duplicate && <span className="tiny muted d-block">{c.duplicate}</span>}
                        </span>
                      </label>
                    );
                  })}
                  <label className="rx-opt"><input type="radio" name="rx" checked={rxPick === null} onChange={() => { setRxPick(null); setAck(false); }} /> <span className="small">No prescription</span></label>
                  {chk && chk.interactions.length > 0 && <label className="row small ack"><input type="checkbox" checked={ack} onChange={() => setAck(!ack)} /> I&apos;ve reviewed the interaction and want to prescribe</label>}
                </fieldset>
                <fieldset className="stack" disabled={locked}>
                  <legend><TH tone="lab">Labs and visit orders</TH></legend>
                  {(note?.orders ?? []).length === 0 && riskOrders.length === 0 && <p className="small muted">None yet</p>}
                  {(note?.orders ?? []).map((o) => (
                    <label key={o} className="row small"><input type="checkbox" checked={labPick.includes(o)} onChange={() => setLabPick((x) => (x.includes(o) ? x.filter((y) => y !== o) : [...x, o]))} /> {o} <span className={`pill ${inVisit(o) ? "ok" : takeHome(o) ? "" : "lab"}`}>{inVisit(o) ? <><Icon name="syringe" size={12} /> Given today</> : takeHome(o) ? <><Icon name="pill" size={12} /> To take home</> : <><Icon name="lab" size={12} /> To lab</>}</span></label>
                  ))}
                  {riskOrders.filter((o) => !(note?.orders ?? []).includes(o)).map((o) => <div key={o} className="row small"><Icon name="check" size={14} /> {o} <span className="tiny muted">added from a flag</span></div>)}
                  <h4 className="th" style={{ marginTop: 12 }}><TIco tone="bill" icon="box" size={12} /> {isVet ? "Home care to recommend" : "Products to recommend"}</h4>
                  {data.products.slice(0, 4).map((pr) => (
                    <label key={pr.id} className="row small">
                      <input type="checkbox" checked={prodPick.includes(pr.id)} onChange={() => setProdPick((x) => (x.includes(pr.id) ? x.filter((y) => y !== pr.id) : [...x, pr.id]))} />
                      {pr.name} <span className="muted">· {money(pr.price)}</span>
                    </label>
                  ))}
                </fieldset>
              </div>
            </section>
          )}

          {tab === "results" && (
            <section className="card ws-card" aria-label="Results">
              <div className="ch"><TH as="h2" tone="lab">Results</TH><Link className="btn sm" href="/results">All results</Link></div>
              {labs.length === 0 ? <EmptyState icon="lab" art="lab" title="No labs on file" hint="Labs you order at sign-off show up here and on the Lab results screen." /> : (
                <div className="list">{labs.map((l) => (
                  <button key={l.id} className="res-row" onClick={() => setReview(l)}>
                    <TIco tone={l.abnormal && l.status !== "ordered" ? "cond" : "lab"} />
                    <div className="grow"><div className="b small">{l.test} {l.abnormal && l.status !== "ordered" && <span className="pill bad">Abnormal</span>}</div><div className="tiny muted">{l.status === "ordered" ? `Sent ${date(l.orderedAt)}` : l.status === "resulted" ? `Back ${date(l.resultAt!)}` : `Reviewed by ${l.reviewedBy}`}</div></div>
                    <span className={`pill ${l.status === "resulted" ? "warn" : l.status === "reviewed" ? "ok" : ""}`}>{l.status === "resulted" ? "Review" : l.status === "reviewed" ? "Reviewed" : "Pending"}</span>
                  </button>
                ))}</div>
              )}
            </section>
          )}

          {tab === "billing" && (
            <section className="card ws-card" id="signoff" aria-label="Plan and billing">
              <TH as="h2" tone="bill">Plan and billing</TH>
              {!note ? <p className="small muted">Charges and sign-off appear once there&apos;s a note.</p> : (
                <div className="grid g2">
                  <div className="stack">
                    <TH tone="cond">{data.kind === "insurance" ? "Diagnoses (ICD-10)" : "Findings"}</TH>
                    <div className="row wrap" style={{ gap: 6 }}>{(data.kind === "insurance" ? dx : note.codes).map((c) => <CodeChip key={c} c={c} label={p.problems.find((d) => d.code === c)?.label} locked={locked} onDrop={dropCode} />)}{!(data.kind === "insurance" ? dx : note.codes).length && <span className="small down">None. Add a diagnosis to the assessment.</span>}</div>
                    <h4 className="th" style={{ marginTop: 8 }}><TIco tone="bill" size={12} /> Charges</h4>
                    <div className="list small">
                      {keptCharges.map((c) => <div key={c.key} className="row sb"><span>{c.code} <span className="muted">{c.label}</span></span></div>)}
                      <div className="row sb"><span>{appt.type}</span><b>{money(vt.price)}</b></div>
                      {data.kind === "insurance" ? <div className="row sb"><span>Copay</span><span>{appt.copay ? `${money(appt.copay)} paid at check-in` : "Not collected"}</span></div> : p.membership ? <div className="row sb"><span>Membership credit</span><span>−{money(vt.price)}</span></div> : <div className="row sb"><span>Card on file</span><span>Charged on signing</span></div>}
                    </div>
                    {orthoCheck && <CodeCheckPanel codes={claimCodes} setting={isProcedure(appt, data) ? "asc" : "office"} dos={appt.start.slice(0, 10)} priorSurgery={priorSurgery} locked={locked} onSwap={swapBase} />}
                    {(allOrders.length > 0 || rx) && <><h4 className="th" style={{ marginTop: 8 }}><TIco tone="info" icon="send" size={12} /> Goes out on signing</h4><ul className="small plain-list">{rx && <li>{rx.drug} to {isVet ? "in-house pharmacy" : "CVS #4410"}</li>}{allOrders.map((o) => <li key={o}>{o}</li>)}</ul></>}
                  </div>
                  <div className="stack">
                    <TH tone="ok" icon="check">Before you sign</TH>
                    <ul className="checks">
                      {checks.slice(0, -1).map((c) => <li key={c.text} className={c.ok ? "ok" : c.soft ? "soft" : "no"}><span aria-hidden="true">{c.ok ? "✓" : c.soft ? "!" : "○"}</span> {c.text}
                        {!c.ok && !locked && c.text.includes("unspecified and would deny") && <span className="stack s8 check-act">{dxIssues.map((i) => (
                          <span key={i.code} className="tiny"><span className="mono b">{i.code}</span> needs {i.needs.toLowerCase()}.{i.evidence ? <> The note says: “{i.evidence}”</> : null}
                            <span className="row wrap" style={{ gap: 6, marginTop: 4 }}>{(i.suggest ? [i.suggest] : optionsFor(i.code)).map((o) => <button key={o.code} className={`btn sm ${i.suggest ? "cta" : ""}`} title={o.label} onClick={() => swapCode(i.code, o.code)}>Use {o.code}</button>)}</span>
                          </span>))}</span>}
                        {!c.ok && !locked && c.text.includes("scribe suggestion") && <span className="row check-act"><button className="btn sm" onClick={() => { setTab("confirm"); requestAnimationFrame(() => document.getElementById("to-confirm")?.scrollIntoView({ block: "start" })); }}>Review</button><button className="btn sm ghost" onClick={acceptAll}>Accept all</button></span>}</li>)}
                    </ul>
                    {!locked && <label className="row small attest"><input type="checkbox" checked={attest} onChange={() => setAttest(!attest)} /> I reviewed the draft note, codes and orders</label>}
                    {!locked ? <>
                      <button className="btn cta sign-btn" onClick={sign} disabled={!canSign} aria-describedby="sign-why"><Icon name="check" /> {writer ? `Sign and send to ${prov.name.replace(/^Dr\.?\s+/, "Dr. ")} to cosign` : "Sign and send orders"}</button>
                      <span id="sign-why" className="tiny muted">{blockers.length ? `${blockers.length} item${blockers.length === 1 ? "" : "s"} left` : "Ready to sign"}</span>
                    </> : pendingCosign ? <span className="pill warn">Awaiting {prov.name}&apos;s cosign</span> : <span className="pill ok">Signed by {prov.name}</span>}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>

        {/* Right: the note */}
        <aside className="ws-right">
          <section className={`card ws-card note-panel ${note ? "ai-edge" : ""}`} aria-label="Visit note">
            <div className="ch"><TH as="h2" tone="note">Visit note</TH>
              <label className="tpl"><span className="sr">Note template</span><select className="in" value={tpl} disabled={locked} onChange={(e) => pickTemplate(e.target.value as Template)}>{TEMPLATES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            </div>
            {!locked && trainees.length > 0 && (
              <label className="nx-author row small">
                <span className="muted">Written by</span>
                <select className="in" value={author} onChange={(e) => setAuthor(e.target.value)}>
                  <option value="">{prov.name} ({prov.role.split(",")[0]})</option>
                  {trainees.map((t) => <option key={t.id} value={t.id}>{traineeLine(t)}, for {prov.name}&apos;s cosign</option>)}
                </select>
              </label>
            )}
            {pendingCosign && saved?.cosign && (
              <div className="nx-cosign" role="region" aria-label="Attestation and cosign">
                <div className="row sb"><span className="b small">Written by {saved.cosign.by}. Needs your attestation and cosign.</span></div>
                <div className="row wrap" style={{ gap: 6 }} role="group" aria-label="Attestation starter">
                  {attestations(saved.cosign.by).map((a) => <button key={a.key} className={`btn sm ${attestKey === a.key ? "ink" : ""}`} aria-pressed={attestKey === a.key} onClick={() => { setAttestKey(a.key); setAttestText(a.text); }}>{a.label}</button>)}
                </div>
                <textarea className="in" rows={4} value={attestText} onChange={(e) => setAttestText(e.target.value)} placeholder="Your attestation. It goes at the top of the note." aria-label="Attending attestation" />
                <div className="row sb"><span className="tiny muted">Billing starts after you cosign.</span><button className="btn sm cta" disabled={!attestText.trim()} onClick={cosign}><Icon name="check" size={15} /> Attest and cosign</button></div>
              </div>
            )}
            {!locked && !saved && (
              <div className={`recbar ${phase === "listening" ? "on" : ""}`}>
                {phase === "listening" || mic.listening ? <span className="rec" /> : <Icon name="mic" size={16} />}
                <Wave on={phase === "listening" || mic.listening} />
                <span className="small b nowrap">{rec ? (mic.listening ? (rec === "dictation" ? "Dictating" : "Listening to the visit") : mic.lines.length ? "Paused" : rec === "dictation" ? "Ready to dictate" : "Ready to listen") : phase === "ready" ? "Scribe ready" : mm}</span>
                <span className="grow" />
                {rec && !mic.listening && phase !== "drafting" && <button className="btn sm cta" onClick={mic.start}>{mic.lines.length ? "Resume" : "Start"}</button>}
                {rec && mic.listening && <button className="btn sm" onClick={mic.stop}>Pause</button>}
                {rec && mic.lines.length > 0 && phase !== "drafting" && <button className="btn sm ink" onClick={generate}>{rec === "dictation" ? "Write the note" : "Finish"}</button>}
                {!custom && !rec && (phase === "ready" || phase === "paused") && lines.length < cfg.transcript.length && <button className="btn sm cta" onClick={() => setPhase("listening")}>{lines.length ? "Resume" : "Start"}</button>}
                {!custom && !rec && phase === "listening" && <button className="btn sm" onClick={() => setPhase("paused")}>Pause</button>}
                {!custom && !rec && (phase === "paused" || phase === "listening") && lines.length > 2 && <button className="btn sm ink" onClick={generate}>Finish</button>}
              </div>
            )}
            {!locked && !saved && !note && (
              <div className="seg" style={{ margin: "10px 0" }}>
                <button className={!custom && !rec ? "on" : ""} onClick={() => { mic.stop(); setRec(null); setCustom(false); }}>Sample</button>
                <button className={rec === "ambient" ? "on" : ""} onClick={() => { mic.stop(); mic.reset(); setPhase("ready"); setLines([]); setCustom(false); setRec("ambient"); }}>Live</button>
                <button className={rec === "dictation" ? "on" : ""} onClick={() => { mic.stop(); mic.reset(); setPhase("ready"); setLines([]); setCustom(false); setRec("dictation"); }}>Dictate</button>
                <button className={custom && !rec ? "on" : ""} onClick={() => { mic.stop(); setRec(null); setCustom(true); }}>Paste</button>
              </div>
            )}
            {phase === "drafting" && <div className="empty dots">Writing the note</div>}
            {!note && phase !== "drafting" && rec && (
              <div className="transcript live-t" tabIndex={0} role="log" aria-label={rec === "dictation" ? "Dictation" : "Live transcript"}>
                {mic.error && <div className="small" role="alert" style={{ color: "var(--bad, #c0392b)" }}>{mic.error}</div>}
                {!mic.lines.length && !mic.partial && !mic.error && <div className="empty small">{rec === "dictation" ? "Press Start and dictate the note, for example an op note: preoperative diagnosis, procedure, findings, implants, blood loss. Press Write the note when you're done." : "Press Start and talk through the visit out loud, as clinician, patient or both. The scribe hears it for real and writes the note, codes and orders when you press Finish."}</div>}
                {mic.lines.map((l, i) => <div key={i} className="tline"><HlText text={l} /></div>)}
                {mic.partial && <div className="tline muted"><span>{mic.partial}</span></div>}
                {mic.engine && <div className="tiny muted" style={{ marginTop: 6 }}>{mic.engine === "elevenlabs" ? "Transcribed live by ElevenLabs Scribe" : "Transcribed by your browser's speech recognition"}</div>}
              </div>
            )}
            {!note && phase !== "drafting" && !rec && (custom ? (
              <div className="stack">
                <textarea className="in" style={{ minHeight: 200 }} placeholder={"Doctor: What brings you in today?\nPatient: …"} value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Transcript" />
                <button className="btn ink" disabled={!draft.trim()} onClick={generate}>Draft note from transcript</button>
              </div>
            ) : (
              <div className="transcript live-t" tabIndex={0} role="log" aria-label="Live transcript">
                {lines.length === 0 && <div className="empty small">Press Start when the visit begins. The note is written when you press Finish.</div>}
                {lines.map((l, i) => { const [who, ...rest] = l.split(":"); const k = /doctor|dr\.|vet|provider|np|pa\b/i.test(who) ? "doc" : /patient|owner|client/i.test(who) ? "pt" : "ot"; return <div key={i} className="tline"><span className={`spk ${k}`}>{who}:</span><HlText text={rest.join(":")} /></div>; })}
              </div>
            ))}
            {note && (
              <div className={`note-body ${draftedAt ? "rows-in" : ""}`}>
                {note.sections.map((s, i) => (s.title === "Orders" && !locked ? null : (
                  <div key={s.title + i} className="note-sec">
                    <h4>{s.title}{!s.body.trim() && <span className="pill bad" style={{ marginLeft: 8 }}>Empty</span>}</h4>
                    {locked ? <p className="small" style={{ whiteSpace: "pre-wrap" }}><HlText text={s.body} /></p> : <textarea rows={Math.max(2, Math.ceil(s.body.length / 46))} value={s.body} onChange={(e) => setSecBody(i, e.target.value)} aria-label={s.title} />}
                  </div>
                )))}
                {locked && signedNote?.addenda?.map((a, k) => <div key={k} className="note-sec addendum"><h4>Addendum · {a.by}</h4><p className="small">{a.text}</p></div>)}
                {loaded.length > 0 && (
                  <div className="nx-words" role="note">
                    <div className="row sb"><span className="b small">The {isVet ? "owner" : "patient"} will read this note</span><button className="btn sm" onClick={fixWords}>Use plainer words</button></div>
                    {loaded.map((w) => <div key={w.word} className="row"><s>{w.word}</s><Icon name="arrow" size={12} /><span>{w.say}</span><span className="tiny muted">{w.why}</span></div>)}
                  </div>
                )}
                {!locked && handoffProblems.length > 0 && (
                  <div className="nx-handoff" role="group" aria-label="Problem list at handoff">
                    <div className="row sb"><span className="b small">Reconcile the problem list for the handoff</span><span className="tiny muted">{handoffLeft ? `${handoffLeft} to confirm` : "Done"}</span></div>
                    {handoffProblems.map((x) => (
                      <div key={x.code} className="nx-hrow">
                        <span className="grow small">{x.label} <code className="code">{x.code}</code><span className="tiny muted d-block">Now {x.status}</span></span>
                        <span className="seg" role="radiogroup" aria-label={`${x.label} status`}>
                          {(["active", "chronic", "resolved"] as ProblemStatus[]).map((st) => <button key={st} role="radio" aria-checked={probPick[x.code] === st} className={probPick[x.code] === st ? "on" : ""} onClick={() => setProbPick((m) => ({ ...m, [x.code]: st }))}>{st[0].toUpperCase() + st.slice(1)}</button>)}
                        </span>
                      </div>
                    ))}
                    <button className="btn sm ghost" onClick={() => setProbPick(Object.fromEntries(handoffProblems.map((x) => [x.code, x.status])))}>Keep all as they are</button>
                  </div>
                )}
                {!isVet && (tpl === "birp" || tpl === "dap" || priv) && (
                  <label className="nx-private row">
                    <input type="checkbox" checked={priv} disabled={locked} onChange={() => setPriv(!priv)} />
                    <span><b>Private psychotherapy note.</b> Kept apart from the medical record, left out of the patient app and record releases. Use it for process notes, not for meds, diagnoses or the treatment plan.</span>
                  </label>
                )}
                {!locked && obs.length > 0 && (
                  <div className="hl-chips"><span className="tiny muted">Highlights</span>{obs.slice(0, 4).map((o) => <span key={o.key} className={`vchip ${obsOk[o.key] ? "ok" : ""}`}><span className="muted">{o.label}</span> <span className="v">{o.value}</span>{o.unit && <span className="u">{o.unit}</span>}{obsOk[o.key] && <Icon name="check" size={12} />}</span>)}</div>
                )}
              </div>
            )}
            <div className="note-foot">
              <span className="tiny muted">{pendingCosign ? `Signed by ${saved?.cosign?.by}. Not final until ${prov.name} attests and cosigns.` : locked ? `${signatureLine(signedNote?.signedBy ?? signatureName(prov), signedNote?.signedAt)}${signedNote?.cosign ? `. Written by ${signedNote.cosign.by}` : ""}. Corrections go in an addendum on the chart.` : note ? "Changes are kept as you type" : ""}</span>
              {note && !locked && <button className="btn sm cta" onClick={sign}><Icon name="check" size={15} /> {canSign ? "Sign" : "Review and sign"}</button>}
            </div>
          </section>
        </aside>
      </div>

      {rooming && <RoomingDrawer appt={appt} onClose={() => setRooming(false)} />}
      {medRec && <MedRecDrawer p={p} by={prov.name} onClose={() => setMedRec(false)} />}
      {review && <ReviewDrawer lab={(data.labs ?? []).find((l) => l.id === review.id) ?? review} onClose={() => setReview(null)} />}
    </div>
  );
}

function Status({ left, working }: { left: number; working?: boolean }) {
  if (working) return <span className="pill work"><span className="wdot" aria-hidden="true" /> Working</span>;
  return <span className={`pill swap-in ${left ? "warn" : "ok"}`}><Icon name={left ? "clock" : "check"} size={12} /> {left ? `${left} to confirm` : "Done"}</span>;
}

// Sample fee schedule for the charge table: common CPT codes at typical commercial rates; the visit code uses the visit's price.
const FEES: Record<string, number> = { "36415": 12, "80053": 28, "80061": 32, "82043": 18, "82570": 14, "83036": 24, "84443": 38, "85025": 18, "82607": 36, "93000": 42, "90471": 28, "90686": 42, "G0439": 175, "99396": 245, "99397": 260, D0150: 110, D0120: 60, D0210: 200, D0274: 75, D1110: 120, "29881": 6800, "29888": 14500, "29827": 13800, "27447": 38000, "27130": 39500, "64721": 3200, "26055": 2400, "11042": 128, "11721": 52, "11055": 48 };
function feeFor(code: string, visitPrice: number): number | null {
  if (/^(Neurotoxin|Exam)\b/.test(code)) return visitPrice;
  if (/vaccine|cytology/i.test(code)) return { "Ear cytology": 46, "Rabies vaccine": 32, "DHPP vaccine": 38 }[code] ?? null;
  const c = code.split(" ")[0].replace(/-(Q[789]|59|XS)$/, "");
  if (/^992\d\d/.test(c)) return visitPrice;
  return FEES[c] ?? null;
}

// Readings where lower is the goal: a fall reads as good, a rise as worth a look.
const LOWER_BETTER = new Set(["Blood pressure", "A1c", "Weight", "TSH"]);
/** The reading's recent history for the observation table: the prior value said in the visit when there is one ("previously 7.8%"), else sample history from the chart. */
function obsTrend(o: Obs, text: string, seed: string): { pts: number[]; change: string; tone: "good" | "bad" | "flat" } {
  const now = parseFloat(o.value.split("/")[0]);
  if (Number.isNaN(now)) return { pts: [], change: "", tone: "flat" };
  const dec = /\./.test(o.value) ? 1 : 0;
  let prior: number | null = null;
  if (o.label === "A1c") { const m = text.match(/A1c[^.]*?previously\s*(\d+(?:\.\d)?)/i) ?? text.match(/previously\s*(\d+(?:\.\d)?)\s*%/i); if (m) prior = parseFloat(m[1]); }
  if (o.label === "Weight") { const m = text.match(/(down|up)\s*(\d+(?:\.\d)?)\s*lb/i); if (m) prior = now + (m[1].toLowerCase() === "down" ? 1 : -1) * parseFloat(m[2]); }
  const spread = o.label === "Blood pressure" ? 8 : o.label === "A1c" ? 0.35 : o.label === "Weight" ? 3 : o.label === "Temperature" ? 0.4 : o.label === "Heart rate" ? 5 : Math.max(1, now * 0.08);
  const pts = prior !== null ? [...trendTo(seed + o.label, prior, spread, 7, dec, prior > now ? -0.2 : 0.9), now] : trendTo(seed + o.label, now, spread, 8, dec);
  const before = prior ?? pts[pts.length - 2];
  const d = Number((now - before).toFixed(dec));
  if (Math.abs(d) < (dec ? 0.05 : 1)) return { pts, change: "Steady", tone: "flat" };
  const lower = LOWER_BETTER.has(o.label);
  const tone = !lower && o.label !== "Vitamin D" && o.label !== "Ferritin" ? "flat" : (d < 0) === lower ? "good" : "bad";
  return { pts, change: `${d > 0 ? "▲" : "▼"} ${Math.abs(d).toFixed(dec)}${o.unit === "%" ? " pts" : ""}`, tone };
}

function CodeChip({ c, label, locked, onDrop }: { c: string; label?: string; locked: boolean; onDrop: (c: string) => void }) {
  return (
    <span className="pill peri code-chip">{c}{label ? ` · ${label}` : ""}
      {!locked && <button type="button" onClick={() => onDrop(c)} aria-label={`Remove ${c}`}>×</button>}
    </span>
  );
}
