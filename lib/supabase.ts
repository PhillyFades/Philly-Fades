import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * The one server-side Supabase client. It uses the service role key, which
 * bypasses RLS, so it must never reach the browser. Returns null when the key
 * is missing so the site still builds; callers then say "not configured".
 * There is deliberately no fallback to the public key: the public key cannot
 * write any table, so a missing secret should fail loudly.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url || !key) return null;

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function isIntakeConfigured() {
  return getSupabaseAdmin() !== null;
}
