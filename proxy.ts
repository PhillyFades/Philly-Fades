import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { adminBasePath, adminPath, isInternalAdminPath, isPublicAdminPath, toInternalAdminPath } from "@/lib/admin/path";

function isOpen(internalPath: string) {
  return (
    internalPath === "/admin/login" ||
    internalPath.startsWith("/admin/login/") ||
    internalPath === "/admin/reset-password" ||
    internalPath.startsWith("/admin/reset-password/") ||
    internalPath.startsWith("/admin/auth/")
  );
}

function continueAdmin(request: NextRequest, internalPath: string, base: string) {
  if (base === "/admin") return NextResponse.next({ request });
  const url = request.nextUrl.clone();
  url.pathname = internalPath;
  return NextResponse.rewrite(url, { request });
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const base = adminBasePath();
  const onPublic = isPublicAdminPath(pathname, base);
  const onInternal = isInternalAdminPath(pathname);
  if (!onPublic && !onInternal) return NextResponse.next();

  if (base !== "/admin" && onInternal && !onPublic) {
    return new NextResponse(null, { status: 404 });
  }

  const internalPath = base === "/admin" ? pathname : toInternalAdminPath(pathname, base);
  if (isOpen(internalPath)) return continueAdmin(request, internalPath, base);
  if (process.env.NODE_ENV !== "production" && process.env.ADMIN_SCREENSHOT === "1") {
    return continueAdmin(request, internalPath, base);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return NextResponse.redirect(new URL(adminPath("/login?error=config"), request.url));
  }

  let response = continueAdmin(request, internalPath, base);
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = continueAdmin(request, internalPath, base);
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    const login = new URL(adminPath("/login"), request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  const { data, error } = await supabase.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
  if (error) return NextResponse.redirect(new URL(adminPath("/login?error=setup"), request.url));
  if (!data) return NextResponse.redirect(new URL(adminPath("/login?error=not-allowed"), request.url));
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|xml|woff2?)$).*)"],
};
