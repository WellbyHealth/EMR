import type { AiRequest, AiResponse } from "./ai-types";

export async function callAi(req: AiRequest): Promise<AiResponse> {
  try {
    const r = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(req) });
    return (await r.json()) as AiResponse;
  } catch (e) {
    return { live: false, error: e instanceof Error ? e.message : "network error", text: "ARIYA couldn't reach the AI service. Please try again." };
  }
}
