import { NextResponse } from "next/server";
import { billingStatus, PLAN } from "@/lib/billing-server";

export const runtime = "nodejs";

// Is subscription billing on, and in which mode. Never returns a key.
export async function GET() {
  return NextResponse.json({ ...billingStatus(), plan: { perPractitioner: PLAN.perPractitioner, trialDays: PLAN.trialDays } });
}
