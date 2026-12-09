import { NextResponse } from "next/server";
import { finStatus } from "@/lib/finconnect-server";

export const runtime = "nodejs";

/** Which payroll and card providers can sync live (keys set on the server). Never returns keys. */
export async function GET() {
  return NextResponse.json(finStatus());
}
