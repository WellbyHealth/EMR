import { NextResponse } from "next/server";
import { plaidStatus } from "@/lib/plaid-server";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(plaidStatus());
}
