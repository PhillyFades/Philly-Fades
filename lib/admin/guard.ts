import { connection } from "next/server";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { adminPath } from "@/lib/admin/path";
import { createSupabaseServer } from "@/lib/supabase/server";

export function adminPreviewEnabled() {
  return process.env.NODE_ENV !== "production" && process.env.ADMIN_SCREENSHOT === "1";
}

export type AdminSession = {
  preview: boolean;
  email: string;
  userId: string | null;
  mustChangePassword: boolean;
  supabase: SupabaseClient | null;
};

export async function requireAdmin(): Promise<AdminSession> {
  // Admin screens are always per-request. Marking that first keeps later
  // clock reads (week bounds, "today") out of the prerender pass.
  await connection();
  if (adminPreviewEnabled()) {
    return {
      preview: true,
      email: "michaelwwebb2292@gmail.com",
      userId: null,
      mustChangePassword: true,
      supabase: null,
    };
  }

  const supabase = await createSupabaseServer();
  if (!supabase) redirect(adminPath("/login?error=config"));

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(adminPath("/login"));

  const { data, error } = await supabase.from("admin_users").select("email, role").eq("user_id", user.id).maybeSingle();
  if (error) redirect(adminPath("/login?error=setup"));
  if (!data) redirect(adminPath("/login?error=not-allowed"));

  return {
    preview: false,
    email: data.email || user.email || "",
    userId: user.id,
    mustChangePassword: user.user_metadata?.must_change_password === true,
    supabase,
  };
}

export async function signedInAdmin() {
  if (adminPreviewEnabled()) return null;
  const supabase = await createSupabaseServer();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return null;
  const { data, error } = await supabase.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
  if (error || !data) return null;
  return { id: user.id, email: user.email };
}
