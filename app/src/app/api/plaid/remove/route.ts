import { NextResponse } from "next/server";
import { plaid, plaidStatus, unseal } from "@/lib/plaid-server";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

// Disconnects a bank: Plaid revokes the access token.
export async function POST(request: Request) {
  if (plaidStatus().mode === "off") return NextResponse.json({ ok: true });
  const limit = rateLimit(request, "plaid-remove", 10, 60_000);
  if (!limit.ok) return NextResponse.json({ ok: false, reason: "Too many attempts. Try again in a minute." }, { status: 429 });
  let b: { token?: unknown };
  try { b = await request.json(); } catch { return NextResponse.json({ ok: false, reason: "Bad request" }, { status: 400 }); }
  const item = unseal(b.token);
  if (!item) return NextResponse.json({ ok: true });
  try { await plaid("/item/remove", { access_token: item.accessToken }); } catch (e) { console.error("[arrow plaid] remove", e instanceof Error ? e.message : e); }
  return NextResponse.json({ ok: true });
}
