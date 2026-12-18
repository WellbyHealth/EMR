import { NextResponse } from "next/server";
import { authStatus, authStripe, OWNER_ID, ownerConfigured, ownerEmail, sessionFrom } from "@/lib/auth-server";
import { sharesBillingStripe } from "@/lib/auth-server";
import { signAccount } from "@/lib/billing-server";

export const runtime = "nodejs";

// Who is signed in (from the session cookie), and whether sign-up is on. Never returns a key or a hash.
export async function GET(request: Request) {
  const st = authStatus();
  const customerId = sessionFrom(request);
  if (customerId === OWNER_ID) {
    return ownerConfigured()
      ? NextResponse.json({ signedIn: true, mode: st.mode, email: ownerEmail(), practice: "Arrow", status: "owner", owner: true, billingToken: null })
      : NextResponse.json({ signedIn: false, mode: st.mode });
  }
  const s = authStripe();
  if (!customerId || !s) return NextResponse.json({ signedIn: false, mode: st.mode, reason: st.reason });
  try {
    const c = await s.customers.retrieve(customerId);
    if (c.deleted) return NextResponse.json({ signedIn: false, mode: st.mode });
    return NextResponse.json({ signedIn: true, mode: st.mode, email: c.email, practice: c.metadata?.arrow_practice || c.name || null, status: c.metadata?.arrow_status || null, billingToken: sharesBillingStripe() ? signAccount(customerId) : null });
  } catch {
    return NextResponse.json({ signedIn: false, mode: st.mode });
  }
}
