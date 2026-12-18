import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

/**
 * A single-use token for ElevenLabs realtime speech to text (Scribe), so the browser can stream the microphone to
 * ElevenLabs without ever seeing the API key. Needs ELEVENLABS_API_KEY. Without it this answers 501 and the scribe
 * falls back to the browser's own speech recognition.
 */
export async function POST(req: Request) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return NextResponse.json({ error: "not configured" }, { status: 501 });
  if (!rateLimit(req, "scribe-token", 20, 60 * 60 * 1000).ok) return NextResponse.json({ error: "Too many sessions. Try again later." }, { status: 429 });
  const r = await fetch("https://api.elevenlabs.io/v1/single-use-token/realtime_scribe", { method: "POST", headers: { "xi-api-key": key } });
  if (!r.ok) return NextResponse.json({ error: "token request failed" }, { status: 502 });
  const { token } = (await r.json()) as { token: string };
  return NextResponse.json({ token, model: process.env.ELEVENLABS_SCRIBE_MODEL || "scribe_v2_realtime" });
}
