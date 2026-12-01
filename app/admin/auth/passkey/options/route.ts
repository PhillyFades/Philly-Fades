import { NextResponse, type NextRequest } from "next/server";
import { adminCookieOptions, CHALLENGE_COOKIE } from "@/lib/admin/cookies";
import { clientAddress, LOCKED_MESSAGE } from "@/lib/admin/rate-limit";
import { beginAuthentication, relyingParty } from "@/lib/admin/webauthn";

export async function POST(request: NextRequest) {
  const started = await beginAuthentication(relyingParty(request), await clientAddress(request.headers));
  if (!started) return NextResponse.json({ ok: false }, { status: 400 });
  if ("locked" in started) return NextResponse.json({ ok: false, message: LOCKED_MESSAGE }, { status: 429 });
  if ("blocked" in started) return NextResponse.json({ ok: false, message: started.blocked }, { status: 503 });
  const response = NextResponse.json(started.options);
  response.cookies.set(CHALLENGE_COOKIE, started.challengeId, adminCookieOptions(5 * 60));
  return response;
}
