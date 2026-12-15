import { NextResponse } from "next/server";
import { sessionCookie } from "@/lib/auth-server";

export const runtime = "nodejs";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(sessionCookie("", 0));
  return res;
}
