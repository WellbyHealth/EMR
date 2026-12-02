import { fallback } from "./ai-fallback";
import type { AiRequest, AiResponse } from "./ai-types";

// Why the most recent AI answer was canned, so the "Demo AI" tag can explain itself.
let lastReason: AiResponse["reason"] | undefined;
export const lastAiReason = () => lastReason;

const REASON_TEXT: Record<NonNullable<AiResponse["reason"]>, string> = {
  "no-key": "AI keys aren't configured, so this is a sample answer",
  timeout: "The AI took too long, so this is a sample answer. Try again.",
  error: "The AI service had a problem, so this is a sample answer. Try again.",
  refused: "The AI declined this request, so this is a sample answer",
  "rate-limited": "Too many AI requests in a minute, so this is a sample answer. Try again shortly.",
  "demo-limit": "You've used today's live AI answers in this demo, so this is a sample answer. Live answers come back tomorrow.",
  invalid: "The AI answer didn't check out, so this is a sample answer",
  offline: "Couldn't reach ARIYA, so this is a sample answer. Check your connection.",
};
export const reasonText = (r?: AiResponse["reason"]) => (r ? REASON_TEXT[r] : "Showing a sample answer");

export async function callAi(req: AiRequest): Promise<AiResponse> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), req.mode === "scribe" ? 50000 : 30000);
  try {
    const r = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(req), signal: ctl.signal });
    const res = (await r.json()) as AiResponse;
    if (!r.ok && !res.text && !res.json) throw new Error(res.error ?? `HTTP ${r.status}`);
    lastReason = res.live ? undefined : res.reason;
    return res;
  } catch {
    lastReason = "offline";
    return { live: false, reason: "offline", ...fallback(req) };
  } finally {
    clearTimeout(timer);
  }
}
