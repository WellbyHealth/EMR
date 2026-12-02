// Simple per-IP sliding-window limit. It lives in each server instance's memory, which is enough to stop
// a preview link from being used to run up model or Stripe costs. Production would use a shared store.
const hits = new Map<string, number[]>();

export const clientIp = (request: Request) => (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || request.headers.get("x-real-ip") || "local";

export function rateLimit(request: Request, bucket: string, max: number, windowMs: number, who = clientIp(request)) {
  const key = `${bucket}:${who}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return { ok: false as const, retryAfter: Math.ceil((windowMs - (now - recent[0])) / 1000) };
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return { ok: true as const };
}
