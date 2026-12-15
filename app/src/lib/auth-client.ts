// Browser side of sign-up and sign-in. The session itself is an HttpOnly cookie the browser can't read.
import { setToken } from "@/lib/billing-client";

export interface Me { signedIn: boolean; mode: "test" | "live" | "off"; reason?: string; email?: string | null; practice?: string | null; status?: string | null }
type Result = { ok: boolean; reason?: string; exists?: boolean; url?: string; practice?: string | null; billingToken?: string | null };

async function post(path: string, body: unknown): Promise<Result> {
  try {
    const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" });
    const j = (await r.json()) as Result;
    if (j.ok && j.billingToken) setToken(j.billingToken);
    return j;
  } catch {
    return { ok: false, reason: "Couldn't reach Arrow. Check your connection and try again." };
  }
}

export async function me(): Promise<Me> {
  try { return await (await fetch("/api/auth", { credentials: "same-origin" })).json(); } catch { return { signedIn: false, mode: "off" }; }
}
export const signIn = (email: string, password: string) => post("/api/auth/login", { email, password });
export const signUp = (b: { practice: string; email: string; password: string; seats: number }) => post("/api/auth/signup", b);
export const completeSignup = (session: string) => post("/api/auth/complete", { session });
export const signOut = () => post("/api/auth/logout", {});

/** Same-site path to return to after sign-in ("/inbox"), never another site. */
export const safeNext = (v: string | null) => (v && /^\/(?![/\\])/.test(v) ? v : "/");
