import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function readEnv(name: string) {
  return (process.env[name] || "").trim();
}

export function createServiceRole(): SupabaseClient | null {
  const url = readEnv("NEXT_PUBLIC_SUPABASE_URL");
  const key = readEnv("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
