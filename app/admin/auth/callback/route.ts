import { NextResponse, type NextRequest } from "next/server";
import { adminPath, isUnderAdmin, toPublicAdminPath } from "@/lib/admin/path";
import { createSupabaseServer } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const next = request.nextUrl.searchParams.get("next") || adminPath();
  const safeNext = isUnderAdmin(next) ? toPublicAdminPath(next) : adminPath();
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const supabase = await createSupabaseServer();
    if (supabase) await supabase.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL(safeNext, request.url));
}
