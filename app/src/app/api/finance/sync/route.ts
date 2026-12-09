import { NextResponse } from "next/server";
import { brexTransactions, FinError, finStatus, gustoPayrolls, rampTransactions, type LiveProvider } from "@/lib/finconnect-server";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

// Pulls payroll runs (Gusto) or card transactions (Ramp, Brex) with the keys set in Vercel.
export async function POST(request: Request) {
  const limit = rateLimit(request, "finance-sync", 20, 60_000);
  if (!limit.ok) return NextResponse.json({ ok: false, reason: "Syncing too often. Try again in a minute." }, { status: 429 });
  let b: { provider?: unknown };
  try { b = await request.json(); } catch { return NextResponse.json({ ok: false, reason: "Bad request" }, { status: 400 }); }
  const provider = b.provider as LiveProvider;
  const status = finStatus();
  if (!(provider in status)) return NextResponse.json({ ok: false, reason: "That provider doesn't sync live." }, { status: 400 });
  if (!status[provider].live) return NextResponse.json({ ok: false, reason: status[provider].reason }, { status: 400 });
  try {
    if (provider === "gusto") return NextResponse.json({ ok: true, runs: await gustoPayrolls() });
    return NextResponse.json({ ok: true, txns: provider === "ramp" ? await rampTransactions() : await brexTransactions() });
  } catch (e) {
    const err = e instanceof FinError ? e : new FinError(502, `Couldn't reach ${provider}.`);
    console.error("[arrow finance] sync", provider, err.status);
    return NextResponse.json({ ok: false, reason: err.message }, { status: err.status });
  }
}
