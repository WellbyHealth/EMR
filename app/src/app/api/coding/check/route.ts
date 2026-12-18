import { NextResponse } from "next/server";
import { checkCodes, icdLabel, CPT_LABEL } from "@/lib/coding";
import { codingData } from "@/lib/coding-data";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

/**
 * Checks a visit's or case's codes against CMS's 2027 files (ICD-10-CM, HCPCS, MUEs, physician fee schedule) and
 * prices them. Body: { codes: string[], setting: "office" | "asc", dos?: "YYYY-MM-DD", priorSurgery?: { code, date } }.
 */
export async function POST(req: Request) {
  if (!rateLimit(req, "coding-check", 240, 60 * 60 * 1000).ok) return NextResponse.json({ error: "Too many checks. Try again later." }, { status: 429 });
  const b = (await req.json().catch(() => null)) as { codes?: unknown; setting?: unknown; dos?: unknown; priorSurgery?: { code?: unknown; date?: unknown } } | null;
  const codes = Array.isArray(b?.codes) ? b.codes.filter((c): c is string => typeof c === "string" && c.length <= 40).slice(0, 40) : null;
  if (!codes) return NextResponse.json({ error: "codes required" }, { status: 400 });
  const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : undefined);
  const ps = b?.priorSurgery && typeof b.priorSurgery.code === "string" && date(b.priorSurgery.date) ? { code: b.priorSurgery.code.slice(0, 10), date: date(b.priorSurgery.date)! } : undefined;
  const d = codingData();
  const result = checkCodes(d, codes, { setting: b?.setting === "asc" ? "asc" : "office", dos: date(b?.dos), priorSurgery: ps });
  const labels = Object.fromEntries(codes.map((c) => { const k = c.trim().toUpperCase().split(/[-\s]/)[0]; return [k, icdLabel(d, k) ?? CPT_LABEL[k] ?? d.hcpcs[k] ?? ""]; }));
  return NextResponse.json({ ...result, labels });
}
