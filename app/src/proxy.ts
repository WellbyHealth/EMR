import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, readSession } from "@/lib/auth-server";

// Locks the staff app behind sign-in when ARROW_REQUIRE_SIGNIN=true. Off by default, so app.runonarrow.com stays
// the open sample-data demo the website links to. Patient-facing links (portal, booking, payment, intake,
// messages, video) and sign-in itself stay reachable either way.
const PUBLIC = /^\/(signin|signup|portal|book|tracker|pay\/|intake\/|msg\/|p\/|c\/|video\/|api\/auth|api\/billing\/webhook|manifest|opengraph-image|icons\/|welcome\/|favicon)/;

export function proxy(request: NextRequest) {
  if (process.env.ARROW_REQUIRE_SIGNIN !== "true") return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  if (PUBLIC.test(pathname)) return NextResponse.next();
  if (readSession(request.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ ok: false, reason: "Sign in first." }, { status: 401 });
  const to = new URL("/signin", request.url);
  to.searchParams.set("next", pathname + search);
  return NextResponse.redirect(to);
}

export const config = {
  // Everything except Next's build output and files with an extension (images, fonts, audio).
  matcher: ["/((?!_next/static|_next/image|.*\\.[A-Za-z0-9]+$).*)"],
};
