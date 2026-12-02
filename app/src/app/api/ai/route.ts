import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { getVercelOidcToken } from "@vercel/oidc";
import { fallback } from "@/lib/ai-fallback";
import type { AiRequest, AiResponse } from "@/lib/ai-types";

export const runtime = "nodejs";
export const maxDuration = 60;

// Credentials: ANTHROPIC_API_KEY calls Claude directly. Otherwise AI_GATEWAY_API_KEY (or the Vercel
// OIDC token on Vercel deployments) routes through Vercel AI Gateway's Anthropic-compatible endpoint.
// With neither, every mode returns a canned response so the prototype still works.
async function client(): Promise<{ c: Anthropic; model: string } | null> {
  if (process.env.ARIYA_AI === "off") return null;
  if (process.env.ANTHROPIC_API_KEY) {
    return { c: new Anthropic(), model: process.env.ARIYA_MODEL || "claude-opus-5-5" };
  }
  let gw = process.env.AI_GATEWAY_API_KEY;
  if (!gw && process.env.VERCEL) {
    try { gw = await getVercelOidcToken(); } catch { gw = undefined; }
  }
  if (gw) {
    return {
      c: new Anthropic({ apiKey: gw, baseURL: "https://ai-gateway.vercel.sh" }),
      model: process.env.ARIYA_MODEL || "anthropic/claude-opus-5.5",
    };
  }
  return null;
}

const GUARD =
  "This is a product prototype running on fictional sample data. Never claim to have sent anything externally. Write in plain, warm, concise English without markdown headings.";

function build(req: AiRequest): { system: string; messages: Anthropic.MessageParam[]; schema?: Record<string, unknown>; maxTokens: number } {
  switch (req.mode) {
    case "scribe":
      return {
        system: `You are ARIYA's ambient AI scribe for a ${req.specialty.replace("-", " ")} practice. Turn the visit transcript into a concise, clinically accurate note a provider can sign. Use section titles appropriate to the practice (${req.kind === "vet" ? "History, Exam, Assessment, Plan" : req.specialty === "med-spa" ? "Client goals, Treatment, Consent and safety, Plan" : "Subjective, Objective, Assessment, Plan"}). Only document what was said. Suggest billing codes (CPT/ICD-10 for insurance practices; service names for cash-pay or vet) and any orders mentioned. ${GUARD}`,
        messages: [{ role: "user", content: `Visit type: ${req.visitType}\nPatient: ${req.patient}\nKnown problems: ${req.diagnoses.map((d) => `${d.label} (${d.code})`).join("; ")}\nTypical codes for this visit: ${req.suggestedCodes.join(", ")}\n\nTranscript:\n${req.transcript.join("\n")}` }],
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["sections", "codes", "orders", "followUp", "patientSummary"],
          properties: {
            sections: { type: "array", items: { type: "object", additionalProperties: false, required: ["title", "body"], properties: { title: { type: "string" }, body: { type: "string" } } } },
            codes: { type: "array", items: { type: "string" } },
            orders: { type: "array", items: { type: "string" } },
            followUp: { type: "string" },
            patientSummary: { type: "string", description: "2-3 sentence plain-language after-visit summary for the patient" },
          },
        },
        maxTokens: 4000,
      };
    case "reply":
      return {
        system: `You draft replies for the front desk at ${req.practice}. Reply on the same channel (${req.channel}); for SMS keep it under 320 characters. Be helpful and specific using the context, never give a diagnosis, and route urgent clinical symptoms to a nurse callback or 911. Output only the reply text. ${GUARD}`,
        messages: [{ role: "user", content: `Context about this person: ${req.context}\n\nConversation so far:\n${req.history.map((m) => `${m.from}: ${m.body}`).join("\n")}\n\nDraft the next reply to ${req.firstName}.` }],
        maxTokens: 1000,
      };
    case "ask":
      return {
        system: `You are Ask ARIYA, the assistant inside a practice's all-in-one platform (EMR, scheduling, inbox, billing, CRM, pharmacy, finance). Answer the staff member's question using ONLY the practice data below. Be direct: lead with the answer, use short bullet lists for multiple items, include names and dollar amounts. If the data doesn't contain the answer, say so and suggest where in ARIYA to look. ${GUARD}\n\nPRACTICE DATA:\n${req.snapshot}`,
        messages: [...req.history.slice(-8), { role: "user", content: req.question }],
        maxTokens: 2000,
      };
    case "book":
      return {
        system: `You are ARIYA's scheduling agent for ${req.practice}, chatting with ${req.patient}. Help them book one of the open slots listed. Services: ${req.services.join(", ")}. Offer at most 3 options at a time. Only set bookSlotId once they clearly confirm a specific slot; otherwise null. Keep replies to 1-3 sentences. ${GUARD}\n\nOPEN SLOTS (id: label):\n${req.slots.map((s) => `${s.id}: ${s.label}`).join("\n")}`,
        messages: req.messages,
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["reply", "bookSlotId"],
          properties: { reply: { type: "string" }, bookSlotId: { type: ["string", "null"] } },
        },
        maxTokens: 1000,
      };
    case "campaign":
      return {
        system: `You write compliant patient re-engagement messages for ${req.practice}. Under 300 characters, warm, specific, with {first} for first name and {link} for the booking link. No protected health details beyond what the segment implies, no guarantees or medical claims, and end with "Reply STOP to opt out." Output only the message. ${GUARD}`,
        messages: [{ role: "user", content: `Segment: ${req.segment}\nGoal: ${req.goal}` }],
        maxTokens: 600,
      };
    case "brief":
      return {
        system: `You are ARIYA, writing the morning briefing for ${req.owner} at ${req.practice}. Pick the 4 to 6 things that most need attention today across clinical, schedule, inbox, billing, growth and finance, most important first. Each item gets a short title (under 8 words), one specific sentence with names and dollar amounts, and the href and module of the candidate fact it came from. Use only the facts and practice data given; never invent numbers. The headline is one warm sentence summarizing the day. ${GUARD}\n\nPRACTICE DATA:\n${req.snapshot}`,
        messages: [{ role: "user", content: `Candidate facts (with suggested links):\n${req.facts.map((f) => `- [${f.module} ${f.href}] ${f.title}: ${f.detail}`).join("\n")}\n\nWrite today's briefing.` }],
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["headline", "items"],
          properties: {
            headline: { type: "string" },
            items: { type: "array", items: { type: "object", additionalProperties: false, required: ["title", "detail", "href", "module"], properties: { title: { type: "string" }, detail: { type: "string" }, href: { type: "string" }, module: { type: "string" } } } },
          },
        },
        maxTokens: 2000,
      };
    case "appeal":
      return {
        system: `You are a medical billing specialist writing a concise, professional insurance appeal letter. Address the specific denial reason, cite the documentation, and request reprocessing. Plain text, under 220 words. ${GUARD}`,
        messages: [{ role: "user", content: `Practice: ${req.practice}\nPayer: ${req.payer}\nClaim: ${req.claimId}, DOS ${req.dos}\nDenial: ${req.reason}\nCodes: ${req.codes.join(", ")}; ICD-10: ${req.icd.join(", ")}\nVisit note excerpt: ${req.note}` }],
        maxTokens: 1500,
      };
  }
}

export async function POST(request: Request) {
  let req: AiRequest;
  try {
    req = (await request.json()) as AiRequest;
  } catch {
    return NextResponse.json({ live: false, error: "Bad request" } satisfies AiResponse, { status: 400 });
  }
  const ai = await client();
  if (!ai) return NextResponse.json({ live: false, ...fallback(req) } satisfies AiResponse);

  const b = build(req);
  try {
    const res = await ai.c.messages.create({
      model: ai.model,
      max_tokens: b.maxTokens,
      system: b.system,
      messages: b.messages,
      output_config: { effort: "low", ...(b.schema ? { format: { type: "json_schema", schema: b.schema } } : {}) },
    });
    if (res.stop_reason === "refusal") {
      return NextResponse.json({ live: false, ...fallback(req), error: "refused" } satisfies AiResponse);
    }
    const text = res.content.map((blk) => (blk.type === "text" ? blk.text : "")).join("").trim();
    if (b.schema) {
      return NextResponse.json({ live: true, json: JSON.parse(text) } satisfies AiResponse);
    }
    return NextResponse.json({ live: true, text } satisfies AiResponse);
  } catch (e) {
    const msg = e instanceof Anthropic.APIError ? `${e.status ?? ""} ${e.message}` : e instanceof Error ? e.message : "error";
    console.error("[ariya ai]", msg);
    return NextResponse.json({ live: false, ...fallback(req), error: msg.slice(0, 200) } satisfies AiResponse);
  }
}

export async function GET() {
  const ai = await client();
  return NextResponse.json({ live: !!ai, model: ai?.model ?? null });
}
