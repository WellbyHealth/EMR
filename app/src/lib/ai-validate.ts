import type { AiRequest } from "./ai-types";

// Request checks for /api/ai: known mode, the right field types, and size caps on everything a caller controls.
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const arr = <T>(v: unknown, max: number, map: (x: unknown) => T | null): T[] => (Array.isArray(v) ? v.slice(-max).map(map).filter((x): x is T => x !== null) : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const role = (v: unknown) => (v === "assistant" ? "assistant" : "user") as "user" | "assistant";
const turn = (max: number) => (x: unknown) => { const o = obj(x); const c = str(o.content, max); return c ? { role: role(o.role), content: c } : null; };
const SPECS = ["primary-care", "dermatology", "med-spa", "functional-medicine", "veterinary", "surgery-center", "eye-care", "spine-ortho", "dental", "podiatry"] as const;
const KINDS = ["insurance", "cash", "vet"] as const;

export function validateAi(body: unknown): AiRequest | null {
  const b = obj(body);
  switch (b.mode) {
    case "scribe": {
      const specialty = SPECS.find((s) => s === b.specialty);
      const kind = KINDS.find((k) => k === b.kind);
      const transcript = arr(b.transcript, 200, (x) => str(x, 1000) || null);
      if (!specialty || !kind || !transcript.length) return null;
      return { mode: "scribe", specialty, kind, visitType: str(b.visitType, 80), patient: str(b.patient, 80), transcript, diagnoses: arr(b.diagnoses, 12, (x) => { const o = obj(x); return { code: str(o.code, 20), label: str(o.label, 120) }; }), suggestedCodes: arr(b.suggestedCodes, 12, (x) => str(x, 20) || null), source: b.source === "ambient" || b.source === "dictation" ? b.source : "sample" };
    }
    case "reply": {
      const history = arr(b.history, 20, (x) => { const o = obj(x); const body = str(o.body, 2000); return body ? { from: str(o.from, 40), body } : null; });
      if (!history.length) return null;
      return { mode: "reply", practice: str(b.practice, 80), firstName: str(b.firstName, 40), channel: str(b.channel, 20), history, lastMessage: str(b.lastMessage, 2000), context: str(b.context, 2000) };
    }
    case "ask": {
      const question = str(b.question, 2000).trim();
      if (!question) return null;
      return { mode: "ask", question, history: arr(b.history, 8, turn(4000)), snapshot: str(b.snapshot, 60000) };
    }
    case "book": {
      const messages = arr(b.messages, 20, turn(1000));
      if (!messages.length || messages[messages.length - 1].role !== "user") return null;
      return { mode: "book", practice: str(b.practice, 80), patient: str(b.patient, 80), messages, slots: arr(b.slots, 30, (x) => { const o = obj(x); const id = str(o.id, 60); return id ? { id, label: str(o.label, 80) } : null; }), services: arr(b.services, 20, (x) => str(x, 80) || null) };
    }
    case "campaign": {
      const kind = KINDS.find((k) => k === b.kind);
      if (!kind) return null;
      return { mode: "campaign", practice: str(b.practice, 80), segment: str(b.segment, 200), goal: str(b.goal, 300), kind, type: str(b.type, 20) || undefined, channel: b.channel === "email" ? "email" : "sms", service: str(b.service, 120) || undefined };
    }
    case "brief": {
      const facts = arr(b.facts, 30, (x) => { const o = obj(x); const title = str(o.title, 160); return title ? { title, detail: str(o.detail, 400), href: str(o.href, 120), module: str(o.module, 40), weight: Number(o.weight) || 0 } : null; });
      if (!facts.length) return null;
      return { mode: "brief", practice: str(b.practice, 80), owner: str(b.owner, 80), snapshot: str(b.snapshot, 60000), facts };
    }
    case "appeal":
      return { mode: "appeal", practice: str(b.practice, 80), payer: str(b.payer, 80), claimId: str(b.claimId, 40), dos: str(b.dos, 40), reason: str(b.reason, 300), codes: arr(b.codes, 12, (x) => str(x, 20) || null), icd: arr(b.icd, 12, (x) => str(x, 20) || null), note: str(b.note, 4000) };
    default:
      return null;
  }
}

/** Checks the shape of structured answers before the app uses them; anything off falls back to the canned answer. */
export function validOutput(mode: AiRequest["mode"], json: unknown, req: AiRequest): boolean {
  const o = obj(json);
  const isStr = (v: unknown) => typeof v === "string";
  if (mode === "scribe") return Array.isArray(o.sections) && o.sections.length > 0 && o.sections.every((s) => isStr(obj(s).title) && isStr(obj(s).body)) && Array.isArray(o.codes) && Array.isArray(o.orders) && isStr(o.followUp) && isStr(o.patientSummary);
  if (mode === "book") return isStr(o.reply) && (o.bookSlotId === null || (isStr(o.bookSlotId) && req.mode === "book" && req.slots.some((s) => s.id === o.bookSlotId)));
  if (mode === "brief") return isStr(o.headline) && Array.isArray(o.items) && o.items.length > 0 && o.items.every((i) => { const x = obj(i); return isStr(x.title) && isStr(x.detail) && isStr(x.href) && String(x.href).startsWith("/"); });
  return true;
}
